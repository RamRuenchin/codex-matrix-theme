// Session state built from ACP messages, the same for every tool.
// Threads: the main conversation plus one per subagent (ACP child sessions).
class Session{
  constructor(){this.listeners=[];this.reset(null)}
  on(fn){this.listeners.push(fn)}
  emit(type,data){for(const fn of this.listeners)fn(type,data)}
  reset(id){
    this.id=id;this.persisted=false;this.title='';this.config=[];this.usage=null;this.cost=null;this.quota=null
    this.commands=[];this.busy=false;this.turnStart=0;this.threads=new Map()
    if(id)this.threads.set(id,this.thread(id,'Main',null))
  }
  thread(id,title,parent){return {id,title,parent,state:'running',items:[],tools:new Map()}}
  get root(){return this.threads.get(this.id)}
  start(result){
    this.reset(result.sessionId)
    if(result.configOptions)this.config=result.configOptions
    this.emit('reset');this.emit('status')
  }
  prompt(text){
    this.busy=true
    this.turnStart=this.root.items.length
    this.add(this.root,{type:'user',text})
    this.emit('turn',{phase:'start'});this.emit('status')
  }
  finish(result){
    this.busy=false
    const last=this.root.items.slice(this.turnStart).findLast(i=>i.type==='agent')
    this.emit('turn',{phase:'end',stopReason:result?.stopReason||'error',answer:last});this.emit('status')
  }
  note(text){this.add(this.root,{type:'note',text})}
  add(thread,item){
    item.key=thread.id+':'+thread.items.length
    thread.items.push(item)
    this.emit('item',{thread,item,added:true})
    return item
  }
  text(thread,type,text,messageId){
    const last=thread.items.at(-1)
    if(last&&last.type===type&&(last.messageId===messageId||!messageId)){
      last.text+=text
      this.emit('item',{thread,item:last,delta:text})
    }else this.add(thread,{type,text,messageId})
  }
  update(sessionId,u){
    const thread=this.threads.get(sessionId)
    if(!thread||!u)return
    const root=thread===this.root
    switch(u.sessionUpdate){
      case 'user_message_chunk':return this.text(thread,'user',u.content?.text??'',u.messageId)
      case 'agent_message_chunk':return this.text(thread,'agent',u.content?.text??'',u.messageId)
      case 'agent_thought_chunk':return this.text(thread,'thought',u.content?.text??'',u.messageId)
      case 'tool_call':{
        const item=this.add(thread,{type:'tool',id:u.toolCallId,output:''})
        thread.tools.set(u.toolCallId,item)
        return this.tool(thread,item,u)
      }
      case 'tool_call_update':{
        const item=thread.tools.get(u.toolCallId)
        return item&&this.tool(thread,item,u)
      }
      case 'plan':{
        const item=thread.items.findLast(i=>i.type==='plan')
        if(item){item.entries=u.entries||[];return this.emit('item',{thread,item})}
        return this.add(thread,{type:'plan',entries:u.entries||[]})
      }
      // A child session reports messages between itself and its parent.
      case 'session_message':{
        if(root)return
        const text=(u.content||[]).map(c=>c.text||'').join('')
        return this.add(thread,{type:u.senderSessionId===thread.id?'agent':'user',text,messageId:u.messageId})
      }
      case 'subagent_update':{
        let child=this.threads.get(u.sessionId)
        if(!child){
          child=this.thread(u.sessionId,u.title||u.description||'Subagent',thread.id)
          this.threads.set(child.id,child)
          child.item=this.add(thread,{type:'subagent',child})
        }
        if(u.title)child.title=u.title
        if(u.state?.state)child.state=u.state.state
        this.emit('subagent',{child})
        return this.emit('item',{thread,item:child.item})
      }
    }
    if(!root)return
    switch(u.sessionUpdate){
      case 'usage_update':this.usage={used:u.used,size:u.size};if(u.cost)this.cost=u.cost;break
      case 'available_commands_update':this.commands=u.availableCommands||[];break
      case 'config_option_update':this.config=u.configOptions||[];break
      case 'current_mode_update':{const mode=this.option('mode');if(mode)mode.currentValue=u.currentModeId;break}
      case 'session_info_update':if(u.title)this.title=u.title;break
      default:return
    }
    this.emit('status')
  }
  tool(thread,item,u){
    for(const key of ['title','kind','status','rawInput','rawOutput','content','locations'])if(u[key]!=null)item[key]=u[key]
    item.name??=u.name||u._meta?.claudeCode?.toolName
    const delta=u._meta?.terminal_output_delta?.data
    if(delta)item.output+=delta
    this.emit('item',{thread,item})
  }
  setQuota(params){this.quota=params?.pools||null;this.emit('status')}
  option(category){return this.config.find(o=>o.category===category)||this.config.find(o=>o.id===category)}
  label(category){
    const o=this.option(category)
    if(!o)return ''
    const flat=(o.options||[]).flatMap(x=>x.options||[x])
    return flat.find(x=>x.value===o.currentValue)?.name||String(o.currentValue??'')
  }
}
if(typeof module!=='undefined')module.exports={Session}

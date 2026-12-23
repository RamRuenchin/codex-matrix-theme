const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
// agy's ACP server does not report subagents, but agy writes each subagent's
// transcript while it runs. This reader follows those files and reports them
// as ACP subagent sessions, so the window treats agy like Claude and Codex.
const UUID=/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi
// Transcript arguments are JSON-encoded strings, e.g. "\"Snow Poet\"".
const value=v=>{if(typeof v!=='string')return v;try{return JSON.parse(v)}catch{return v}}
const clean=v=>String(value(v)||'').replace(/^["'“”‘’`]+|["'“”‘’`]+$/g,'').trim()
const request=text=>String(text||'').replace(/<ADDITIONAL_METADATA>[\s\S]*?<\/ADDITIONAL_METADATA>/g,'')
  .replace(/<USER_SETTINGS_CHANGE>[\s\S]*?<\/USER_SETTINGS_CHANGE>/g,'').replace(/<\/?USER_REQUEST>/g,'').trim()
function toolTitle(tc){
  const a=Object.fromEntries(Object.entries(tc.args||{}).map(([k,v])=>[k,value(v)]))
  if(tc.name==='run_command')return a.CommandLine||a.toolSummary||'Running command'
  if(['read_file','write_file','edit_file'].includes(tc.name)&&a.Path)return tc.name+' '+path.basename(String(a.Path))
  if(tc.name==='call_mcp_tool')return [a.ServerName,a.ToolName].filter(Boolean).join('/')||tc.name
  return a.toolSummary||tc.name
}
const kind=name=>name==='run_command'?'execute':/read|view|list|grep|find|search/.test(name)?'read':/write|edit/.test(name)?'edit':'other'
class AgySubagents{
  constructor(emit,{home=os.homedir(),intervalMs=250}={}){
    this.emit=emit;this.intervalMs=intervalMs
    this.brain=path.join(home,'.gemini','antigravity-cli','brain')
    this.children=new Map();this.cursors=new Map();this.roles=[];this.root=null;this.timer=null
  }
  file(id){return path.join(this.brain,id,'.system_generated','logs','transcript.jsonl')}
  watch(rootId){
    this.stop()
    this.root=rootId;this.children.clear();this.cursors.clear();this.roles=[]
    const file=this.file(rootId)
    this.cursors.set(file,fs.existsSync(file)?fs.statSync(file).size:0)
    this.timer=setInterval(()=>this.poll(),this.intervalMs)
    this.timer.unref?.()
  }
  stop(){clearInterval(this.timer);this.timer=null}
  // Complete new lines since the last read; long fields come from transcript_full.jsonl.
  read(file){
    let size;try{size=fs.statSync(file).size}catch{return []}
    let cursor=this.cursors.get(file)||0
    if(size<cursor)cursor=0
    if(size===cursor)return []
    const fd=fs.openSync(file,'r'),chunk=Buffer.alloc(size-cursor)
    fs.readSync(fd,chunk,0,chunk.length,cursor);fs.closeSync(fd)
    const text=chunk.toString('utf8'),end=text.lastIndexOf('\n')
    if(end<0)return []
    this.cursors.set(file,cursor+Buffer.byteLength(text.slice(0,end+1)))
    const steps=[]
    for(const line of text.slice(0,end).split('\n')){
      try{steps.push(JSON.parse(line))}catch{}
    }
    for(const step of steps)if(step.truncated_fields?.length)this.fill(file,step)
    return steps
  }
  fill(file,step){
    try{
      const full=fs.readFileSync(path.join(path.dirname(file),'transcript_full.jsonl'),'utf8').split('\n')
        .map(l=>{try{return JSON.parse(l)}catch{}}).find(s=>s?.step_index===step.step_index)
      if(full)for(const field of step.truncated_fields)if(full[field]!=null)step[field]=full[field]
    }catch{}
  }
  poll(){
    if(!this.root)return
    for(const step of this.read(this.file(this.root)))this.rootStep(step)
    for(const [id,child] of this.children)for(const step of this.read(child.file))this.childStep(id,child,step)
  }
  rootStep(step){
    if(step.type==='PLANNER_RESPONSE')for(const tc of step.tool_calls||[]){
      if(tc.name!=='invoke_subagent')continue
      const args=tc.args||{},many=value(args.Subagents)
      if(Array.isArray(many))this.roles.push(...many.map(s=>({title:clean(s?.Role||s?.TypeName),prompt:clean(s?.Prompt)})))
      else this.roles.push({title:clean(args.Role||args.TypeName),prompt:clean(args.Prompt)})
    }
    // agy names the new conversations in the result of invoke_subagent.
    if(step.type==='GENERIC'&&typeof step.content==='string')for(const match of step.content.match(UUID)||[]){
      const id=match.toLowerCase()
      if(id!==this.root&&!this.children.has(id)&&fs.existsSync(path.join(this.brain,id)))this.add(id)
    }
  }
  add(id){
    const role=this.roles.shift()||{},title=role.title||'Subagent '+id.slice(0,8)
    this.children.set(id,{title,file:this.file(id),open:[],running:true})
    this.send(this.root,{sessionUpdate:'subagent_update',sessionId:id,title,state:{state:'running'}})
    // agy hands the task over as a system message, so show the prompt it was given.
    if(role.prompt)this.send(id,{sessionUpdate:'user_message_chunk',messageId:'task',content:{type:'text',text:role.prompt}})
  }
  childStep(id,child,step){
    const key='step-'+step.step_index
    if(step.type==='USER_INPUT'&&step.source==='USER_EXPLICIT'){
      this.send(id,{sessionUpdate:'user_message_chunk',messageId:key,content:{type:'text',text:request(step.content)}})
      if(!child.running)this.state(id,child,'running')
    }else if(step.type==='PLANNER_RESPONSE'&&step.source==='MODEL'){
      if(step.thinking)this.send(id,{sessionUpdate:'agent_thought_chunk',messageId:key+'-t',content:{type:'text',text:step.thinking}})
      if(step.content)this.send(id,{sessionUpdate:'agent_message_chunk',messageId:key,content:{type:'text',text:step.content}})
      const calls=step.tool_calls||[]
      calls.forEach((tc,i)=>{
        const toolCallId=id+':'+key+':'+i
        child.open.push(toolCallId)
        this.send(id,{sessionUpdate:'tool_call',toolCallId,title:toolTitle(tc),kind:kind(tc.name),status:'in_progress',name:tc.name})
      })
      if(!calls.length)this.finish(id,child,'end_turn')
    }else if(step.type==='GENERIC'&&step.source==='MODEL'&&child.open.length){
      const toolCallId=child.open.shift()
      const failed=Number.isInteger(step.exit_code)&&step.exit_code!==0
      this.send(id,{sessionUpdate:'tool_call_update',toolCallId,status:failed?'failed':'completed'})
    }else if(step.type==='ERROR_MESSAGE')this.finish(id,child,'error')
  }
  finish(id,child,stopReason){
    for(const toolCallId of child.open.splice(0))this.send(id,{sessionUpdate:'tool_call_update',toolCallId,status:'completed'})
    this.state(id,child,'idle',stopReason)
  }
  state(id,child,state,stopReason){
    child.running=state==='running'
    this.send(this.root,{sessionUpdate:'subagent_update',sessionId:id,state:{state,...(stopReason?{stopReason}:{})}})
  }
  send(sessionId,update){this.emit('session/update',{sessionId,update})}
}
module.exports={AgySubagents}

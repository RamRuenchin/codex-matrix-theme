const shades=['#0c7547','#129b59','#22bf71','#39e786','#65ff9d','#c5ffdf']
class Lane {
  constructor(name){this.name=name;this.queue=[];this.cells=[];this.last=null;this.finished=false;this.idleSince=null}
  append(key,text){
    if(!text)return
    if(this.last!=null && this.last!==key)this.queue.push('\n','\n')
    this.last=key
    for(const c of text.replace(/\r/g,'').replace(/\t/g,'  '))this.queue.push(c)
  }
  step(limit){
    if(!this.queue.length)return
    const c=this.queue.shift()
    const r=Math.random()*100
    this.cells.push({c,ink:shades[[11,33,65,86,97,100].findIndex(n=>r<n)]})
    if(this.cells.length>20000)this.cells.splice(0,5000)
    return c.trim()
  }
  visible(limit,capacity){
    let out=[],row=[]
    for(let j=this.cells.length-1;j>=0 && out.length<capacity;j--){
      const cell=this.cells[j]
      if(cell.c==='\n'){
        out=[...row.reverse(),...out]
        row=[]
        if(j){
          let k=j
          while(k && j-k<=20000 && this.cells[k-1].c!=='\n')k--
          const len=j-k
          const pad=len ? (limit-len%limit)%limit : limit
          out=Array(pad).fill(null).concat(out)
        }
      }else row.push(cell)
      if(row.length>=capacity)break
    }
    return row.reverse().concat(out).slice(-capacity)
  }
}
class Streams {
  constructor(){this.reset(null);this.active=false}
  reset(id){
    this.root=id;this.active=true;this.done=false;this.answer=false;this.answerLength=0
    this.lanes=new Map([[id,new Lane('Main')]])
    this.messages=new Map();this.selected=null
  }
  receive(method,p){
    if(method==='turn/start'||method==='turn/started'){
      if(method==='turn/started'&&this.lanes.has(p.thread)){
        const lane=this.lanes.get(p.thread)
        lane.finished=false
        lane.idleSince=null
      }
      if(method==='turn/start'&&(!this.active||this.done&&p.thread===this.root))this.reset(p.thread)
      return
    }
    const lane=this.lanes.get(p.thread)
    if(!this.active||!lane)return
    const key=p.thread+':'+p.id
    if(method==='turn/completed'){
      lane.finished=true
      if(this.root===p.thread){
        this.done=true
        if(p.status!=='completed'||!this.answer)this.active=false
      }
    } else if(method==='item/agentMessage/delta'){
      const text=this.messages.get(key)||''
      this.messages.set(key,text+(p.delta||''))
      lane.append(key,p.delta)
    } else if(method==='item/started'){
      if(p.kind==='subAgentActivity' && p.thread===this.root && p.child && p.child!==this.root){
        if(!this.lanes.has(p.child))this.lanes.set(p.child,new Lane(p.name||p.child.slice(-8)))
        const child=this.lanes.get(p.child)
        if(['completed','interrupted','failed','closed'].includes(p.event))child.finished=true
        if(['started','interacted'].includes(p.event)){child.finished=false;child.idleSince=null}
      }
      if(p.kind==='commandExecution')lane.append(key,'Running command')
      if(p.tool)lane.append(key,p.tool)
      if(p.kind==='subAgentActivity')lane.append(key,[p.name,p.event].filter(Boolean).join(' '))
    } else if(method==='item/completed'){
      if(p.kind==='agentMessage'){
        const received=this.messages.get(key)||''
        if(p.text && p.text!==received){
          // Completions can contain a missing tail or replace an earlier partial draft.
          const suffix=p.text.startsWith(received)?p.text.slice(received.length):p.text
          lane.append(p.text.startsWith(received)?key:key+'-final',suffix)
        }
        this.messages.delete(key)
        if(p.thread===this.root && p.phase!=='commentary'){
          this.answer=true
          this.answerLength+=Array.from(p.text||received).length
        }
      }
      if(Number.isInteger(p.code))lane.append(key,' exit '+p.code)
    }
  }
  get revealMs(){
    return Math.min(2000,Math.round(250+30*Math.sqrt(this.answerLength)))
  }
  shown(){
    const ids=this.selected||[...this.lanes.keys()].slice(1)
    return [this.lanes.get(this.root),...ids.map(id=>this.lanes.get(id)).filter(Boolean).slice(0,3)]
  }
}
if(typeof module!=='undefined')module.exports={Lane,Streams}

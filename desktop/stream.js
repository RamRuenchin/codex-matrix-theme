const shades=['#0c7547','#129b59','#22bf71','#39e786','#65ff9d','#c5ffdf']
class Lane {
  constructor(name){this.name=name;this.queue=[];this.cells=[];this.last=null}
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
    this.root=id;this.active=true;this.done=false;this.answer=false
    this.lanes=new Map([[id,new Lane('Main')]])
    this.seen=new Set();this.selected=null
  }
  receive(method,p){
    if(method==='turn/start'||method==='turn/started'){
      if(method==='turn/start'||!this.active&&!this.lanes.has(p.thread))this.reset(p.thread)
      return
    }
    const lane=this.lanes.get(p.thread)
    if(!this.active||!lane)return
    const key=p.thread+':'+p.id
    if(method==='turn/completed'){
      if(this.root===p.thread){
        this.done=true
        if(p.status!=='completed'||!this.answer)this.active=false
      }
    } else if(method==='item/agentMessage/delta'){
      this.seen.add(key);lane.append(key,p.delta)
    } else if(method==='item/started'){
      if(p.kind==='subAgentActivity' && p.thread===this.root && p.child && !this.lanes.has(p.child))
        this.lanes.set(p.child,new Lane(p.name||p.child.slice(-8)))
      if(p.kind==='commandExecution')lane.append(key,'Running command')
      if(p.tool)lane.append(key,p.tool)
      if(p.kind==='subAgentActivity')lane.append(key,[p.name,p.event].filter(Boolean).join(' '))
    } else if(method==='item/completed'){
      if(p.kind==='agentMessage'){
        if(!this.seen.has(key))lane.append(key,p.text)
        if(p.thread===this.root && p.phase!=='commentary')this.answer=true
      }
      if(Number.isInteger(p.code))lane.append(key,' exit '+p.code)
    }
  }
  shown(){
    const ids=this.selected||[...this.lanes.keys()].slice(1)
    return [this.lanes.get(this.root),...ids.map(id=>this.lanes.get(id)).filter(Boolean).slice(0,3)]
  }
}
if(typeof module!=='undefined')module.exports={Lane,Streams}

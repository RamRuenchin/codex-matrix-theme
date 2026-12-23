const query=new URLSearchParams(location.search),toolTitle=query.get('title')||'Agent'
const $=s=>document.querySelector(s)
const log=$('#log'),input=$('#input'),mirror=$('#mirror'),statusBar=$('#status'),menuBox=$('#menu'),dialog=$('#dialog')
const canvas=$('#flow'),context=canvas.getContext('2d')
const session=new Session(),board=new Streams(),green='#65ff9d'
let info=null,alive=true,replaying=false,approvals=0,peek=false,notice=''
const history=[];let historyAt=0

// ---- Transcript --------------------------------------------------------
const nodes=new Map(),dirty=new Map()
function holder(thread){
  if(!thread.parent)return log
  return session.threads.get(thread.parent)&&nodes.get(thread.item.key)?.querySelector('.kids')||log
}
function schedule(thread,item){
  if(!dirty.size)requestAnimationFrame(flush)
  dirty.set(item.key,[thread,item])
}
function flush(){
  const bottom=log.scrollTop+log.clientHeight>=log.scrollHeight-8
  for(const [thread,item] of dirty.values())render(thread,item)
  dirty.clear()
  if(bottom)log.scrollTop=log.scrollHeight
}
function render(thread,item){
  let el=nodes.get(item.key)
  if(!el){
    el=document.createElement('div');el.className='item '+item.type+(item.type==='tool'?' open':'')
    nodes.set(item.key,el);holder(thread).append(el)
    if(item.type==='tool')el.onclick=e=>{if(!getSelection().toString()){el.classList.toggle('open');render(thread,item)}}
    if(item.type==='subagent'){
      el.innerHTML='<div class="head"></div><div class="kids" hidden></div>'
      el.firstChild.onclick=()=>{el.lastChild.hidden=!el.lastChild.hidden}
    }
  }
  if(item.type==='user')el.textContent='> '+item.text
  else if(item.type==='agent')el.innerHTML=markdown(item.text.trim())
  else if(item.type==='thought'||item.type==='note')el.textContent=item.text.trim()
  else if(item.type==='plan')el.textContent=item.entries.map(e=>(({completed:'[x] ',in_progress:'[~] '})[e.status]??'[ ] ')+e.content).join('\n')
  else if(item.type==='subagent'){
    const c=item.child
    el.firstChild.textContent='» '+c.title+' · '+(c.state==='running'?'..':'ok')
  }else if(item.type==='tool'){
    const mark={completed:' · ok',failed:' · ERR'}[item.status]??' · ..'
    el.innerHTML='<div class="row"></div>'
    el.firstChild.textContent=(item.title||item.name||'Tool')+mark
    if(el.classList.contains('open'))for(const text of details(item)){
      const pre=document.createElement('pre');pre.textContent=text;el.append(pre)
    }
  }
}
// What a tool did: its command or file, its output, and any diff.
function details(item){
  const out=[],input=item.rawInput||{}
  const head=input.command||input.CommandLine||input.file_path||input.Path||input.path
  if(head)out.push(String(head))
  else if(Object.keys(input).length)out.push(JSON.stringify(input,null,1).slice(0,1500))
  for(const c of item.content||[]){
    if(c.type==='content'&&c.content?.text)out.push(c.content.text)
    if(c.type==='diff'){
      const lines=[...(c.path===head?[]:[c.path]),...(c.oldText||'').split('\n').filter(Boolean).map(l=>'- '+l),...(c.newText||'').split('\n').filter(Boolean).map(l=>'+ '+l)]
      out.push(lines.slice(0,120).join('\n'))
    }
  }
  if(item.output)out.push(item.output.slice(-4000))
  if(out.length<2&&typeof item.rawOutput==='string')out.push(item.rawOutput.slice(-4000))
  return out
}

// ---- Status bar --------------------------------------------------------
const short=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?Math.round(n/1e3)+'k':String(n)
function renderStatus(){
  const parts=[[toolTitle]]
  for(const [category] of [['model'],['thought_level'],['mode']]){
    const label=session.label(category)
    if(label)parts.push([label,category])
  }
  const u=session.usage
  if(u?.size)parts.push(['ctx '+Math.round(100*u.used/u.size)+'% '+short(u.used)+'/'+short(u.size)])
  let exceeded=false
  for(const pool of session.quota||[])for(const m of pool.meters||[]){
    if(m.usedPercent==null)continue
    const name=/5.?hour|five/i.test(m.label||m.meterId)?'5h':/week|seven/i.test(m.label||m.meterId)?'week':(m.label||m.meterId)
    parts.push([name+' '+Math.round(m.usedPercent)+'%'+(m.status==='exceeded'?' FULL':'')])
    exceeded||=m.status==='exceeded'
  }
  // Show paid credits once a plan limit is used up, because prompts then spend them.
  if(exceeded)for(const pool of session.quota)for(const m of pool.meters||[])
    if(m.remaining!=null)parts.push(['credits '+Math.floor(m.remaining)])
  if(session.cost)parts.push(['$'+session.cost.amount.toFixed(2)])
  if(peek)parts.push(['HISTORY'])
  if(!alive)parts.push(['HALT'])
  else if(replaying)parts.push(['LOAD..'])
  else if(session.busy)parts.push(['BUSY [Esc]'])
  if(notice)parts.push([notice])
  statusBar.replaceChildren(...parts.flatMap(([text,pick],i)=>{
    const span=document.createElement('span');span.textContent=text
    if(pick){span.dataset.pick=pick;span.onclick=()=>choose(pick)}
    return i?[' · ',span]:[span]
  }))
  document.title='Matrix · '+toolTitle+(session.title?' · '+session.title:'')
}
function say(text){notice=text;renderStatus();setTimeout(()=>{if(notice===text){notice='';renderStatus()}},4000)}
// A line in the transcript, also before a conversation exists.
function note(text){
  if(session.root)return session.note(text)
  const el=document.createElement('div');el.className='item note';el.textContent=text;log.append(el)
}

// ---- Dialogs -----------------------------------------------------------
let dialogs=Promise.resolve()
// A list of choices; multi-select lists toggle items and end with Apply.
function chooser({title,body=[],items,multi=false}){
  const run=()=>new Promise(resolve=>{
    dialog.replaceChildren()
    const h=document.createElement('h1');h.textContent=title;dialog.append(h)
    for(const text of body){const pre=document.createElement('pre');pre.textContent=text;dialog.append(pre)}
    let picked=null
    const buttons=items.map(item=>{
      const b=document.createElement('button')
      const draw=()=>{b.textContent=(multi?(item.on?'[x] ':'[ ] '):'')+item.label;if(item.hint){const s=document.createElement('small');s.textContent='  '+item.hint;b.append(s)}}
      draw()
      b.onclick=()=>{if(multi){item.on=!item.on;draw()}else{picked=item.value;dialog.close()}}
      dialog.append(b);return b
    })
    if(multi){const b=document.createElement('button');b.textContent='Apply';b.onclick=()=>{picked=items.filter(i=>i.on).map(i=>i.value);dialog.close()};dialog.append(b);buttons.push(b)}
    dialog.onkeydown=e=>{
      const i=buttons.indexOf(document.activeElement)
      if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();buttons[(i+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus()}
    }
    dialog.onclose=()=>{document.body.classList.remove('modal');input.focus();syncCaret();resolve(picked)}
    document.body.classList.add('modal')
    dialog.showModal();buttons[Math.max(0,items.findIndex(i=>i.current))]?.focus()
  })
  return dialogs=dialogs.then(run,run)
}
async function choose(category){
  const o=session.option(category)
  if(!o)return say('Not available for '+toolTitle)
  const value=await chooser({title:o.name,items:(o.options||[]).flatMap(x=>x.options||[x]).map(x=>
    ({label:x.name,hint:x.description,value:x.value,current:x.value===o.currentValue}))})
  if(value==null)return
  const r=await window.matrix.call('session/set_config_option',{sessionId:session.id,configId:o.id,value})
  if(r.error)return say(r.error.message)
  if(r.result?.configOptions)session.config=r.result.configOptions
  else o.currentValue=value
  renderStatus()
}
async function options(){
  const id=await chooser({title:'Options',items:session.config.map(o=>({label:o.name+': '+session.label(o.id),hint:o.description,value:o.id}))})
  if(id)choose(id)
}
async function newSession(){
  const r=await window.matrix.call('session/new',{})
  if(r.error){note('Could not start a conversation: '+r.error.message+'\nSign in with '+toolTitle+' in a terminal once, then restart Matrix.');return}
  session.start(r.result)
}
async function sessions(){
  const caps=info.init.agentCapabilities||{}
  const method=caps.loadSession?'session/load':caps.sessionCapabilities?.resume?'session/resume':null
  if(!method)return say(toolTitle+' cannot resume conversations')
  const r=await window.matrix.call('session/list',{})
  if(r.error)return say(r.error.message)
  const list=(r.result.sessions||[]).filter(s=>s.sessionId!==session.id)
    .sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))
  if(!list.length)return say('No earlier conversations in this folder')
  const id=await chooser({title:'Resume a conversation',items:list.slice(0,50).map(s=>
    ({label:s.title||s.sessionId,hint:String(s.updatedAt||'').replace('T',' ').slice(0,16),value:s.sessionId}))})
  if(!id)return
  finish();session.start({sessionId:id});session.persisted=true;session.title=list.find(s=>s.sessionId===id)?.title||'';replaying=true;renderStatus()
  const loaded=await window.matrix.call(method,{sessionId:id})
  replaying=false
  if(loaded.error)note('Could not resume: '+loaded.error.message)
  else if(loaded.result?.configOptions)session.config=loaded.result.configOptions
  renderStatus()
}
async function lanes(){
  const kids=[...board.lanes].filter(([id])=>id!==board.root)
  if(!kids.length)return say('No subagents in this turn')
  const picked=await chooser({title:'Subagent lanes (up to three)',multi:true,
    items:kids.map(([id,lane])=>({label:lane.name,value:id,on:!!board.selected?.includes(id)}))})
  if(picked)board.selected=picked.length?picked.slice(0,3):null
}

// ---- Composer and commands --------------------------------------------
const appCommands=[
  {name:'model',description:'Choose the model',run:()=>choose('model')},
  {name:'effort',description:'Choose the reasoning effort',run:()=>choose('thought_level')},
  {name:'mode',description:'Choose the permission mode',run:()=>choose('mode')},
  {name:'options',description:'All session options',run:options},
  {name:'fast',description:'Toggle fast mode',run:()=>choose('speed')},
  {name:'sessions',description:'Resume an earlier conversation in this folder',run:sessions},
  {name:'resume',description:'Resume an earlier conversation in this folder',run:sessions},
  {name:'clear',description:'Clear and start a new conversation',run:()=>{finish();newSession()}},
  {name:'reset',description:'Clear and start a new conversation',run:()=>{finish();newSession()}},
  {name:'new',description:'Start a new conversation',run:()=>{finish();newSession()}},
  {name:'exit',description:'Close Matrix',run:()=>window.matrix.control('quit')},
  {name:'quit',description:'Close Matrix',run:()=>window.matrix.control('quit')}
]
let matches=[],selected=0
function updateMenu(){
  const m=input.value.match(/^([/$])(\S*)$/)
  // Matrix's own pickers replace the tools' commands of the same name.
  matches=!m?[]:[...appCommands.map(c=>({...c,app:true})),...session.commands.filter(c=>!appCommands.some(a=>a.name===c.name))]
    .filter(c=>c.name.replace(/^\$/,'').toLowerCase().startsWith(m[2].toLowerCase()))
  selected=Math.min(selected,Math.max(0,matches.length-1))
  menuBox.hidden=!matches.length
  menuBox.replaceChildren(...matches.map((c,i)=>{
    const d=document.createElement('div');d.className=i===selected?'on':''
    d.textContent=(c.name.startsWith('$')?'':'/')+c.name
    const s=document.createElement('small');s.textContent='  '+(c.description||'');d.append(s)
    d.onmousedown=e=>{e.preventDefault();selected=i;accept()}
    return d
  }))
  menuBox.children[selected]?.scrollIntoView({block:'nearest'})
}
function accept(){
  const c=matches[selected]
  if(!c)return
  input.value=''
  if(c.app)c.run()
  else input.value=(c.name.startsWith('$')?'':'/')+c.name+' '
  grow();updateMenu()
}
let caretHold=0
function syncCaret(hold=false){
  const v=input.value,pos=input.selectionStart??v.length,ch=v[pos]
  const caret=document.createElement('span');caret.id='caret'
  if(hold){
    caret.className='solid'
    clearTimeout(caretHold)
    caretHold=setTimeout(()=>document.querySelector('#caret')?.classList.remove('solid'),380)
  }
  caret.textContent=!ch||ch==='\n'?' ':ch
  const tail=!ch?'':ch==='\n'?v.slice(pos):v.slice(pos+1)
  mirror.replaceChildren(v.slice(0,pos),caret,tail)
  mirror.scrollTop=input.scrollTop
}
function grow(){input.style.height='auto';input.style.height=Math.min(input.scrollHeight,Math.floor(innerHeight/3/size)*size||size)+'px';mirror.style.height=input.style.height;syncCaret(true)}
async function send(){
  const text=input.value.trim()
  if(!text||!alive||!session.id)return
  if(session.busy)return say('Still working. Esc stops it.')
  const command=appCommands.find(c=>'/'+c.name===text)
  input.value='';grow();updateMenu()
  if(command)return command.run()
  history.push(text);historyAt=history.length
  session.prompt(text)
  peek=false;log.scrollTop=log.scrollHeight;reveal=0
  board.receive('turn/start',{thread:session.id})
  const r=await window.matrix.call('session/prompt',{sessionId:session.id,prompt:[{type:'text',text}]})
  if(r.error)note('Error: '+r.error.message)
  session.finish(r.result)
}
input.addEventListener('input',()=>{grow();updateMenu()})
for(const ev of ['keyup','click','select','focus','blur'])input.addEventListener(ev,()=>syncCaret())
input.addEventListener('scroll',()=>{mirror.scrollTop=input.scrollTop})
input.addEventListener('keydown',e=>{
  if(!menuBox.hidden&&['ArrowDown','ArrowUp'].includes(e.key)){
    e.preventDefault();selected=(selected+(e.key==='ArrowDown'?1:-1)+matches.length)%matches.length;return updateMenu()
  }
  if(!menuBox.hidden&&(e.key==='Tab'||e.key==='Enter'&&!e.shiftKey)){e.preventDefault();return accept()}
  if(e.key==='Escape'){
    if(!menuBox.hidden){input.value='';return updateMenu()}
    if(session.busy)window.matrix.cancel(session.id)
    return
  }
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();return send()}
  // Earlier prompts, when the caret is on the first or last line.
  const first=!input.value.slice(0,input.selectionStart).includes('\n'),last=!input.value.slice(input.selectionEnd).includes('\n')
  if(e.key==='ArrowUp'&&first&&historyAt>0){e.preventDefault();input.value=history[--historyAt];grow()}
  else if(e.key==='ArrowDown'&&last&&historyAt<history.length){e.preventDefault();input.value=history[++historyAt]??'';grow()}
})

// ---- Agent messages ----------------------------------------------------
session.on((type,data)=>{
  if(type==='reset'){log.replaceChildren();nodes.clear();dirty.clear()}
  if(type==='status')renderStatus()
  if(type==='item'){
    schedule(data.thread,data.item)
    const {thread,item}=data
    if(replaying||!board.active)return
    if(['agent','thought'].includes(item.type)||item.type==='user'&&thread.parent){
      const delta=data.added?item.text:data.delta
      if(delta)board.receive('item/agentMessage/delta',{thread:thread.id,id:item.key,delta})
    }else if(item.type==='tool'){
      // Skip initial empty/placeholder tool_call frames; stream the real command or title once known.
      const label=item.rawInput?.command||item.rawInput?.CommandLine||item.title||item.name
      if(label&&label!==item.streamed&&!['Terminal','Preparing file…','Task'].includes(label)){
        item.streamed=label
        board.receive('item/started',{thread:thread.id,id:item.key,tool:label})
      }
      // Feed capped slices of real tool diffs and stdout bytes into the rain.
      const raw=details(item).slice(1).join('\n')
      const prev=item.streamedBytes||0
      if(raw.length>prev){
        const chunk=raw.slice(prev,prev+360)
        item.streamedBytes=raw.length
        board.receive('item/agentMessage/delta',{thread:thread.id,id:item.key+':out',delta:chunk})
      }
    }
  }
  if(type==='subagent'&&!replaying){
    const c=data.child
    board.receive('item/started',{thread:c.parent,id:'sub-'+c.id,kind:'subAgentActivity',child:c.id,name:c.title,
      event:c.state==='running'?'started':'completed'})
  }
  if(type==='turn'&&data.phase==='end'&&!replaying){
    const a=data.answer
    if(a)board.receive('item/completed',{thread:session.id,id:a.key,kind:'agentMessage',phase:'final_answer',text:a.text})
    board.receive('turn/completed',{thread:session.id,status:data.stopReason==='end_turn'?'completed':'interrupted'})
  }
})
window.matrix.listen(async(type,...args)=>{
  if(type==='notify'){
    const [method,params]=args
    if(method==='session/update')session.update(params.sessionId,params.update)
    else if(method==='quota/status_update')session.setQuota(params)
  }else if(type==='permission'){
    const [id,params]=args,call=params.toolCall||{}
    approvals++
    const optionId=await chooser({title:'Allow '+(call.title||call.name||'this action')+'?',body:details({...call,output:''}),
      items:(params.options||[]).map(o=>({label:o.name,value:o.optionId}))})
    approvals--
    window.matrix.permit(id,optionId?{outcome:'selected',optionId}:{outcome:'cancelled'})
  }else if(type==='exit'){
    alive=false;finish()
    note(toolTitle+' stopped ('+args[0]+').'+(args[1]?'\n'+args[1]:''))
    renderStatus()
  }
})

// ---- Matrix stream -----------------------------------------------------
let size=32,horizontal=false,hidden=false,uniform=false,enabled=true,sound=true
const latchMs=145,latchGlyphs='0123456789ABCDEF#$%&*+-/<=>?@[]^_|~░▒█┼┤├┴┬║═'
let reveal=0,durationMs=0,deadlines=[],clock=0,mutClock=0,soundClock=0,latchStep=-1,audio
function resize(){
  size=innerWidth>=1450&&innerHeight>=600?48:32
  document.documentElement.style.setProperty('--dot',(size/16)+'px')
  document.body.style.fontSize=size+'px'
  const r=log.getBoundingClientRect()
  Object.assign(canvas.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})
  canvas.width=r.width;canvas.height=r.height
  context.font=size+'px VGA, monospace';context.textBaseline='top';context.imageSmoothingEnabled=false
  syncCaret()
  if(reveal)finish()
}
function unlock(){
  if(!sound)return
  if(!audio)audio=new AudioContext({latencyHint:'interactive'})
  if(audio.state==='suspended')audio.resume()
}
function tick(pitch,dur=.028){
  if(!sound||!audio)return
  const now=performance.now()
  if(now-soundClock<16)return
  soundClock=now
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.frequency.value=pitch;osc.type='square'
  gain.gain.setValueAtTime(.11,t);gain.gain.exponentialRampToValueAtTime(.0001,t+dur)
  osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+dur+.005)
}
function dataPitch(ch,index){
  const code=ch.charCodeAt(0),laneShift=index*140
  if(code>=48&&code<=57)return 980+(code&7)*36+laneShift
  if('+-*/=<>|&^%~'.includes(ch))return 1040+(code&3)*45+laneShift
  if('{}[]():;.,'.includes(ch))return 610+(code&3)*38+laneShift
  return 780+((code*13)&7)*26+laneShift
}
function finish(){board.active=false;reveal=0;latchStep=-1;canvas.hidden=true}
function skip(){if(reveal||board.done)finish()}
// Hard-stepping 1-bit block cursor at the active stream head (no cosine fade or blur).
function waitCursor(lane,now,x,y,cw){
  if(board.done||lane.finished||reveal)return
  lane.idleSince??=now
  const elapsed=now-lane.idleSince-350
  if(elapsed<0||Math.floor(elapsed/530)%2)return
  context.fillStyle=green
  context.fillRect(x,y,cw,size)
}
function draw(now){
  requestAnimationFrame(draw)
  if(!enabled||!board.active||approvals||peek||dialog.open){
    canvas.hidden=true
    if(!enabled&&board.done)finish()
    return
  }
  if(now-clock<15)return
  clock=now
  const w=canvas.width,h=canvas.height,cw=size/2
  // Only discard animation backlog. The complete answer lives in the transcript.
  if(board.done&&!reveal)for(const lane of board.lanes.values())lane.queue.length=0
  const lanes=board.shown(),others=lanes.length-1
  const totalCols=Math.max(1,Math.floor(w/cw))
  const firstCols=others?Math.max(1,Math.ceil(totalCols/Math.min(3,lanes.length))):totalCols
  const partCols=others?Math.max(1,Math.floor((totalCols-firstCols)/others)):0
  const rows=Math.max(1,Math.floor(h/size))
  const doMutate=!reveal&&now-mutClock>=65
  if(doMutate)mutClock=now
  canvas.hidden=false
  context.fillStyle='#000';context.fillRect(0,0,w,h)
  lanes.forEach((lane,index)=>{
    const cols=index?partCols:firstCols
    const leftCol=index?firstCols+(index-1)*partCols:0
    const left=leftCol*cw,width=cols*cw
    const limit=horizontal?cols:rows,cap=cols*rows
    if(lane.queue.length)lane.idleSince=null
    const ch=!reveal&&lane.step(limit)
    if(ch)tick(dataPitch(ch,index),.024)
    if(doMutate)lane.mutate(cap,uniform)
    const cells=lane.visible(limit,cap)
    let bright=5
    context.save();context.beginPath();context.rect(left,0,width,h);context.clip()
    for(let i=cells.length-1;i>=0;i--){
      const cell=cells[i]
      if(!cell||!cell.c.trim())continue
      const pos=cap-cells.length+i
      const col=horizontal?pos%cols:Math.floor(pos/rows)
      const row=horizontal?Math.floor(pos/cols):pos%rows
      const x=left+col*cw,y=row*size
      const fresh=bright-->0
      context.fillStyle=fresh?shades[5]:uniform?green:cell.ink
      context.fillText(cell.c,x,y)
    }
    if(!lane.queue.length)waitCursor(lane,now,left+(cols-1)*cw,(rows-1)*size,cw)
    context.restore()
  })
  if(board.done){
    const cols=Math.ceil(w/cw),rws=Math.ceil(h/size)
    if(!reveal){
      reveal=now;latchStep=-1
      durationMs=board.revealMs
      deadlines=Array.from({length:cols*rws},()=>Math.random()*Math.max(80,durationMs-latchMs))
    }
    const elapsed=now-reveal
    const stepNow=Math.floor(elapsed/70)
    if(stepNow!==latchStep&&elapsed<durationMs){latchStep=stepNow;tick(300+(stepNow&3)*45,.018)}
    deadlines.forEach((d,i)=>{
      if(elapsed<d)return
      const x=(i%cols)*cw,y=Math.floor(i/cols)*size,dt=elapsed-d
      if(dt<55){
        context.fillStyle='#000';context.fillRect(x,y,cw,size)
        context.fillStyle=shades[5]
        context.fillText(latchGlyphs[(i*17)%latchGlyphs.length],x,y)
      }else if(dt<110){
        context.fillStyle='#000';context.fillRect(x,y,cw,size)
        context.fillStyle=shades[1]
        context.fillText(latchGlyphs[(i*31+7)%latchGlyphs.length],x,y)
      }else if(dt<latchMs){
        context.fillStyle='#000';context.fillRect(x,y,cw,size)
      }else context.clearRect(x,y,cw,size)
    })
    if(elapsed>=durationMs)finish()
  }
}
// Scrolling back through the transcript uncovers it until you return to the end.
log.addEventListener('scroll',()=>{
  const next=board.active&&log.scrollTop+log.clientHeight<log.scrollHeight-8
  if(next!==peek){peek=next;renderStatus()}
})

function handoff(){
  const hasHistory=Boolean(session.id&&(session.persisted||session.root?.items.length))
  if(session.busy&&session.id)window.matrix.cancel(session.id)
  window.matrix.control('handoff',hasHistory?session.id:'')
}
// ---- Keys --------------------------------------------------------------
window.addEventListener('keydown',e=>{
  unlock()
  const key=e.code?.startsWith('Key')?e.code.slice(3).toLowerCase():e.key.toLowerCase()
  const fkeys={
    f1:()=>{hidden=!hidden;statusBar.hidden=hidden;resize()},
    f2:()=>window.matrix.control('fullscreen'),
    f3:()=>uniform=!uniform,
    f4:()=>{sound=!sound;unlock();tick(1100)},
    f5:lanes,
    f6:()=>horizontal=!horizontal,
    f7:()=>enabled=!enabled,
    f8:handoff
  }
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.shiftKey&&Object.hasOwn(fkeys,key)){
    e.preventDefault();if(!e.repeat)fkeys[key]();return
  }
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&(e.key==='PageUp'||e.key==='PageDown')&&!dialog.open){
    e.preventDefault()
    const up=e.key==='PageUp'
    if(!menuBox.hidden){
      selected=Math.max(0,Math.min(matches.length-1,selected+(up?-8:8)))
      return updateMenu()
    }
    skip()
    const step=Math.max(size,(Math.floor(log.clientHeight/size)-2)*size)
    log.scrollTop+=up?-step:step
    const next=board.active&&(log.scrollTop+log.clientHeight<log.scrollHeight-8||up&&log.scrollHeight<=log.clientHeight)
    if(next!==peek){peek=next;renderStatus()}
    tick(up?520:440,.018)
    return
  }
  if(['Control','Shift','Meta','Alt'].includes(e.key))return
  skip()
  if(e.target===input)tick(e.key==='Enter'?360:['Backspace','Delete'].includes(e.key)?1280:e.key.length===1?dataPitch(e.key,0):960,.022)
  else if(!dialog.open&&!e.ctrlKey&&!e.metaKey&&e.key.length===1){input.focus();syncCaret()}
},true)
window.addEventListener('pointerdown',()=>{unlock();skip()},true)
window.addEventListener('resize',resize)

async function launch(){
  await document.fonts.load('32px VGA')
  resize();renderStatus();input.focus()
  requestAnimationFrame(draw)
  const started=await window.matrix.start()
  if(started.error){alive=false;note(started.error.message);return renderStatus()}
  info=started.result
  await newSession()
}
launch().catch(e=>{log.textContent=e.message})

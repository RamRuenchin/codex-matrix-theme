const board=new Streams(), host=document.querySelector('#host'), canvas=document.querySelector('#flow')
const context=canvas.getContext('2d'), dialog=document.querySelector('dialog')
const green='#65ff9d', ctl=window.matrix.control
const term=new Terminal({fontFamily:'VGA, monospace',fontSize:32,scrollback:30000,
  theme:{background:'#000000',foreground:green,cursor:green,selectionBackground:'#14462a'}})
const fit=new FitAddon.FitAddon()
term.loadAddon(fit)
let size=32,horizontal=false,hidden=false,uniform=false,enabled=true,sound=true
let reveal=0,deadlines=[],pending=false,editing=false,scrolling=false,clock=0,tail='',audio
function black(data){
  data=tail+data
  tail=data.match(/\x1b(?:\[[\d;:]*)?$/)?.[0]||''
  return data.slice(0,data.length-tail.length).replace(/\x1b\[([\d;:]*)m/g,(_,params)=>{
    const a=params.split(';'),result=[]
    for(let i=0;i<a.length;i++){
      const code=Number(a[i].split(':')[0]), start=i
      if([38,48,58].includes(code)&&!a[i].includes(':'))i+=a[i+1]==='2'?4:a[i+1]==='5'?2:0
      if(code>=40&&code<=48||code>=100&&code<=107)result.push('49')
      else if(code===7||code===27)result.push(code===7?'4':'24')
      else result.push(...a.slice(start,i+1))
    }
    return '\x1b['+result.join(';')+'m'
  })
}
function resize(){
  size=innerWidth<850||innerHeight<500?24:32
  term.options.fontSize=size
  fit.fit()
  canvas.width=innerWidth;canvas.height=innerHeight
  context.font=size+'px VGA, monospace';context.textBaseline='top'
  if(reveal)finish()
}
function tick(pitch){
  if(!sound||!audio||audio.state!=='running')return
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.frequency.value=pitch;osc.type='square'
  gain.gain.setValueAtTime(.017,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.018)
  osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+.02)
}
function finish(){board.active=false;reveal=0;canvas.hidden=true}
function skip(){if(reveal||board.done)finish()}
function draw(now){
  requestAnimationFrame(draw)
  if(!enabled||!board.active||pending||editing||scrolling){
    canvas.hidden=true
    if(board.done)finish()
    return
  }
  if(now-clock<15)return
  clock=now
  const w=canvas.width,h=canvas.height-(hidden?0:3*size)
  const lanes=board.shown(), others=lanes.length-1
  const first=others?Math.ceil(w/Math.min(3,lanes.length)):w
  const part=others?(w-first)/others:0
  canvas.hidden=false
  context.clearRect(0,0,w,canvas.height)
  context.fillStyle='black';context.fillRect(0,0,w,h)
  const pitch=horizontal?size/2:size*3/4, rows=Math.max(1,Math.floor(h/size))
  lanes.forEach((lane,index)=>{
    const width=index?part:first, left=index?first+(index-1)*part:0
    const cols=Math.max(1,Math.floor(width/pitch)),limit=horizontal?cols:rows,cap=cols*rows
    if(!reveal&&lane.step(limit))tick(850+index*180)
    const cells=lane.visible(limit,cap)
    let bright=5
    context.save();context.beginPath();context.rect(left,0,width,h);context.clip()
    for(let i=cells.length-1;i>=0;i--){
      const cell=cells[i]
      if(!cell||!cell.c.trim())continue
      const pos=cap-cells.length+i
      const x=left+width-cols*pitch+(horizontal?pos%cols:Math.floor(pos/rows))*pitch
      const y=h-rows*size+(horizontal?Math.floor(pos/cols):pos%rows)*size
      const fresh=bright-- > 0
      context.fillStyle=fresh?'#e6fff3':uniform?green:cell.ink
      context.shadowColor=green;context.shadowBlur=fresh?7:0
      context.fillText(cell.c,x,y,pitch)
    }
    context.restore()
  })
  if(board.done&&!lanes.some(l=>l.queue.length)){
    const cols=Math.ceil(w/(size/2))
    if(!reveal){
      reveal=now;deadlines=Array.from({length:cols*Math.ceil(h/size)},()=>Math.random()*2370)
    }
    const elapsed=now-reveal
    context.fillStyle='black'
    deadlines.forEach((d,i)=>{
      if(elapsed<d)return
      const x=(i%cols)*size/2,y=Math.floor(i/cols)*size
      if(elapsed<d+130)context.fillRect(x,y,size/2,size)
      else context.clearRect(x,y,size/2,size)
    })
    if(elapsed>=2500)finish()
  }
}
function choose(){
  const list=document.querySelector('#agents')
  list.replaceChildren()
  for(const [id,lane] of board.lanes){
    const label=document.createElement('label'),box=document.createElement('input')
    box.type='checkbox';box.value=id
    box.checked=id===board.root?!board.selected:!!board.selected?.includes(id)
    box.onchange=()=>{
      const boxes=[...list.querySelectorAll('input')]
      if(box===boxes[0]&&box.checked)boxes.slice(1).forEach(b=>b.checked=false)
      else if(box.checked)boxes[0].checked=false
      if(boxes.slice(1).filter(b=>b.checked).length>3)box.checked=false
    }
    label.append(box,id===board.root?'Automatic':lane.name);list.append(label)
  }
  dialog.querySelector('form').onsubmit=()=>{
    const boxes=[...list.querySelectorAll('input')]
    board.selected=boxes[0].checked?null:boxes.slice(1).filter(b=>b.checked).map(b=>b.value)
  }
  dialog.onclose=()=>term.focus();dialog.showModal()
}
window.addEventListener('keydown',e=>{
  if(dialog.open)return
  if(!audio)audio=new AudioContext()
  if(audio.state==='suspended')audio.resume()
  skip()
  const actions={h:()=>hidden=!hidden,m:()=>horizontal=!horizontal,b:()=>uniform=!uniform,
    a:choose,s:()=>sound=!sound,r:()=>enabled=!enabled,c:()=>{if(term.hasSelection())navigator.clipboard.writeText(term.getSelection())},
    v:()=>ctl('paste')}
  const key=e.key.toLowerCase()
  const action=key==='f11'?()=>ctl('fullscreen'):(e.ctrlKey&&e.shiftKey||e.metaKey&&['v','c'].includes(key))&&Object.hasOwn(actions,key)&&actions[key]
  if(action){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)action();return}
  if(!['Control','Shift','Meta','Alt'].includes(e.key))editing=!['Enter','Escape'].includes(e.key)
  if(editing)canvas.hidden=true
},true)
window.addEventListener('wheel',skip,true)
window.addEventListener('pointerdown',skip,true)
window.addEventListener('paste',()=>{skip();editing=true},true)
async function launch(){
  await document.fonts.load('32px VGA')
  term.open(host);resize();term.focus()
  term.onData(s=>ctl('input',s))
  term.onResize(({cols,rows})=>ctl('resize',cols,rows))
  term.onScroll(()=>{const b=term.buffer.active;scrolling=b.viewportY<b.baseY})
  window.addEventListener('resize',resize)
  window.matrix.listen((method,data)=>{
    if(method==='output')return term.write(black(data))
    if(method==='exit'){finish();term.writeln('\r\nCodex exited ('+data+').');return}
    if(method==='request'){pending=data;return}
    if(method==='turn/start'){editing=false;reveal=0}
    board.receive(method,data)
  })
  ctl('start',term.cols,term.rows)
  requestAnimationFrame(draw)
}
launch().catch(e=>host.textContent=e.message)

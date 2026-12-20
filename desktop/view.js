const board=new Streams(), host=document.querySelector('#host'), canvas=document.querySelector('#flow')
const context=canvas.getContext('2d'), dialog=document.querySelector('dialog')
const mask=document.querySelector('#mask'), cover=mask.getContext('2d')
let draftTop=0,menu=false
function trim(){
  const b=term.buffer.active
  cover.clearRect(0,0,mask.width,mask.height)
  draftTop=0
  if(!enabled||pending||b.viewportY<b.baseY)return
  const rows=Array.from({length:term.rows},(_,i)=>b.getLine(b.viewportY+i)?.translateToString(true)||'')
  const screen=host.querySelector('.xterm-screen').getBoundingClientRect()
  const dy=screen.height/term.rows,dx=screen.width/term.cols
  const top=i=>Math.round(screen.top+i*dy)
  cover.fillStyle='black'
  const block=(i,n=1,x=0)=>cover.fillRect(x,top(i),mask.width,top(i+n)-top(i))
  const statusLine=/^[ ]*(?:gpt-|o[134]\b)| · (?:Full Access|Workspace|Context |weekly )/i
  const prompt=rows.findLastIndex(line=>/^\s*[›❯]/.test(line))
  const header=rows.findIndex((line,i)=>i<6&&line.includes('>_ OpenAI Codex (v'))
  if(header>=0){
    block(header)
    const intro=rows.findIndex((s,i)=>i>header&&i<header+6&&/^\s*To get started, describe/.test(s))
    if(intro>=0){
      let end=intro+1
      while(end<rows.length&&(!rows[end].trim()||/^\s*\/(init|status|permissions|model|review) - /.test(rows[end])||b.getLine(b.viewportY+end)?.isWrapped))end++
      block(intro,end-intro)
    }
    if(/^\s*(~|\/|[A-Z]:|loading)/i.test(rows[header+1]||''))block(header+1)
    for(let i=0;i<rows.length;i++)if(/^[⠀-⣿ ]+$/.test(rows[i]))block(i)
  }
  // Codex can draw each footer row separately, including a trailing shortcut hint.
  if(hidden){
    // A divider can be box-drawing characters or styled spaces in xterm.
    const divider=line=>/^\s*(?:─{3,})?\s*$/.test(line)
    if(prompt>0&&divider(rows[prompt-1]))block(prompt-1)
    if(prompt>=0&&divider(rows[prompt+1]))block(prompt+1)
    for(let i=Math.max(prompt+1,rows.length-6,1);i<rows.length;i++){
      if(!statusLine.test(rows[i]))continue
      const above=rows[i-1].trim()
      if(/^─{3,}$/.test(above)||(!above&&prompt>=0)||i===prompt+1){
        const start=i>prompt+1&&divider(above)?i-1:i
        block(start,rows.length-start)
        break
      }
    }
  }
  if(prompt<0)return
  draftTop=top(prompt)
  // Codex redraws the composer after edits, including paste and Ctrl+U.
  const draft=rows[prompt].trimStart().slice(1).trim()
  if(board.active && b.cursorY===prompt){
    editing=b.cursorX>2 || !!(draft && draft!=='Ask Codex to do anything')
    if(!editing)menu=false
  }
  if(/^.[ ]Ask Codex to do anything\s*$/.test(rows[prompt])&&b.cursorX===2)
    block(prompt,1,Math.ceil(screen.left+2*dx)+2)
  for(let i=prompt+1;i<rows.length;i++){
    const text=rows[i]
    if(i>=rows.length-2&&/for shortcuts|tab to queue message/.test(text))block(i)
  }
}
const green='#65ff9d', ctl=window.matrix.control
const term=new Terminal({minimumContrastRatio:4.5,fontFamily:'VGA, monospace',fontSize:32,scrollback:30000,
  theme:{background:'#000000',blue:'#91ffce',brightBlue:'#ceffea',foreground:green,cursor:green,selectionBackground:'#14462a'}})
const fit=new FitAddon.FitAddon()
term.loadAddon(fit)
let size=32,horizontal=false,hidden=false,uniform=false,enabled=true,sound=true
const blankMs=130
let reveal=0,durationMs=0,deadlines=[],pending=false,editing=false,scrolling=false,clock=0,tail='',audio
// Codex marks the active menu row with inverse video. Keep the black
// background and use a bright foreground until inverse video is reset.
const highlight='38;2;214;255;230'
let inverse=false
function black(data){
  data=tail+data
  tail=data.match(/\x1b(?:\[[\d;:]*)?$/)?.[0]||''
  return data.slice(0,data.length-tail.length).replace(/\x1b\[([\d;:]*)m/g,(_,params)=>{
    const a=params.split(';'),result=[]
    for(let i=0;i<a.length;i++){
      const code=Number(a[i].split(':')[0]), start=i
      if([38,48,58].includes(code)&&!a[i].includes(':'))i+=a[i+1]==='2'?4:a[i+1]==='5'?2:0
      if(code>=40&&code<=48||code>=100&&code<=107)result.push('49')
      else if(code===7){inverse=true;result.push('4',highlight)}
      else if(code===27){inverse=false;result.push('24','39')}
      else {
        if(code===0)inverse=false
        const fg=code>=30&&code<=39||code>=90&&code<=97
        const rgb=code===38?a.slice(start,i+1).join(';').replaceAll(':',';').split(';').filter(Boolean).map(Number):[]
        const dark=rgb[1]===2&&Math.max(...rgb.slice(-3))<85
        if(fg&&(inverse||dark))result.push(highlight)
        else result.push(...a.slice(start,i+1))
      }
    }
    return '\x1b['+result.join(';')+'m'
  })
}
function resize(){
  size=innerWidth>=1450&&innerHeight>=600?48:32
  document.body.style.fontSize=size+'px'
  term.options.fontSize=size
  fit.fit()
  canvas.width=mask.width=innerWidth;canvas.height=mask.height=innerHeight;trim()
  context.font=size+'px VGA, monospace';context.textBaseline='top'
  if(reveal)finish()
}
function unlock(){
  if(!sound)return
  if(!audio)audio=new AudioContext({latencyHint:'interactive'})
  if(audio.state==='suspended')audio.resume()
}
function tick(pitch){
  if(!sound||!audio)return
  const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime
  osc.frequency.value=pitch;osc.type='square'
  gain.gain.setValueAtTime(.065,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.035)
  osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+.04)
}
function finish(){board.active=false;reveal=0;canvas.hidden=true}
function skip(){if(reveal||board.done)finish()}
// Draw over the last cell without adding characters or ticking the audio.
function waitCursor(lane,now,x,y){
  if(board.done||lane.finished||reveal)return
  lane.idleSince??=now
  const elapsed=now-lane.idleSince-450
  if(elapsed<0)return
  const pulse=(1-Math.cos(elapsed*2*Math.PI/1100))/2
  context.fillStyle=green
  context.globalAlpha=.22+.78*pulse
  context.shadowColor=green
  context.shadowBlur=2+7*pulse
  context.fillRect(Math.round(x),y-size/8,size/2,size/8)
}
function draw(now){
  requestAnimationFrame(draw)
  if(!enabled||!board.active||pending||menu||scrolling||editing&&!draftTop){
    canvas.hidden=true
    if(!enabled&&board.done)finish()
    return
  }
  if(now-clock<15)return
  clock=now
  const full=hidden&&!editing
  const w=canvas.width,h=full?canvas.height:(draftTop||canvas.height-3*size)
  // Only discard animation backlog. The complete answer lives in xterm.
  if(board.done && !reveal){
    for(const lane of board.lanes.values())lane.queue.length=0
  }
  const lanes=board.shown(), others=lanes.length-1
  const first=others?Math.ceil(w/Math.min(3,lanes.length)):w
  const part=others?(w-first)/others:0
  canvas.hidden=false
  context.clearRect(0,0,w,canvas.height)
  context.fillStyle='black';context.fillRect(0,0,w,h)
  const pitch=horizontal?size/2:size*3/4
  const rows=Math.max(1,full?Math.round(h/size):Math.floor(h/size))
  lanes.forEach((lane,index)=>{
    const width=index?part:first, left=index?first+(index-1)*part:0
    const cols=Math.max(1,Math.floor(width/pitch)),limit=horizontal?cols:rows,cap=cols*rows
    if(lane.queue.length)lane.idleSince=null
    if(!reveal&&lane.step(limit))tick(850+index*180)
    const cells=lane.visible(limit,cap)
    let bright=5
    context.save();context.beginPath();context.rect(left,0,width,h);context.clip()
    for(let i=cells.length-1;i>=0;i--){
      const cell=cells[i]
      if(!cell||!cell.c.trim())continue
      const pos=cap-cells.length+i
      const col=horizontal?pos%cols:Math.floor(pos/rows)
      const row=horizontal?Math.floor(pos/cols):pos%rows
      const x=left+(full&&cols>1?Math.round(col*(width-pitch)/(cols-1)):width-(cols-col)*pitch)
      const y=full&&rows>1?Math.round(row*(h-size)/(rows-1)):h-(rows-row)*size
      const fresh=bright-- > 0
      context.fillStyle=fresh?'#e6fff3':uniform?green:cell.ink
      context.shadowColor=green;context.shadowBlur=fresh?7:0
      context.fillText(cell.c,x,y,pitch)
    }
    if(!lane.queue.length)waitCursor(lane,now,left+width-pitch,h)
    context.restore()
  })
  if(board.done){
    const cols=Math.ceil(w/(size/2))
    if(!reveal){
      reveal=now
      durationMs=board.revealMs
      deadlines=Array.from({length:cols*Math.ceil(h/size)},()=>Math.random()*(durationMs-blankMs))
    }
    const elapsed=now-reveal
    context.fillStyle='black'
    deadlines.forEach((d,i)=>{
      if(elapsed<d)return
      const x=(i%cols)*size/2,y=Math.floor(i/cols)*size
      if(elapsed<d+blankMs)context.fillRect(x,y,size/2,size)
      else context.clearRect(x,y,size/2,size)
    })
    if(elapsed>=durationMs)finish()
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
  unlock()
  const actions={h:()=>hidden=!hidden,m:()=>horizontal=!horizontal,b:()=>uniform=!uniform,
    a:choose,s:()=>{sound=!sound;unlock();tick(1100)},r:()=>enabled=!enabled,c:()=>{if(term.hasSelection())navigator.clipboard.writeText(term.getSelection())},
    v:()=>ctl('paste')}
  const key=e.code?.startsWith('Key')?e.code.slice(3).toLowerCase():e.key.toLowerCase()
  const action=key==='f11'?()=>ctl('fullscreen'):(e.ctrlKey&&e.shiftKey||e.metaKey&&['v','c'].includes(key))&&Object.hasOwn(actions,key)&&actions[key]
  if(action){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat){action();if(key==='h'&&hidden&&!editing)menu=false;trim()}return}
  if(['Control','Shift','Meta','Alt'].includes(e.key))return
  skip()
  if(e.key==='Enter'||e.key==='Escape'){editing=false;menu=false}
  else if(e.key.length===1||e.key==='Backspace'||e.key==='Delete'){
    editing=true
    if(e.key==='/'||e.key==='$')menu=true
  }else if(['ArrowUp','ArrowDown','Tab'].includes(e.key))menu=true
  if(e.key.length===1||['Enter','Backspace','Delete'].includes(e.key))tick(e.key==='Enter'?570:1320)
},true)
window.addEventListener('wheel',skip,true)
window.addEventListener('pointerdown',()=>{unlock();skip()},true)
window.addEventListener('paste',()=>{skip();editing=true},true)
async function launch(){
  await document.fonts.load('32px VGA')
  term.open(host);resize();term.focus()
  term.onData(s=>ctl('input',s))
  term.onResize(({cols,rows})=>ctl('resize',cols,rows))
  term.onRender(trim)
  term.onScroll(()=>{const b=term.buffer.active;scrolling=b.viewportY<b.baseY;trim()})
  window.addEventListener('resize',resize)
  window.matrix.listen((method,data)=>{
    if(method==='output')return term.write(black(data))
    if(method==='exit'){finish();term.writeln('\r\nCodex exited ('+data+').');return}
    if(method==='request'){pending=data;trim();return}
    if(method==='turn/start'&&(!board.active||board.done&&data.thread===board.root)){editing=false;menu=false;reveal=0;scrolling=false;term.scrollToBottom();trim()}
    board.receive(method,data)
  })
  ctl('start',term.cols,term.rows)
  requestAnimationFrame(draw)
}
launch().catch(e=>host.textContent=e.message)

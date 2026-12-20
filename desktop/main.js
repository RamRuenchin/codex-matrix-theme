const {app,BrowserWindow,ipcMain,dialog,Menu}=require('electron')
const path=require('node:path')
const {bridge,resolveCodex}=require('./bridge')
const pty=require('node-pty')
let win,term,relay,started=false
const send=(...args)=>{if(win&&!win.isDestroyed()) win.webContents.send('matrix',...args)}
const fail=text=>{dialog.showErrorBox('Codex Matrix',text);app.quit()}
app.whenReady().then(()=>{
  Menu.setApplicationMenu(null)
  win=new BrowserWindow({width:1100,height:750,minWidth:480,minHeight:320,backgroundColor:'#000000',
    title:'Codex Matrix',webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.webContents.session.setPermissionRequestHandler((wc,permission,reply)=>reply(false))
  win.on('closed',()=>app.quit())
  win.loadFile(path.join(__dirname,'index.html')).catch(e=>fail(e.message))
})
ipcMain.on('control',async(e,key,x,y)=>{
  if(e.sender!==win.webContents) return
  try {
    if(key==='fullscreen') win.setFullScreen(!win.isFullScreen())
    if(key==='paste') win.webContents.paste()
    if(key==='input') term?.write(x)
    if(key==='resize') term?.resize(x,y)
    if(key!=='start'||started) return
    started=true
    const [exe,...prefix]=resolveCodex()
    relay=await bridge([exe,...prefix],send,fail)
    const env={...process.env,TERM:'xterm-256color',COLORTERM:'truecolor',MATRIX_SESSION_TOKEN:relay.token}
    const args=[...prefix,'--remote',relay.url,'--remote-auth-token-env','MATRIX_SESSION_TOKEN',
      '-c','tui.status_line_use_colors=false']
    term=pty.spawn(exe,args,{cwd:process.cwd(),env,cols:x,rows:y,name:'xterm-256color'})
    term.onData(s=>send('output',s))
    term.onExit(({exitCode})=>{term=null;if(exitCode) send('exit',exitCode);else app.quit()})
  } catch(err){fail(err.message)}
})
app.once('before-quit',()=>{relay?.stop();term?.kill()})

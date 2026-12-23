const {app,BrowserWindow,ipcMain,dialog,Menu}=require('electron')
const {spawn}=require('node:child_process')
const fs=require('node:fs')
const path=require('node:path')
const {agents,find}=require('./agents')
const {Rpc}=require('./rpc')
const {AgySubagents}=require('./agy-subagents')
// Usage: electron main.js -- <agy|claude|codex>
let argv=process.argv.slice(process.argv.findIndex(a=>path.resolve(a)===__filename)+1)
if(argv[0]==='--')argv=argv.slice(1)
const name=argv[0],tool=agents[name],cwd=process.cwd()
const title=tool?'Matrix · '+tool.title:'Matrix'
// The window may call only these agent methods; the folder is always the launch folder.
const allowed=new Set(['session/new','session/load','session/resume','session/list','session/prompt','session/set_config_option'])
const withFolder=new Set(['session/new','session/load','session/resume','session/list'])
const handoffFile=process.env.MATRIX_HANDOFF_FILE||''
delete process.env.MATRIX_HANDOFF_FILE
let win,rpc,started,reader,permissionId=0,handingOff=false
const permissions=new Map()
const send=(...args)=>{if(win&&!win.isDestroyed())win.webContents.send('acp',...args)}
const fail=text=>{dialog.showErrorBox(title,text);app.quit()}
const own=e=>win&&e.sender===win.webContents
app.whenReady().then(()=>{
  // macOS needs an Edit menu for Cmd+C and Cmd+V.
  Menu.setApplicationMenu(process.platform==='darwin'?Menu.buildFromTemplate([{role:'appMenu'},{role:'editMenu'}]):null)
  if(!tool)return fail('Usage: matrix <'+Object.keys(agents).join('|')+'>')
  win=new BrowserWindow({width:1100,height:750,minWidth:480,minHeight:320,backgroundColor:'#000000',title,
    webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  win.webContents.on('will-navigate',e=>e.preventDefault())
  win.webContents.session.setPermissionRequestHandler((wc,permission,reply)=>reply(false))
  win.on('closed',()=>app.quit())
  win.loadFile(path.join(__dirname,'index.html'),{query:{tool:name,title:tool.title}}).catch(e=>fail(e.message))
})
async function start(){
  const {cmd,args,env}=tool.start()
  rpc=new Rpc(cmd,args,{cwd,env:{...process.env,...env}})
  rpc.onNotification=(method,params)=>send('notify',method,params)
  rpc.onRequest=(method,params)=>{
    if(method!=='session/request_permission')return Promise.reject({code:-32601,message:'Not supported by Matrix'})
    return new Promise(resolve=>{permissions.set(++permissionId,resolve);send('permission',permissionId,params)})
  }
  rpc.onExit=(code,stderr)=>{reader?.stop();send('exit',String(code),stderr.trim().split('\n').slice(-6).join('\n'))}
  if(name==='agy')reader=new AgySubagents((method,params)=>send('notify',method,params))
  const init=await rpc.request('initialize',{protocolVersion:1,clientInfo:{name:'matrix',title:'Matrix',version:'0.1.0'},
    clientCapabilities:{fs:{readTextFile:false,writeTextFile:false},terminal:false,subagents:{}}})
  return {init,cwd,tool:name}
}
const result=promise=>promise.then(result=>({result}),error=>({error:{code:error?.code,message:error?.message||String(error)}}))
ipcMain.handle('start',e=>{
  if(!own(e))return
  started??=result(start())
  return started
})
ipcMain.handle('call',async(e,method,params)=>{
  if(!own(e)||!rpc||!allowed.has(method))return {error:{message:'Not allowed'}}
  params={...params}
  if(withFolder.has(method))params.cwd=cwd
  if(method!=='session/list'&&withFolder.has(method))Object.assign(params,{mcpServers:[]},tool.session)
  const reply=await result(rpc.request(method,params))
  const id=reply.result?.sessionId||params.sessionId
  if(reader&&id&&['session/new','session/load','session/resume'].includes(method))reader.watch(id)
  return reply
})
ipcMain.on('cancel',(e,sessionId)=>{if(own(e))rpc?.notify('session/cancel',{sessionId})})
ipcMain.on('permission',(e,id,outcome)=>{
  if(!own(e)||!permissions.has(id))return
  permissions.get(id)({outcome});permissions.delete(id)
})
ipcMain.on('control',async(e,key,arg)=>{
  if(!own(e))return
  if(key==='fullscreen')win.setFullScreen(!win.isFullScreen())
  if(key==='quit')app.quit()
  if(key==='handoff'){
    if(handingOff)return
    handingOff=true
    const id=typeof arg==='string'&&/^[A-Za-z0-9._:-]{1,128}$/.test(arg)?arg:''
    let next
    try{next=tool.resume(id)}catch(err){handingOff=false;return fail(err.message)}
    reader?.stop()
    if(rpc&&!rpc.exited){
      rpc.onExit=()=>{}
      rpc.stop()
      await Promise.race([new Promise(r=>rpc.proc.once('exit',r)),new Promise(r=>setTimeout(r,400))])
    }
    if(handoffFile){
      if(process.platform==='win32'){
        const q=s=>'"'+String(s).replace(/"/g,'""')+'"'
        fs.writeFileSync(handoffFile,[q(next.cmd),...next.args.map(q)].join(' ')+'\r\n','utf8')
      }else{
        fs.writeFileSync(handoffFile,[next.cmd,...next.args].join('\0')+'\0',{encoding:'utf8',mode:0o600})
      }
    }else if(process.platform!=='win32'){
      for(const [bin,flag] of [['x-terminal-emulator','-e'],['gnome-terminal','--'],['konsole','-e'],['xfce4-terminal','-x'],['kitty','--'],['alacritty','-e'],['xterm','-e']]){
        const term=find(bin)
        if(term){spawn(term,[flag,next.cmd,...next.args],{cwd,detached:true,stdio:'ignore'}).unref();break}
      }
    }
    app.quit()
  }
})
app.once('before-quit',()=>{reader?.stop();rpc?.stop()})

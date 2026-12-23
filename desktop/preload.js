const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('matrix',{
  start:()=>ipcRenderer.invoke('start'),
  call:(method,params)=>ipcRenderer.invoke('call',method,params),
  cancel:sessionId=>ipcRenderer.send('cancel',sessionId),
  permit:(id,outcome)=>ipcRenderer.send('permission',id,outcome),
  control:(key,arg)=>ipcRenderer.send('control',key,arg),
  listen:fn=>ipcRenderer.on('acp',(_,type,...args)=>fn(type,...args))
})

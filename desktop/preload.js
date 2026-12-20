const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('matrix',{
  control:(key,x,y)=>ipcRenderer.send('control',key,x,y),
  listen:fn=>ipcRenderer.on('matrix',(_,key,data)=>fn(key,data))
})

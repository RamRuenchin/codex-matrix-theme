const fs=require('node:fs')
const path=require('node:path')
const {resolveCodex}=require('./bridge')
if(process.platform==='darwin'){
  fs.chmodSync(path.join(__dirname,'node_modules','node-pty','prebuilds','darwin-'+process.arch,'spawn-helper'),0o755)
}
require('node-pty')
const electron=require('electron')
// Some Ubuntu desktops restrict unprivileged user namespaces. Reuse an
// existing system Chrome sandbox when available, without changing permissions.
if(process.platform==='linux'){
  const helper=path.join(path.dirname(electron),'chrome-sandbox')
  const chrome='/opt/google/chrome/chrome-sandbox'
  if(!process.env.ELECTRON_OVERRIDE_DIST_PATH && fs.existsSync(chrome) && fs.existsSync(helper)){
    const stat=fs.statSync(chrome)
    if(stat.uid===0 && (stat.mode&0o4777)===0o4755 && !fs.lstatSync(helper).isSymbolicLink()){
      fs.symlinkSync(chrome,helper+'.link')
      fs.renameSync(helper+'.link',helper)
    }
  }
}
resolveCodex()
console.log('Codex Matrix is ready. Keep this directory in place.')

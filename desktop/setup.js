const fs=require('node:fs')
const path=require('node:path')
const {resolveCodex}=require('./bridge')
if(process.platform==='darwin'){
  fs.chmodSync(path.join(__dirname,'node_modules','node-pty','prebuilds','darwin-'+process.arch,'spawn-helper'),0o755)
}
require('node-pty')
require('electron')
resolveCodex()
console.log('Codex Matrix is ready. Keep this directory in place.')

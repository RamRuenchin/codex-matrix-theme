const fs=require('node:fs')
const path=require('node:path')
// Downloads the Electron runtime on first use.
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
// Each tool needs only its own CLI.
const {find}=require('./agents')
const ready=[['agy','agy'],['claude','claude'],['codex','codex'],['opencode','opencode']].filter(([,cli])=>find(cli,cli==='claude'||cli==='codex')).map(([name])=>name)
if(!ready.length)throw Error('Install Antigravity CLI (agy), Claude Code, Codex CLI or OpenCode first.')
console.log('Matrix is ready for: '+ready.join(', ')+'. Keep this folder in place.')

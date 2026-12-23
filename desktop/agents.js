const fs=require('node:fs')
const path=require('node:path')
// Find a program on PATH without a shell, the same way on every system.
// Windows: .exe, and .cmd shims only where the adapter knows how to run them.
function find(name,allowCmd=false){
  const exts=process.platform==='win32'?['.exe',...(allowCmd?['.cmd']:[])]:['']
  for(const entry of (process.env.PATH||process.env.Path||'').split(path.delimiter)){
    const dir=entry.replace(/^"|"$/g,'')
    if(!path.isAbsolute(dir))continue
    for(const ext of exts){
      const file=path.join(dir,name+ext)
      if(fs.existsSync(file)&&fs.statSync(file).isFile())return file
    }
  }
  return ''
}
function need(name,label,allowCmd){
  const file=find(name,allowCmd)
  if(!file)throw Error('Install '+label+', sign in once in a terminal, and start Matrix from a terminal with '+name+' on PATH.')
  return file
}
// An ACP adapter package runs under Electron's own Node, so no separate Node is needed.
function adapter(pkg,env){
  const manifest=require.resolve(pkg+'/package.json')
  const bin=require(manifest).bin
  const script=path.join(path.dirname(manifest),typeof bin==='string'?bin:Object.values(bin)[0])
  return {cmd:process.execPath,args:[script],env:{ELECTRON_RUN_AS_NODE:'1',...env}}
}
// The old Codex Matrix's rule: Codex otherwise tends to delegate through the
// CLI Subagents plugin, whose lanes Matrix cannot show.
const nativeSubagents='When delegation is requested, use native Codex subagents unless the user explicitly asks for CLI Subagents. Call collaboration.spawn_agent and collaboration.wait_agent directly as top-level tools, never through functions.exec or a shell. Only report a launch after receiving an agent ID. If native delegation fails, report the actual error without switching providers.'
const agents={
  agy:{title:'Antigravity',
    start:()=>({cmd:need('agy','Antigravity CLI (agy)'),args:['acp'],env:{}}),
    resume:id=>({cmd:need('agy','Antigravity CLI (agy)'),args:id?['--resume',id]:[]})},
  claude:{title:'Claude Code',
    start:()=>adapter('@agentclientprotocol/claude-agent-acp',{CLAUDE_CODE_EXECUTABLE:need('claude','Claude Code',true)}),
    resume:id=>({cmd:need('claude','Claude Code',true),args:id?['--resume',id]:[]})},
  codex:{title:'Codex',
    start:()=>adapter('@agentclientprotocol/codex-acp',{CODEX_PATH:need('codex','Codex CLI',true)}),
    resume:id=>({cmd:need('codex','Codex CLI',true),args:id?['resume',id]:[]}),
    session:{systemPrompt:{mode:'append',content:[{type:'text',text:nativeSubagents}]}}},
  opencode:{title:'OpenCode',
    start:()=>({cmd:need('opencode','OpenCode'),args:['acp'],env:{}}),
    resume:id=>({cmd:need('opencode','OpenCode'),args:id?['--session',id]:[]})}
}
module.exports={agents,find}

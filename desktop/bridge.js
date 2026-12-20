const {spawn} = require('node:child_process')
const {randomBytes} = require('node:crypto')
const {createInterface} = require('node:readline')
const {WebSocketServer} = require('ws')
const fs = require('node:fs')
const path = require('node:path')

// Never pass prompts, paths or flags through cmd.exe or a shell.
function resolveCodex() {
  for (const entry of process.env.PATH.split(path.delimiter)) {
    const dir=entry.replace(/^"|"$/g,'')
    if (!path.isAbsolute(dir)) continue
    const exe=path.join(dir,process.platform==='win32'?'codex.exe':'codex')
    if (fs.existsSync(exe)) return [exe]
    if (process.platform==='win32') {
      const script=path.join(dir,'node_modules','@openai','codex','bin','codex.js')
      if (fs.existsSync(script)) {
        const node=process.env.PATH.split(path.delimiter).map(d=>path.join(d.replace(/^"|"$/g,''),'node.exe'))
          .find(f=>path.isAbsolute(f)&&fs.existsSync(f))
        if(node)return [node,script]
      }
    }
  }
  throw Error('Install Codex CLI and run this launcher from a terminal with codex on PATH.')
}

async function bridge(command,emit,fail) {
  const token=randomBytes(32).toString('hex')
  const server=new WebSocketServer({host:'127.0.0.1',port:0,perMessageDeflate:false,
    verifyClient:({req})=>!req.headers.origin && req.headers.authorization==='Bearer '+token})
  await new Promise((ok,bad)=>{server.once('listening',ok);server.once('error',bad)})
  const routes=require('./delegation').routing()
  const pending=new Set()
  let child,client
  function observe(line,out) {
    const msg=JSON.parse(line), m=msg.method, p=msg.params||{}
    if(out)routes.outgoing(msg)
    else routes.incoming(msg)
    if(!out && m && msg.id!=null) {
      pending.add(msg.id)
      emit('request',true)
    }
    if(out && !m && pending.delete(msg.id)) emit('request',pending.size>0)
    if(out ? m==='turn/start' : ['turn/started','turn/completed','item/started','item/completed','item/agentMessage/delta'].includes(m)){
      const i=p.item||{}
      if(m.startsWith('item/') && m!=='item/agentMessage/delta' &&
        !['agentMessage','commandExecution','mcpToolCall','collabAgentToolCall','subAgentActivity'].includes(i.type)) return
      emit(m,{thread:p.threadId,id:i.id||p.itemId,kind:i.type,phase:i.phase,
        text:i.text,delta:p.delta,tool:i.tool,code:i.exitCode,child:i.agentThreadId,
        name:i.agentPath,event:i.kind,status:p.turn?.status})
    }
    return out&&['thread/start','thread/resume','thread/fork','turn/start'].includes(m)?JSON.stringify(msg):line
  }
  server.on('connection',ws=>{
    if(client) return ws.close()
    client=ws
    const proc=child=spawn(command[0],[...command.slice(1),'app-server','--stdio'],
      {stdio:['pipe','pipe','ignore'],windowsHide:true})
    proc.on('error',e=>fail(e.message))
    proc.stdin.on('error',()=>ws.close())
    proc.on('exit',()=>ws.close())
    createInterface({input:proc.stdout}).on('line',line=>{
      try { observe(line,false) } catch { return }
      if(ws.readyState===1) ws.send(line)
    })
    ws.on('message',data=>{
      let line=data.toString()
      try { line=observe(line,true) } catch { return ws.close() }
      proc.stdin.write(line+'\n')
    })
    ws.on('error',()=>ws.terminate())
    ws.on('close',()=>{proc.stdin.end();client=null})
  })
  return {url:'ws://127.0.0.1:'+server.address().port,token,
    stop(){client?.terminate();server.close();child?.stdin.end();child?.kill()}}
}
module.exports={resolveCodex,bridge}

const assert=require('node:assert/strict')
const fs=require('node:fs')
const os=require('node:os')
const path=require('node:path')
const {Session}=require('./session')
const {markdown}=require('./markdown')
const {Streams,shades}=require('./stream')
const {agents}=require('./agents')
const {AgySubagents}=require('./agy-subagents')
const {Rpc}=require('./rpc')

// Replay recorded ACP traffic from each tool (test/*.json, personal data removed).
function replay(name){
  const s=new Session(),events=[]
  s.on((type,data)=>events.push(type))
  for(const msg of require('./test/'+name+'.json')){
    if(msg.result?.sessionId&&!s.id)s.start(msg.result)
    else if(msg.method==='session/update')s.update(msg.params.sessionId,msg.params.update)
    else if(msg.method==='quota/status_update')s.setQuota(msg.params)
    else if(msg.result?.stopReason)s.finish(msg.result)
  }
  return s
}
const text=(thread,type)=>thread.items.filter(i=>i.type===type).map(i=>i.text).join('\n')
{
  const s=replay('agy-1')
  assert.equal(s.label('model'),'Gemini Neon')
  assert.equal(s.usage.size,1048576)
  assert(s.commands.length>10)
  assert.match(text(s.root,'agent'),/END/)
  const tool=s.root.items.find(i=>i.type==='tool')
  assert.equal(tool.status,'completed')
  assert.equal(tool.title,'echo matrix-probe')
  assert(s.title)
  console.log('agy replay passed')
}
{
  const s=replay('codex-1')
  assert.match(s.label('model'),/Astra/)
  assert.equal(s.label('thought_level').toLowerCase(),'medium')
  assert(s.quota.some(p=>p.meters.some(m=>m.status==='exceeded')))
  assert.match(s.root.items.find(i=>i.type==='tool').output,/matrix-probe/)
  // A no-output turn (e.g. /plan) must not reuse an earlier turn's answer.
  let ended=null;s.on((t,d)=>{if(t==='turn'&&d.phase==='end')ended=d})
  s.prompt('/plan');s.finish({stopReason:'end_turn'})
  assert.equal(ended.answer,undefined)
  console.log('Codex replay passed')
}
{
  const s=replay('claude-2')
  assert(s.cost.amount>0)
  assert.equal(s.root.items.find(i=>i.type==='tool'&&i.name==='Write').status,'failed')
  console.log('Claude replay passed')
}
{
  const s=replay('claude-4')
  const child=[...s.threads.values()].find(t=>t.parent)
  assert(child,'subagent session')
  assert.equal(child.state,'idle')
  assert(child.items.filter(i=>i.type==='tool').length>=2)
  assert(child.items.some(i=>i.type==='agent'&&i.text.includes('Folder')))
  assert(s.root.items.some(i=>i.type==='subagent'&&i.child===child))
  assert(!s.root.items.some(i=>i.type==='user'&&i.text.startsWith('List the files')),'parent copies of child messages are skipped')
  console.log('Claude subagent replay passed')
}
{
  const html=markdown('**bold** `x` <img src=x onerror=alert(1)> [link](javascript:alert(1))\n- item\n```\n<b>code</b>\n```')
  assert(!html.includes('<img')&&!html.includes('javascript:')&&html.includes('&lt;b&gt;code'))
  assert(html.includes('<b>bold</b>')&&html.includes('<code>x</code>')&&html.includes('- item')&&!html.includes('•'))
  console.log('Markdown escaping passed')
}
{
  const b=new Streams()
  b.receive('turn/start',{thread:'root'})
  b.receive('item/agentMessage/delta',{thread:'root',id:'m1',delta:'const x = 42;'})
  const lane=b.shown()[0]
  while(lane.queue.length)lane.step(10)
  const original=lane.cells.map(c=>c.base).join('')
  assert.equal(original,'const x = 42;')
  for(let i=0;i<25;i++)lane.mutate(50,false)
  for(const cell of lane.cells){
    assert(shades.includes(cell.ink))
    if(cell.ttl>0){cell.ttl=1}
  }
  lane.mutate(50,true)
  assert(lane.cells.every(c=>c.ttl>0||c.c===c.base))
  console.log('Stream discrete mutation passed')
}
{
  const fakeBin=fs.mkdtempSync(path.join(os.tmpdir(),'matrix-bins-'))
  const oldPath=process.env.PATH
  try{
    for(const bin of ['agy','claude','codex','opencode']){
      const p=path.join(fakeBin,bin)
      fs.writeFileSync(p,'#!/bin/sh\n',{mode:0o755})
    }
    process.env.PATH=fakeBin
    assert.deepEqual(agents.agy.resume('s-1').args,['--resume','s-1'])
    assert.deepEqual(agents.claude.resume('s-1').args,['--resume','s-1'])
    assert.deepEqual(agents.codex.resume('s-1').args,['resume','s-1'])
    assert.deepEqual(agents.opencode.resume('s-1').args,['--session','s-1'])
    for(const k of ['agy','claude','codex','opencode'])assert.deepEqual(agents[k].resume('').args,[])
    console.log('CLI handoff resume commands passed')
  }finally{
    process.env.PATH=oldPath
    fs.rmSync(fakeBin,{recursive:true,force:true})
  }
}
// agy subagents: follow a child's transcript and report it as an ACP subagent session.
;(async()=>{
  const home=fs.mkdtempSync(path.join(os.tmpdir(),'matrix-agy-'))
  try{
    const brain=path.join(home,'.gemini','antigravity-cli','brain')
    const root='aaaaaaaa-0000-0000-0000-000000000001',kid='bbbbbbbb-0000-0000-0000-000000000002'
    const logs=id=>{const d=path.join(brain,id,'.system_generated','logs');fs.mkdirSync(d,{recursive:true});return path.join(d,'transcript.jsonl')}
    const line=o=>JSON.stringify(o)+'\n'
    fs.writeFileSync(logs(root),line({step_index:0,type:'USER_INPUT',source:'USER_EXPLICIT',content:'old'}))
    const s=new Session();s.start({sessionId:root})
    const reader=new AgySubagents((m,p)=>s.update(p.sessionId,p.update),{home,intervalMs:5})
    reader.watch(root)
    fs.appendFileSync(logs(root),line({step_index:1,type:'PLANNER_RESPONSE',source:'MODEL',tool_calls:[{name:'invoke_subagent',args:{Role:'"Snow Poet"',Prompt:'"Write a poem"'}}]}))
    const kidLog=logs(kid)
    fs.writeFileSync(kidLog,line({step_index:0,type:'SYSTEM_MESSAGE',source:'SYSTEM',content:'hidden'}))
    fs.appendFileSync(logs(root),line({step_index:2,type:'GENERIC',source:'MODEL',content:'Started '+kid}))
    fs.appendFileSync(kidLog,line({step_index:1,type:'PLANNER_RESPONSE',source:'MODEL',thinking:'Plan it',content:'Looking',tool_calls:[{name:'run_command',args:{CommandLine:'"ls"'}}]}))
    fs.appendFileSync(kidLog,line({step_index:2,type:'GENERIC',source:'MODEL',status:'DONE',exit_code:0}))
    fs.appendFileSync(kidLog,line({step_index:3,type:'PLANNER_RESPONSE',source:'MODEL',content:'Snow falls',truncated_fields:['content']}))
    fs.writeFileSync(path.join(path.dirname(kidLog),'transcript_full.jsonl'),line({step_index:3,content:'Snow falls softly. END'}))
    await new Promise(r=>setTimeout(r,80))
    reader.stop()
    const child=s.threads.get(kid)
    assert.equal(child.title,'Snow Poet')
    assert.equal(child.state,'idle')
    assert.deepEqual(child.items.map(i=>i.type),['user','thought','agent','tool','agent'])
    assert.equal(child.items[0].text,'Write a poem')
    assert.equal(child.items[3].title,'ls')
    assert.equal(child.items[3].status,'completed')
    assert.equal(child.items[4].text,'Snow falls softly. END')
    console.log('agy subagent transcripts passed')
  }finally{fs.rmSync(home,{recursive:true,force:true})}
  // Transport: requests, notifications and a request from the agent.
  const fake=`const rl=require('readline').createInterface({input:process.stdin});const out=m=>process.stdout.write(JSON.stringify(m)+'\\n')
rl.on('line',l=>{const m=JSON.parse(l);if(m.method==='initialize'){out({jsonrpc:'2.0',method:'session/update',params:{x:1}});out({jsonrpc:'2.0',id:'p',method:'session/request_permission',params:{}})}
else if(m.id==='p'){out({jsonrpc:'2.0',id:1,result:{echo:m.result}})}})`
  const rpc=new Rpc(process.execPath,['-e',fake],{})
  const seen=[]
  rpc.onNotification=(method,params)=>seen.push(method)
  rpc.onRequest=async method=>({answered:method})
  const reply=await rpc.request('initialize',{})
  assert.deepEqual(reply,{echo:{answered:'session/request_permission'}})
  assert.deepEqual(seen,['session/update'])
  rpc.stop()
  console.log('JSON-RPC transport passed')
})().catch(e=>{console.error(e);process.exit(1)})

const assert=require('node:assert/strict')
const {Streams}=require('./stream')
const s=new Streams()
s.receive('turn/start',{thread:'m'})
for(const child of ['a','b','c','d'])s.receive('item/started',{thread:'m',kind:'subAgentActivity',child})
assert.equal(s.shown().length,4)
s.selected=['d']
assert.equal(s.shown()[1].name,'d')
const item={thread:'m',id:'a',kind:'agentMessage',phase:'final_answer'}
s.receive('item/agentMessage/delta',{...item,delta:'abcdefgh'})
s.receive('item/completed',{...item,text:'abcdefgh'})
s.receive('turn/completed',{thread:'m',status:'completed'})
assert(s.answer&&s.done)
const lane=s.shown()[0]
assert.equal(lane.queue.length,8)
for(let i=0;i<8;i++)lane.step(3)
assert.equal(lane.visible(3,6).map(c=>c.c).join(''),'cdefgh')
console.log('Stream checks passed')
s.receive('turn/start',{thread:'m'})
const long='0123456789 '.repeat(240)+'END'
s.receive('item/agentMessage/delta',{...item,delta:long.slice(0,80)})
const main=s.shown()[0]
for(let i=0;i<40;i++)main.step(10)
s.receive('item/completed',{...item,text:long})
s.receive('turn/completed',{thread:'m',status:'completed'})
while(main.queue.length)main.step(10)
assert.equal(main.cells.map(c=>c.c).join(''),long)
assert.equal(main.visible(10,30).map(c=>c.c).join(''),long.slice(-30))
console.log('Partial delta and long answer passed')
const t=new Streams()
t.receive('turn/start',{thread:'main'})
t.receive('turn/start',{thread:'title'})
t.receive('item/completed',{thread:'title',kind:'agentMessage',text:'title'})
t.receive('turn/completed',{thread:'title',status:'completed'})
assert.equal(t.root,'main')
assert(!t.done)
assert.equal(t.shown()[0].queue.length,0)
const {routing,plugin}=require('./delegation')
const route=routing()
route.incoming({result:{thread:{id:'main'},disabledPluginIds:['other']}})
function turn(text){
  const params={threadId:'main',input:[{type:'text',text}]}
  route.outgoing({method:'turn/start',params})
  return params.disabledPluginIds
}
for(const phrase of ['Use CLI Subagents for this', 'spawn 3 CLI subagents', '使用 CLI Subagents', '$cli-subagents write stories']){
  assert.deepEqual(turn(phrase),['other'])
  assert.deepEqual(turn('spawn 3 subagents'),['other',plugin])
}
for(const phrase of ['use native codex agents','Do not use CLI Subagents','What is CLI Subagents?','> use CLI subagents']){
  assert.deepEqual(turn(phrase),['other',plugin])
}
console.log('Native default, explicit opt-in and reset passed')
for(const [length,ms] of [[1,280],[100,550],[900,1150],[10000,2000]]){
  t.reset('m')
  t.receive('item/completed',{...item,phase:'commentary',text:'x'.repeat(500)})
  t.receive('item/agentMessage/delta',{...item,delta:'🌱'})
  t.receive('item/completed',{...item,text:length===1?'':'🌱'+'x'.repeat(length-1)})
  assert.equal(t.revealMs,ms)
}
console.log('Adaptive reveal timing passed')

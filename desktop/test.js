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

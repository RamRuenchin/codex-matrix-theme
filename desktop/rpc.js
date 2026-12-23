const {spawn}=require('node:child_process')
// JSON-RPC 2.0 over newline-delimited JSON on an agent's stdio (ACP transport).
class Rpc{
  constructor(cmd,args,options){
    this.pending=new Map();this.nextId=0;this.stderr=''
    this.onNotification=()=>{};this.onRequest=async()=>{throw {code:-32601,message:'Method not found'}};this.onExit=()=>{}
    const proc=this.proc=spawn(cmd,args,{...options,stdio:['pipe','pipe','pipe'],windowsHide:true})
    let buffer=''
    proc.stdout.setEncoding('utf8')
    proc.stdout.on('data',chunk=>{
      buffer+=chunk
      for(let i;(i=buffer.indexOf('\n'))>=0;){
        const line=buffer.slice(0,i).trim();buffer=buffer.slice(i+1)
        if(!line)continue
        let msg;try{msg=JSON.parse(line)}catch{continue}
        this.handle(msg)
      }
    })
    proc.stderr.setEncoding('utf8')
    proc.stderr.on('data',s=>{this.stderr=(this.stderr+s).slice(-4000)})
    proc.stdin.on('error',()=>{})
    const exit=code=>{
      if(this.exited)return
      this.exited=true
      for(const {reject} of this.pending.values())reject({code:-32000,message:'The agent stopped.'})
      this.pending.clear()
      this.onExit(code,this.stderr)
    }
    proc.on('error',e=>exit(e.message))
    proc.on('exit',(code,signal)=>exit(code??signal))
  }
  handle(msg){
    if(msg.id!=null&&!msg.method){
      const waiter=this.pending.get(msg.id)
      if(!waiter)return
      this.pending.delete(msg.id)
      msg.error?waiter.reject(msg.error):waiter.resolve(msg.result)
    }else if(msg.method&&msg.id!=null){
      Promise.resolve().then(()=>this.onRequest(msg.method,msg.params))
        .then(result=>this.write({jsonrpc:'2.0',id:msg.id,result:result??null}),
          err=>this.write({jsonrpc:'2.0',id:msg.id,error:{code:err?.code??-32603,message:err?.message??String(err)}}))
    }else if(msg.method)this.onNotification(msg.method,msg.params)
  }
  write(msg){if(!this.exited)this.proc.stdin.write(JSON.stringify(msg)+'\n')}
  request(method,params){
    return new Promise((resolve,reject)=>{
      if(this.exited)return reject({code:-32000,message:'The agent stopped.'})
      const id=++this.nextId
      this.pending.set(id,{resolve,reject})
      this.write({jsonrpc:'2.0',id,method,params})
    })
  }
  notify(method,params){this.write({jsonrpc:'2.0',method,params})}
  stop(){this.proc.stdin.end();this.proc.kill()}
}
module.exports={Rpc}

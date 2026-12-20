const plugin='cli-subagents@cli-subagents'
const instruction='When delegation is requested, use native Codex subagents unless the user explicitly asks for CLI Subagents. Call collaboration.spawn_agent and collaboration.wait_agent directly as top-level tools, never through functions.exec or a shell. Only report a launch after receiving an agent ID. If native delegation fails, report the actual error without switching providers.'

function explicit(input){
  return input.some(item=>{
    if(['skill','mention'].includes(item.type))return /^(?:cli-subagents:)?cli-subagents$/i.test(item.name)
    if(item.type!=='text')return false
    const text=item.text.replace(/```[\s\S]*?```/g,'').replace(/^>.*$/gm,'')
    if(/(?:\b(?:do not|don't|don’t|never|avoid|without|instead of|no|not)\b|不要|别用|不用|禁止)[^.!?\n。]{0,48}(?:cli[ _-]*sub[ _-]*agents?|\bcsa\b)/i.test(text))return false
    return /(?:^\s*\$cli-subagents\b|^\s*cli[ _-]*sub[ _-]*agents?\s*(?:[:：,]|$)|\b(?:use|using|via|with|launch|run|spawn|start|switch to|delegate to)\s+(?:(?:the|\d+|one|two|three|four|five|six|seven|eight|nine|ten)\s+)?(?:cli[ _-]*sub[ _-]*agents?|csa)\b|(?:用|使用|调用|启动|派出)\s*(?:\d+个?)?\s*(?:cli[ _-]*sub[ _-]*agents?|csa))/i.test(text)
  })
}

function routing(){
  const disabled=new Map()
  return {
    incoming({result:r}){
      if(r?.thread?.id&&Array.isArray(r.disabledPluginIds))disabled.set(r.thread.id,r.disabledPluginIds)
    },
    outgoing(msg){
      const {method,params:p}=msg
      if(!p)return
      if(['thread/start','thread/resume','thread/fork'].includes(method)&&!p.isolatedDynamicTools){
        p.developerInstructions=[p.developerInstructions,instruction].filter(Boolean).join('\n\n')
      }
      if(method==='thread/settings/update'&&Array.isArray(p.disabledPluginIds))disabled.set(p.threadId,p.disabledPluginIds)
      if(method!=='turn/start'||p.parentTurnId||p.outputSchema||!p.input?.length)return
      const current=p.disabledPluginIds??disabled.get(p.threadId)
      if(!current)return
      const ids=new Set(current)
      if(explicit(p.input))ids.delete(plugin)
      else ids.add(plugin)
      p.disabledPluginIds=[...ids]
      disabled.set(p.threadId,p.disabledPluginIds)
    }
  }
}
module.exports={routing,explicit,plugin}

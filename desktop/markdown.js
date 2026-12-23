// A small, safe Markdown renderer: everything is escaped first, then only a
// few tags are added back. Links are shown as text and never navigate.
const escapeHtml=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
function inline(s){
  return s.replace(/`([^`\n]+)`/g,'<code>$1</code>')
    .replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g,'$1<i>$2</i>')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g,'<u>$1</u>')
}
function markdown(text){
  const out=[],parts=String(text).split(/^```[^\n]*\n?/m)
  parts.forEach((part,i)=>{
    const safe=escapeHtml(part)
    if(i%2){out.push('<pre>'+safe.replace(/\n$/,'')+'</pre>');return}
    out.push(safe.split('\n').map(line=>{
      const h=line.match(/^#{1,6}\s+(.*)$/)
      if(h)return '<span class="h">'+inline(h[1])+'</span>'
      return inline(line.replace(/^(\s*)[-*]\s+/,'$1- '))
    }).join('\n'))
  })
  return out.join('')
}
if(typeof module!=='undefined')module.exports={markdown,escapeHtml}

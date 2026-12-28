import {read,save,has,esc,data,groups,categories,entries,url,check} from './catalog.mjs';
import {library,cover,icon} from './library.mjs';

function guide(entry, offline) {
  const {path,category:c,title,body,shortcuts=[],subtitle='',summary}=entry;
  const explorer=entry.layout==='explorer';
  const base=offline?url:'../../../';
  const link=(dest,label)=>`<a href="${base}${dest}/">${esc(label)}</a>`;
  const breadcrumb=link(c.group.id,c.group.name)+' <i>/</i> '+link(c.path,c.name);
  const image=p=>offline?data(p):base+p;
  function asset(p){
    const css=p.endsWith('.css');
    if(offline)return css?`<style>\n${read(p)}</style>`:`<script>\n${read(p)}</script>`;
    return css?`<link rel="stylesheet" href="${base+p}">`:`<script defer src="${base+p}"></script>`;
  }
  const extra=ext=>has(path+'/'+ext)?asset(path+'/'+ext):'';
  const shared=ext=>entry.models
    ? (ext==='css'?asset('assets/profiles.css'):'')+asset('assets/series.'+ext)+(entry.viewSource?asset(entry.viewSource+'/views.'+ext):'')
    :entry.profile?asset('assets/profiles.'+ext):entry.viewSource?asset(entry.viewSource+'/views.'+ext):'';
  const brand=`<a class="logo" href="${base}"><img alt="" width="34" height="34" src="${image('assets/mark.svg')}">HardwareHub</a>`;
  const nav=shortcuts.map(([name,id])=>`<a href="#${esc(id)}">${esc(name)}</a>`).join('');
  const download=!offline && entry.offline?`<a class="download" aria-label="下载离线报告" href="${base}downloads/${entry.offline}" download>${icon('download')}<span>离线版</span></a>`:'';
  let content=body.replaceAll('{{breadcrumb}}',breadcrumb);
  if(!content.includes('<main>')){
    content=`<main class="frame plain"><div class="kicker">${breadcrumb}</div><h1>${esc(title)}</h1><p class="lede">${esc(summary)}</p><article>${content}</article></main>`;
  }
  content=content.replaceAll('{{root}}','../../../');
  if(offline)content=content.replace(/(src|href)="([^"#][^"]*)"/g,(match,attr,value)=>{
    if(/^https:/.test(value))return match;
    const p=value.startsWith('../../../')?value.slice(9):path+'/'+value;
    if(attr==='src'||p.endsWith('.svg'))return attr+'="'+data(p)+'"';
    return 'href="'+url+p+'"';
  });
  if(explorer){
    content=content.replaceAll('{{brand}}',brand).replaceAll('{{download}}',download);
  }
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc([title,subtitle,'HardwareHub'].filter(Boolean).join(' · '))}</title>
<meta name="description" content="${esc(summary)}">
<link rel="icon" href="${image('assets/mark.svg')}">
<link rel="canonical" href="${url+path}/">
${asset('assets/site.css')}
${extra('style.css')}${shared('css')}
</head>
<body id="top">
<a class="skip" href="#${explorer?'work':'content'}">跳到正文</a>
${explorer?content.trim():`<div class="mast">
 <div class="frame mastin">
  ${brand}
  <nav class="shortcuts" aria-label="快速访问">${nav}</nav>
  <div class="links">${link(c.path,c.name+' 目录')}${download}</div>
 </div>
 <div class="progressline" aria-hidden="true"></div>
</div>
<div id="content">
${content.trim()}
</div>
<div class="endbar"><div class="frame">${brand}<a class="return-library" href="${base}">返回资料库</a><a href="#top">回到顶部 ${icon('up')}</a></div></div>
${asset('assets/site.js')}`}
${shared('js')}${extra('script.js')}
</body></html>`;
}

// Build both forms from the same source. No runtime network requests are required.
const pages=new Map([['index.html',library()]]);
for(const g of groups)pages.set(g.id+'/index.html',library(g));
for(const c of categories)pages.set(c.path+'/index.html',library(c.group,c));
for(const e of entries){
  pages.set(e.path+'/index.html',guide(e,false));
  if(e.offline)pages.set('downloads/'+e.offline,guide(e,true));
}
for(const [name,text] of pages){
  check(!text.includes('{{root}}')&&!text.includes('{{breadcrumb}}'),'未解析的模板字段 '+name);
  if(name.startsWith('downloads/'))check(!/\bsrc="(?!data:)/.test(text),'离线资源缺失 '+name);
}
for(const [name,text] of pages)save(name,text);
save('assets/cover.svg',cover());
const label=s=>s.replace(/[\\|[\]]/g,ch=>'\\'+ch).replace(/[\r\n]+/g,' ');
const list=categories.map(c=>{
  const reports=[...c.series,...c.entries].map(e=>`[${label(e.title)}](${url}${e.path}/)`).join(' · ');
  return `| [${label(c.group.name)}](${url}${c.group.id}/) | [${label(c.name)}](${url}${c.path}/) | ${reports||'待收录'} |`;
}).join('\n');
const block=/<!-- catalog:start -->[\s\S]*?<!-- catalog:end -->/;
const readme=read('README.md');
check(block.test(readme),'README.md 缺少目录占位符');
save('README.md',readme.replace(block,()=>`<!-- catalog:start -->
| 方向 | 分类 | 专题 |
| --- | --- | --- |
${list}
<!-- catalog:end -->`));
console.log(`已构建 ${groups.length} 个方向、${categories.length} 个分类、${entries.length} 篇专题，共 ${pages.size} 个页面（含离线版）。`);

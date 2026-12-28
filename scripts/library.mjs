import {groups,entries,category,esc,read,repo,url} from './catalog.mjs';

const glyphs={
  chip:'M5 5h14v14H5Zm4 4h6v6H9ZM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3',
  gpu:'M3 5h18v12H3ZM1 3h2v16m3 0v2h8v-2M10 11a3 3 0 1 1-6 0 3 3 0 1 1 6 0Zm9 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  layers:'M2 7 12 2l10 5-10 5ZM2 12l10 5 10-5M2 17l10 5 10-5',
  code:'M7 6 1 12l6 6m10-12 6 6-6 6M14 3l-4 18',
  search:'M17 10a7 7 0 1 0-14 0 7 7 0 1 0 14 0Zm-2 5 6 6',
  external:'M6 18 18 6M7 6h11v11', arrow:'M4 12h16m-6-6 6 6-6 6',up:'M12 20V4M5 11l7-7 7 7',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5', close:'M6 6l12 12M6 18 18 6'
};
export const icon=name=>`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${glyphs[name]||glyphs.layers}"/></svg>`;
const key=(...words)=>esc(words.filter(Boolean).join(' '));
const tile=(base,c)=>`<a class="tile" data-search="${key(c.group.name,c.name,c.subtitle)}" href="${base+c.path}/">
  <span class="symbol" data-icon="${esc(c.icon)}">${icon(c.icon)}</span>
  <span class="tileinfo"><b>${esc(c.name)}</b><small>${esc(c.subtitle)}</small></span>
  <span class="count${c.entries.length?' has':''}">${c.entries.length?c.entries.length+' 篇':'待收录'}</span>
</a>`;
function card(base,e){
  const href=base+e.path+'/';
  const preview=e.body.match(/<dl data-preview\b[^>]*>[\s\S]*?<\/dl>/)?.[0]||'';
  return `<article class="feature" data-category="${esc(e.category.id)}" data-search="${key(e.category.name,e.category.group.name,e.title,e.vendor,e.series?.title,e.subtitle,e.summary,...(e.tags||[]))}">
    <div class="copy">
      <div class="eyebrow"><span>${esc(e.category.name)}</span> ${e.series?`<a href="${base+e.series.path}/">${esc(e.series.title)} 总览 ↗</a>`:esc(e.vendor||e.category.group.name)} <i></i> <time>${esc(e.date)}</time></div>
      <h3><a href="${href}">${esc(e.title)}</a>${e.subtitle?`<small>${esc(e.subtitle)}</small>`:''}</h3>
      <p>${esc(e.summary)}</p>
      <div class="actions"><a class="primary" href="${href}">${e.layout==='explorer'?'打开资料库':'阅读专题'} ${icon('arrow')}</a>
        ${(e.shortcuts||[]).slice(0,3).map(([title,hash])=>`<a href="${href}#${esc(hash)}">${esc(title)}</a>`).join('')}
      </div>
    </div>
    ${e.cover?`<a class="art" href="${href}" aria-label="阅读${esc(e.title)}专题"><img src="${base+esc(e.cover)}" alt=""></a>`:preview}
  </article>`;
}
export function library(group=null,cat=null){
  const base=cat?'../../':group?'../':'./';
  const current=cat||group;
  const home=!current;
  const title=cat?cat.name:group?group.name:'AI 硬件与软件栈';
  const description=current?.summary||'按处理器架构与开发平台，查找技术图解、数据通路和性能算例。';
  const list=cat?cat.entries:entries.filter(e=>!e.models&&(!group||e.category.group===group));
  function cards(){
    const render=items=>items.map(e=>card(base,e)).join('\n');
    if(!cat?.series.length)return render(list);
    const overview=cat.series.map(s=>`<a href="${base+s.path}/">${esc(s.title)} 总览 ${icon('arrow')}</a>`).join('');
    const section=(name,items)=>items.length?`<div class="modelGroup"><h3>${esc(name)}</h3><span>${items.length} 款</span></div>${render(items)}`:'';
    const families=cat.series.map(s=>section(s.title,list.filter(e=>e.series?.path===s.path).sort((a,b)=>a.series.order-b.series.order)));
    const rest=list.filter(e=>!e.series);
    return `<nav class="overviewLinks" aria-label="系列总览">${overview}</nav>`+families.join('')+section(rest.every(e=>e.profile?.type==='GPU')?'GPU 整机':'其他机型',rest);
  }
  const scope=group?[group]:groups;
  const legacy=home&&entries.find(e=>e.legacyRoot);
  const redirect=legacy?`<script>
    (() => {
      const oldIds=${JSON.stringify(legacy.anchors).replaceAll('<','\\u003c')};
      function redirect(){
        if(oldIds.includes(location.hash.slice(1)))location.replace('./${legacy.path}/'+location.search+location.hash);
      }
      redirect();
      window.addEventListener('hashchange',redirect);
    })();
  </script>`:'';
  const banner=home?'AI 硬件与<span>软件栈</span>':esc(title)+(cat?' <small>'+esc(cat.subtitle)+'</small>':'');
  const crumb=home?'':`<div class="crumb"><a href="${base}">资料总览</a> / ${cat?`<a href="../">${esc(group.name)}</a> / `:''}${esc(title)}</div>`;
  const search=!cat&&`<div class="search" role="search">
    ${icon('search')}<input id="q" aria-label="搜索分类和专题" type="search" placeholder="搜索型号、平台或关键字" autocomplete="off" maxlength="100">
    <kbd>/</kbd><button id="reset" aria-label="清空搜索" hidden>${icon('close')}</button>
  </div>`;
  const grid=cat?`<nav class="peers" aria-label="同类目录">${group.categories.map(c=>`<a href="../${c.id}/" ${c===cat?'aria-current="page"':''}>${esc(c.name)}</a>`).join('')}</nav>`:
  `<div class="groups">${scope.map(g=>`<section class="group"><h2>${esc(g.name)}<span>${g.categories.length} 个分类</span></h2><div class="tiles">${g.categories.map(c=>tile(base,c)).join('')}</div></section>`).join('')}</div>`;
  const further=cat?`<div class="further">
    ${cat.links?.length?`<section><h2>官方资料</h2>${cat.links.map(([name,href])=>`<a href="${esc(href)}">${esc(name)} ${icon('external')}</a>`).join('')}</section>`:''}
    ${cat.related?.length?`<section><h2>关联分类</h2>${cat.related.map(ref=>tile(base,category(ref))).join('')}</section>`:''}
  </div>`:'';
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${esc(title)} · HardwareHub</title>
  <meta name="description" content="${esc(description)}">
  <link rel="icon" href="${base}assets/mark.svg">
  <link rel="canonical" href="${url+(cat?cat.path+'/':group?group.id+'/':'')}">
  ${redirect}
  <link rel="stylesheet" href="${base}assets/library.css">
  ${cat?'':`<script defer src="${base}assets/library.js"></script>`}
</head>
<body id="top">
<header><div class="frame bar">
  <a class="brand" href="${base}"><img src="${base}assets/mark.svg" alt="" width="34" height="34">HardwareHub</a>
  <nav aria-label="主导航"><a href="${base}" ${home?'aria-current="page"':''}>总览</a>
  ${groups.map(g=>`<a href="${base+g.id}/" ${group===g?'aria-current="page"':''}>${esc(g.name)}</a>`).join('')}</nav>
  <a class="github" href="${repo}">GitHub ${icon('external')}</a>
</div></header>
<div class="hero${cat?' compact':''}"><div class="frame">
  <div class="intro">${crumb}<h1>${banner}</h1><p>${esc(description)}</p>${search||''}</div>
  <img class="circuit" src="${base}assets/circuit.svg" width="650" height="320" alt="">
</div></div>
<main class="frame">
  ${grid}
  <div role="status" id="result" hidden></div>
  <section id="reports" ${list.length>3?'class="multi"':''}>
    <h2>${cat?.series.length?'机型目录':cat?'分类专题':'专题图解'}<span>${list.length} ${cat?.series.length?'款':'篇'}</span></h2>
    ${!cat&&list.length>3?'<div class="scopeBar" aria-label="按分类筛选"><button type="button" data-scope="" aria-pressed="true">全部</button>'+[...new Set(list.map(e=>e.category))].map(c=>'<button type="button" data-scope="'+esc(c.id)+'" aria-pressed="false">'+esc(c.name)+'</button>').join('')+'</div>':''}
    ${list.length?cards():`<div class="empty"><b>${esc(title)} 专题待收录</b><p>${cat?.links?.length?'可先查阅下方官方资料，或浏览关联分类。':'可以先浏览其他分类的专题。'}</p><a href="${base}">查看全部专题 ${icon('arrow')}</a></div>`}
  </section>
  ${further}
</main>
<footer><div class="frame"><span>HardwareHub</span><a href="${repo}/blob/main/CONTRIBUTING.md">新增专题指南 ${icon('external')}</a></div></footer>
</body></html>`.replace(/^[ \t]+$/gm,'');
}
export function cover(){
  const art=read('assets/circuit.svg').replace('<svg ','<svg x="528" y="0" ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 320" width="1200" height="320" font-family="Segoe UI,Microsoft YaHei,PingFang SC,sans-serif">
<title>HardwareHub · AI 硬件与软件栈</title>
<rect width="1200" height="320" fill="#0b303b" rx="16"/>
${art}
<text x="65" y="93" font-size="32" fill="#98e9cf" font-weight="600">HardwareHub</text>
<text x="62" y="182" font-size="57" font-weight="700" fill="#fff">AI 硬件与软件栈</text>
<text x="66" y="243" font-size="25" fill="#bde1e6">架构图解　 / 　数据通路　 / 　性能算例</text>
</svg>`;
}

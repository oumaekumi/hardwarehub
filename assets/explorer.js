// Shared navigation, reference table, diagram controls and reading tools.
(() => {
'use strict';
const el = id => document.getElementById(id);
const all = (selector, root=document) => [...root.querySelectorAll(selector)];
const put = (id, text) => el(id).textContent = text;

function choice(selector, action) {
  const buttons=all(selector);
  function select(button) {
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
    action(button);
  }
  buttons.forEach(b=>b.addEventListener('click',()=>select(b)));
  select(buttons.find(b=>b.getAttribute('aria-pressed')==='true')||buttons[0]);
}

function routes(){
  const panels=all('.flowpath');
  let panel,steps,position=0,timer;
  function stop(){
    clearInterval(timer);
    timer=null;
    if(panel)panel.querySelector('[data-act=play]').textContent=position===steps.length-1?'重播':'播放';
  }
  function show(i){
    position=i;
    steps.forEach((step,k)=>{
      step.setAttribute('aria-pressed',String(k===i));
      step.classList.toggle('passed',k<i);
    });
    const current=steps[i];
    panel.querySelector('.stageNote b').textContent=current.querySelector('b').textContent;
    panel.querySelector('.stageNote p').textContent=current.dataset.explain;
    panel.querySelector('.controls span').textContent=(position+1)+' / '+steps.length;
    panel.querySelector('[data-act=prev]').disabled=i===0;
    panel.querySelector('[data-act=next]').disabled=i===steps.length-1;
    if(i===steps.length-1||!timer)stop();
  }
  function advance(){
    if(position+1<steps.length)show(position+1);
    else stop();
  }
  function toggle(){
    if(timer){stop();return}
    if(position===steps.length-1)show(0);
    panel.querySelector('[data-act=play]').textContent='暂停';
    timer=setInterval(advance,2800);
  }
  panels.forEach(p=>{
    p.querySelector('.stageNote').setAttribute('aria-live','polite');
    p.querySelector('[data-act=play]').onclick=toggle;
    p.querySelector('[data-act=next]').onclick=()=>{stop();advance()};
    p.querySelector('[data-act=prev]').onclick=()=>{stop();show(Math.max(0,position-1))};
    all('[data-step]',p).forEach(btn=>btn.onclick=()=>{stop();show(+btn.dataset.step)});
  });
  choice('[data-path]',btn=>{
    stop();
    panel=el(btn.getAttribute('aria-controls'));
    panels.forEach(p=>p.hidden=p!==panel);
    steps=all('[data-step]',panel);
    show(0);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)stop();
  }).observe(document.querySelector('.flowdeck'));
}

function readingTools(){
  const dictionary=el('dictionary'),field=el('findTerm');
  const entries=all('dl div',dictionary);
  el('terms').onclick=()=>{
    dictionary.showModal();
    field.focus();
    field.select();
  };
  el('closeTerms').onclick=()=>dictionary.close();
  dictionary.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing){
      e.preventDefault();
      dictionary.close();
    }
  });
  field.oninput=()=>{
    const term=field.value.toLowerCase().trim();
    entries.forEach(row=>row.hidden=!row.textContent.toLowerCase().includes(term));
    el('noTerm').hidden=entries.some(row=>!row.hidden);
  };
  el('bigger').onclick=()=>{
    const active=document.documentElement.classList.toggle('bigger');
    el('bigger').setAttribute('aria-pressed',String(active));
  };
  const checks=all('#check li').map(li=>{
    const label=document.createElement('label'),box=document.createElement('input');
    box.type='checkbox';
    const name=li.querySelector('strong');
    name.before(label);
    label.append(box,name);
    box.onchange=progress;
    return box;
  });
  function progress(){
    const n=checks.filter(b=>b.checked).length;
    put('progressText','已核对 '+n+' / '+checks.length);
    el('completed').value=n;
    el('resetSteps').disabled=n===0;
  }
  el('resetSteps').onclick=()=>{checks.forEach(b=>b.checked=false);progress()};
  progress();
  // Keep sources visible on paper even when they are collapsed onscreen.
  let closed=[];
  window.addEventListener('beforeprint',()=>{
    closed=all('.workspace details:not([open])');
    closed.forEach(d=>d.open=true);
  });
  window.addEventListener('afterprint',()=>closed.forEach(d=>d.open=false));
}

const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[\s·,_.\-、，/]/g,'');
function matches(text,query){
  const keys=text.normalize('NFKC');
  return query.normalize('NFKC').trim().split(/\s+/).every(part=>{
    if(/^ub$/i.test(part))return /(?:^|[^a-z])ub(?![a-z])/i.test(keys);
    if(/^(?:GB|Gb|TB)\/s$/.test(part))return keys.includes(part);
    return normalize(keys).includes(normalize(part));
  });
}
function parameterPanel(records, options){
  const field=el('filter'),panel=el('params');
  let group='',pinned='',preview=false,filtered=[];
  const filterButtons=all('[data-filter]');
  function update(sync){
    const query=field.value.trim();
    filtered=records.filter(r=>(!pinned||r.key===pinned)&&(!group||r.group===group)&&matches(r.keys,query));
    const brief=preview&&!group&&!query&&!pinned;
    const visible=new Set(brief?filtered.slice(0,6):filtered);
    records.forEach(r=>r.row.hidden=!visible.has(r));
    filterButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===group)));
    el('none').hidden=filtered.length!==0;
    el('csv').disabled=filtered.length===0;
    el('showMore').hidden=!brief;
    el('unpin').hidden=!pinned;
    put('shown',brief?records.length+' 项':filtered.length+' / '+records.length+' 项');
    if(sync&&!preview){
      const opts=new URLSearchParams();
      if(group)opts.set('group',group);
      if(query)opts.set('q',query);
      if(pinned)opts.set('item',pinned);
      try{history.replaceState(null,'','#params'+(opts.size?'?'+opts:''))}catch{/* file: may block History writes */}
    }
  }
  function reset(){
    group=pinned=field.value='';
    update(true);
  }
  filterButtons.forEach(b=>b.onclick=()=>{
    group=b.dataset.filter;
    pinned='';
    update(true);
  });
  field.oninput=()=>{pinned='';update(true)};
  el('resetFilter').onclick=el('unpin').onclick=reset;
  el('showMore').onclick=()=>location.hash='params';
  el('csv').onclick=()=>{
    const csv=[options.header, ...filtered.map(options.row)];
    const content=csv.map(row=>row.map(str=>'"'+str.replaceAll('"','""')+'"').join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob(['\ufeff',content],{type:'text/csv;charset=utf-8'}));
    a.download=options.filename+'-'+(group||'parameters')+'.csv';
    a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),20000);
  };
  return (overview,opts)=>{
    preview=overview;
    panel.classList.toggle('preview',preview);
    const id=opts.get('item');
    pinned=records.some(r=>r.key===id)?id:'';
    group=filterButtons.find(b=>b.dataset.filter===opts.get('group'))?.dataset.filter||'';
    field.value=(opts.get('q')||'').slice(0,90);
    update(false);
  };
}

function searchBox(records,navigate){
  const field=el('lookup'),list=el('matches'),popup=el('results');
  const sheets=all('#sections a').map(a=>({
    label:a.textContent.trim(),keys:a.dataset.keys+' '+a.textContent,dest:a.hash.slice(1),kind:'视图'
  }));
  const dictionary=all('#dictionary dl div').map(row=>{
    const label=row.querySelector('dt').textContent;
    return {label,keys:row.textContent,desc:row.querySelector('dd').textContent,kind:'术语',term:label};
  });
  const readouts=records.map(r=>({label:r.title,keys:r.keys,desc:r.summary,kind:r.group,dest:'params?item='+r.key}));
  const paths=all('[data-path]').map(b=>({label:b.textContent,keys:b.textContent+' '+el(b.getAttribute('aria-controls')).textContent,kind:'通路',dest:b.getAttribute('aria-controls')}));
  let selected=-1,items=[];
  function hide(){
    popup.hidden=true;
    field.setAttribute('aria-expanded','false');
    field.removeAttribute('aria-activedescendant');
    selected=-1;
  }
  function select(i){
    if(!items.length)return;
    selected=(i+items.length)%items.length;
    [...list.children].forEach((b,k)=>b.setAttribute('aria-selected',String(k===selected)));
    const current=list.children[selected];
    field.setAttribute('aria-activedescendant',current.id);
    current.scrollIntoView({block:'nearest'});
  }
  function jump(i){
    const item=items[i];
    if(!item)return;
    hide();
    field.value='';
    field.blur();
    if(item.term){
      el('terms').click();
      el('findTerm').value=item.term;
      el('findTerm').dispatchEvent(new Event('input'));
    }else navigate(item.dest);
  }
  function search(){
    const q=field.value.trim();
    const find=rows=>rows.filter(r=>matches(r.keys,q)).sort((a,b)=>Number(normalize(b.label).includes(normalize(q)))-Number(normalize(a.label).includes(normalize(q))));
    const values=find(readouts);
    if(q){
      items=[...values.slice(0,5)];
      if(values.length>1)items.push({label:'全部 '+values.length+' 项匹配参数',kind:'筛选',dest:'params?q='+encodeURIComponent(q)});
      const direct=find(paths).slice(0,2);
      const views=find(sheets).slice(0,3);
      if(direct.length===1&&!views.some(v=>normalize(v.label)===normalize(q)))items.push(...direct,...views);
      else items.push(...views,...direct);
      items.push(...find(dictionary).slice(0,2));
    }else items=[readouts[2],readouts[5],sheets.find(s=>s.dest==='flow'),sheets.find(s=>s.dest==='model')];
    list.replaceChildren();
    selected=-1;
    field.removeAttribute('aria-activedescendant');
    put('matchTitle',!q?'常用查询':items.length?'搜索结果':'没有匹配项，可尝试 HBM、算力或 Roofline');
    items.forEach((item,index)=>{
      const b=document.createElement('button');
      b.type='button';
      b.setAttribute('role','option');
      b.setAttribute('aria-selected','false');
      b.id='match-'+index;
      for(const [tag,value] of [['small',item.kind],['b',item.label],['span',item.desc||'→']]){
        const part=document.createElement(tag);
        part.textContent=value;
        if(value==='→')part.className='arrowOnly';
        b.append(part);
      }
      b.tabIndex=-1;
      b.onclick=()=>jump(index);
      b.onmousedown=e=>e.preventDefault();
      list.append(b);
    });
    popup.hidden=false;
    list.scrollTop=0;
    field.setAttribute('aria-expanded','true');
  }
  field.oninput=field.onfocus=field.onclick=search;
  field.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      if(popup.hidden)search();
      e.preventDefault();
      select(e.key==='ArrowDown'?selected+1:selected<0?items.length-1:selected-1);
    }else if(e.key==='Enter'&&!popup.hidden){e.preventDefault();jump(Math.max(0,selected))}
    else if(e.key==='Escape'){e.preventDefault();hide();field.blur()}
    else if(e.key==='Tab')hide();
  };
  document.addEventListener('pointerdown',e=>{if(!el('finder').contains(e.target))hide()});
  document.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.matches('input,textarea')&&!document.querySelector('dialog[open]')){
      e.preventDefault();field.focus();field.select();
    }
  });
}


function start(records, options){
  routes();
  readingTools();
  const parameters=parameterPanel(records,options);
  const sheets=all('.workspace>.view');
  const nav=el('sections'),toggle=document.querySelector('.menuButton');
  const entries=all('a',nav);
  const mobile=matchMedia('(max-width: 900px)');
  function menu(open=false){
    nav.classList.toggle('opened',open);
    toggle.setAttribute('aria-expanded',String(open));
  }
  toggle.onclick=()=>menu(!nav.classList.contains('opened'));
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.railNav'))menu()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')menu()});
  function render(initial=false){
    const [hash,query]=location.hash?location.hash.slice(1).split('?'):['chip',''];
    const target=el(hash);
    const sheet=target?.closest('.view')||el('chip');
    const key=sheet.id;
    const active=entries.find(a=>a.hash==='#'+key);
    sheets.forEach(s=>s.hidden=s!==sheet&&!(key==='chip'&&s.id==='params'));
    entries.forEach(a=>a===active?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
    menu();
    if(key==='params'||key==='chip')parameters(key==='chip',new URLSearchParams(query));
    options.onView?.(key);
    const name=active.textContent.trim();
    put('activePage',name);
    document.title=options.title+' · '+name+' · HardwareHub';
    if(target?.classList.contains('flowpath'))document.querySelector('[aria-controls="'+hash+'"]').click();
    if(target instanceof HTMLDetailsElement)target.open=true;
    if(!initial)el('work').focus({preventScroll:true});
    if(target&&target!==sheet&&sheet.contains(target)&&!target.matches('.flowpath,dialog')){
      target.closest('details')?.setAttribute('open','');
      target.scrollIntoView({block:'center'});
    }else window.scrollTo(0,0);
    if(mobile.matches&&nav.contains(document.activeElement))toggle.focus({preventScroll:true});
  }
  function navigate(dest){
    if(location.hash==='#'+dest)render();
    else location.hash=dest;
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href^="#"]');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||a.classList.contains('skip'))return;
    const dest=a.hash.slice(1);
    if(!el(dest)&&dest!=='top')return;
    e.preventDefault();
    if(a.dataset.openGroup)navigate('params?group='+encodeURIComponent(a.dataset.openGroup));
    else if(a.dataset.openQuery)navigate('params?q='+encodeURIComponent(a.dataset.openQuery));
    else if(a.dataset.detail)navigate(dest+'?'+a.dataset.detail);
    else navigate(dest);
  });
  window.addEventListener('hashchange',()=>render());
  searchBox(records,navigate);
  render(true);
  document.documentElement.classList.add('enhanced');
}

function architectureViewer(image, coords, width=1800, height=1790){
 const pane=el('archpane'),viewer=el('archview'),big=el('archlarge');
 big.src=image.src;
 big.style.height='auto';
 function zoom(w,center=true){
  const min=pane.clientWidth,max=Math.max(3*width,min),old=big.clientWidth||width;
  const u=(pane.scrollLeft+pane.clientWidth/2)/old,v=(pane.scrollTop+pane.clientHeight/2)/old;
  const next=Math.min(max,Math.max(min,Math.round(w)));
  big.style.width=next+'px';
  if(center){pane.scrollLeft=u*next-pane.clientWidth/2;pane.scrollTop=v*next-pane.clientHeight/2}
  else{pane.scrollLeft=0;pane.scrollTop=0}
  el('archread').textContent=Math.round(100*next/width)+'%';
  el('archout').disabled=next<=min;el('archin').disabled=next>=max;
 }
 function show(){viewer.showModal();zoom(Math.max(pane.clientWidth, Math.min(width,pane.clientWidth*1.6)),false)}
 el('archtrigger').onclick=el('archopen').onclick=show;
 all('[data-view]').forEach(b=>b.onclick=()=>{
  if(!viewer.open)viewer.showModal();
  const [x,y,span]=coords[b.dataset.view];
  zoom(width*pane.clientWidth/Math.min(span,Math.max(520,pane.clientWidth*1.28)),false);
  pane.scrollLeft=big.clientWidth*x/width-pane.clientWidth/2;
  pane.scrollTop=big.clientWidth*y/width-pane.clientHeight/2;
  all('[data-view]',viewer).forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.view===b.dataset.view)));
 });
 viewer.addEventListener('close',()=>all('[data-view]',viewer).forEach(btn=>btn.removeAttribute('aria-pressed')));
 el('archin').onclick=()=>zoom(big.clientWidth*1.35);
 el('archout').onclick=()=>zoom(big.clientWidth/1.35);
 el('archfit').onclick=()=>{zoom(pane.clientWidth,false);all('[data-view]',viewer).forEach(btn=>btn.removeAttribute('aria-pressed'))};
 el('archclose').onclick=()=>viewer.close();
 window.addEventListener('resize',()=>{if(viewer.open)zoom(big.clientWidth)});
 let start;
 pane.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0)return;
  start=[e.clientX+pane.scrollLeft,e.clientY+pane.scrollTop];
  pane.setPointerCapture(e.pointerId);pane.classList.add('dragging');
 });
 pane.addEventListener('pointermove',e=>{if(start){pane.scrollLeft=start[0]-e.clientX;pane.scrollTop=start[1]-e.clientY}});
 pane.addEventListener('lostpointercapture',()=>{start=null;pane.classList.remove('dragging')});
 if (image.src.startsWith('data:')) el('archpng').addEventListener('click',async e=>{
  e.preventDefault();
  const a=document.createElement('a');a.download=el('archpng').download;
  try{
   await big.decode();const canvas=document.createElement('canvas');canvas.width=2*width;canvas.height=2*height;
   canvas.getContext('2d').drawImage(big,0,0,canvas.width,canvas.height);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   a.href=URL.createObjectURL(blob);setTimeout(()=>URL.revokeObjectURL(a.href),45000);
  }catch{a.href=el('archpng').href}
  a.click();
 });
}

const api={architectureViewer, start, matches, choice, el, all, put};
if(typeof module!=='undefined')module.exports=api;
else window.HardwareExplorer=api;
})();

// Ascend 910C. All distances are logical diagram coordinates, not a die floorplan.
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

// Oblique projection. Each group is separate so users can isolate the HBM, dies and link.
function makePackage() {
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const plane=(x,y,z)=>`matrix(.92 .354 -.74 .465 ${360+.92*x-.74*y} ${207+.354*x+.465*y-z})`;
  const rect=(x,y,w,h,fill,stroke='none',r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const layer=(x,y,z,body)=>`<g transform="${plane(x,y,z)}">${body}</g>`;
  const grad=(id,a,b,c)=>`<linearGradient id="${id}" x2=".85" y2="1"><stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const slab=(x,y,w,h,z,depth,color,rim,top,details)=>repeat(depth,d=>layer(x,y,z-depth+d,rect(-w/2,-h/2,w,h,color,d===0?rim:'none',3)))+layer(x,y,z,rect(-w/2,-h/2,w,h,top,rim,3)+details);
  const traces=repeat(17,i=>`<path d="M-${195-i*3} -146v14l52 53v161l-42 42v22" stroke="#70beba" fill="none" stroke-width=".8" opacity=".6"/>`);
  const defs=`<defs>
    ${grad('board','#306273','#0a3444','#12716b')}
    ${grad('silicon','#327991','#132c41','#166570')}
    ${grad('stack','#d7edeb','#699697','#3e707a')}
    ${grad('ramtop','#357580','#193747','#2b525c')}
    ${grad('gold','#fff5ba','#f0b566','#a76f34')}
    <pattern id="contacts" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.1" fill="url(#gold)"/></pattern>
    <pattern id="banks" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 0H6V4H0Z" fill="#387988"/><path d="M1 1H5" stroke="#a7e6cb" stroke-width="1.1"/></pattern>
    <pattern id="gridcells" width="23" height="25" patternUnits="userSpaceOnUse">
    <rect x="1" y="1" width="20" height="22" fill="#10394a" stroke="#80e4ce" stroke-width=".8"/>
    <rect x="3" y="3" width="16" height="12" fill="url(#banks)"/><path d="M3 17h16m-16 3h9m2 0h5" stroke="#5be3cc" stroke-width="1.6"/></pattern>
    <pattern id="memline" width="4" height="10" patternUnits="userSpaceOnUse"><path d="M0 0V10" stroke="#87beb9" stroke-width="1.7"/></pattern>
  </defs>`;
  const pins=layer(0,0,-21,rect(-199,-151,398,302,'url(#contacts)'));
  const pcb=slab(0,0,414,310,-10,8,'#071e2a','#68aba6','url(#board)',rect(-201,-149,402,298,'none','#63c1b0')+traces+`<g transform="rotate(180)">${traces}</g>`+
    rect(-199,-145,398,290,'url(#contacts)')+rect(-182,-135,364,270,'url(#silicon)','#87c9b9'));
  const interposer=slab(0,0,368,276,0,6,'#133142','#c7dfcb','url(#board)',rect(-180,-134,360,268,'url(#banks)','#89c6b4')+rect(-175,-130,350,260,'url(#contacts)'));
  const dies=[-90,90].map((x,i)=>{
    const details=rect(-76,-65,152,130,'#143a4d','#9ceadd')+rect(-69,-62,138,124,'url(#gridcells)')+
      rect(-73,-20,146,40,'#092e3e','#4ed6c5',0)+rect(-70,-16,140,32,'url(#silicon)')+
      `<text fill="#ecfff7" font-family="Consolas,monospace" letter-spacing="3" font-size="24" font-weight="bold" text-anchor="middle" y="8">DIE ${i}</text>`;
    return `<g class="dieArt d${i}" data-pick="die">${slab(x,0,162,141,16,13,'#15505a','#9af8dc','url(#silicon)',details)}</g>`;
  }).join('');
  const hbm=y=>repeat(4,i=>{
    const x=(i-1.5)*88;
    const top=rect(-34,-18,68,36,'url(#ramtop)','#d0f3ec')+rect(-30,-14,60,28,'url(#memline)')+
      rect(-2,-17,4,34,'#a4d9cc')+rect(-33,-1,66,2,'#a4d9cc')+rect(-32,-16,5,4,'#f9bd6a');
    const stack=repeat(5,j=>layer(x,y,3+j*3,rect(-38,-22,76,44,'#132f3b','#88b9b5',2)));
    return `<g class="hbmArt d${i>1?1:0}" data-pick="hbm">${stack}${layer(x,y,18,rect(-38,-22,76,44,'url(#stack)','#ebfff4',2)+top)}</g>`;
  });
  const sio=`<g class="sioArt" data-pick="sio">${layer(0,0,10,rect(-9,-59,18,118,'#65431c','#f4bf69')+repeat(18,i=>rect(-10,-56+6.3*i,20,3,'url(#gold)')))}</g>`;
  const leads=`<g class="leads" fill="none" stroke="#83d9cb" stroke-width="1.35">
    <path d="M155 71H26 M609 83H700 M463 329H699"/><path class="fromDie" d="M155 71 274 125"/><path class="fromHbm" d="M609 83 560 184"/>
    <path class="fromLink" d="M463 329 346 206"/>
    ${[[274,125],[560,184],[346,206]].map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="8" fill="#082733"/><circle cx="${x}" cy="${y}" r="3.8" stroke="none" fill="${i===2?'#ffbe69':'#71ffde'}"/>`).join('')}
  </g>`;
  el('pkgImage').innerHTML=`<svg viewBox="0 0 720 412" role="img" aria-label="双计算裸片、八栈 HBM 与 SIO 的分层示意，非芯片版图">
   ${defs}<g class="under">${pins}${pcb}</g><g class="interposer">${interposer}</g>
   <g class="chips">${hbm(-104)}${dies}${sio}${hbm(104)}</g>${leads}</svg>`;
  const scene=document.querySelector('.package');
  const notes={
    all:'封装示意图 · 点击标注，查看各部件的作用',
    die:'计算裸片　每侧 24 个矩阵核、48 个向量核，对应一个 Device。',
    hbm:'高带宽内存　每侧 4 栈 × 16 GB，本地峰值带宽 1.6 TB/s。',
    sio:'封装内互联　两侧通过 SIO 交换数据，单向峰值 270 GB/s。'
  };
  function focus(name){
    scene.dataset.focus=name;
    all('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(name===b.dataset.part)));
    put('partRead',notes[name]);
  }
  all('[data-part],[data-pick]').forEach(b=>b.addEventListener('click',()=>{
    const key=b.dataset.part||b.dataset.pick;
    focus(scene.dataset.focus===key?'all':key);
  }));
  el('explode').onclick=()=>{
    const open=scene.classList.toggle('exploded');
    el('explode').setAttribute('aria-pressed',String(open));
    el('explode').querySelector('span').textContent=open?'合并查看':'分层查看';
    focus('all');
    if(open)put('partRead','从上到下依次为计算裸片与 HBM、互连层、封装基板。层间距仅作示意。');
  };
  document.querySelector('.hotspots').hidden=false;
  const stats=all('#metrics b');
  choice('[data-unit]',b=>{
    const die=b.dataset.unit==='die';
    scene.classList.toggle('oneDie',die);
    (die?[24,48,64,1.6,196]:[48,96,128,3.2,392]).forEach((v,i)=>stats[i].textContent=v);
    focus('all');
    if(die)put('partRead','高亮 Die 0 与四栈本地 HBM。下方规格已切换为单个裸片。');
  });
}

function architectureViewer(){
 const image=el('a910diagram'),pane=el('archpane'),viewer=el('archview'),big=el('archlarge');
 big.src=image.src;
 big.style.height='auto';
 function zoom(w,center=true){
  const min=pane.clientWidth,max=Math.max(3600,min),old=big.clientWidth||1800;
  const u=(pane.scrollLeft+pane.clientWidth/2)/old,v=(pane.scrollTop+pane.clientHeight/2)/old;
  const next=Math.min(max,Math.max(min,Math.round(w)));
  big.style.width=next+'px';
  if(center){pane.scrollLeft=u*next-pane.clientWidth/2;pane.scrollTop=v*next-pane.clientHeight/2}
  else{pane.scrollLeft=0;pane.scrollTop=0}
  el('archread').textContent=Math.round(next/18)+'%';
  el('archout').disabled=next<=min;el('archin').disabled=next>=max;
 }
 function show(){viewer.showModal();zoom(Math.max(pane.clientWidth, Math.min(1800,pane.clientWidth*1.6)),false)}
 el('archtrigger').onclick=el('archopen').onclick=show;
 const coords={die:[420,500,760],link:[900,640,1080],cube:[908,1255,1440],vector:[1035,1550,1350]};
 all('[data-view]').forEach(b=>b.onclick=()=>{
  if(!viewer.open)viewer.showModal();
  const [x,y,span]=coords[b.dataset.view];
  zoom(1800*pane.clientWidth/Math.min(span,Math.max(520,pane.clientWidth*1.28)),false);
  pane.scrollLeft=big.clientWidth*x/1800-pane.clientWidth/2;
  pane.scrollTop=big.clientWidth*y/1800-pane.clientHeight/2;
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
   await big.decode();const canvas=document.createElement('canvas');canvas.width=3600;canvas.height=3580;
   canvas.getContext('2d').drawImage(big,0,0,3600,3580);
   const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
   a.href=URL.createObjectURL(blob);setTimeout(()=>URL.revokeObjectURL(a.href),45000);
  }catch{a.href=el('archpng').href}
  a.click();
 });
}

function weightUsage(billions,bits){
  const total=billions*bits/8; // Decimal GB, equally split across two ranks.
  return {total,half:total/2};
}
function transferTime(mib,gbPerSec){
  return mib*2**20/(gbPerSec*1000); // μs
}
function capacity(){
  const input=el('weights');
  let bits=16;
  function update(){
    const count=+input.value, {total,half}=weightUsage(count,bits);
    put('params',(count*10).toLocaleString('zh-CN')+' 亿');
    input.setAttribute('aria-valuetext',el('params').textContent+' 个参数');
    [total,half].forEach((size,i)=>{
      const excess=size-64, bar=el('fill'+i);
      bar.style.width=Math.min(100,size/64*100)+'%';
      bar.classList.toggle('over',excess>=0);
      put('cap'+i,(i?'每侧 ':'单侧 ')+size+' / 64 GB');
      put('flag'+i,excess>0?'超出 '+excess+' GB':excess===0?'已占满':'余 '+(-excess)+' GB');
    });
    const message=total<64?'单个 Device 能容纳裸权重。':total===64?'单侧内存恰好占满，没有运行空间。':half<64?'单侧放不下，均分后每侧占 '+half+' GB。':half===64?'均分后两侧都已占满，没有运行空间。':'均分后两侧仍放不下，需要更多设备或更低精度。';
    put('fits','裸权重共 '+total+' GB。'+message);
  }
  input.addEventListener('input',update);
  choice('[data-bits]',b=>{bits=+b.dataset.bits;update()});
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
  function openRoute(){
    const button=all('[data-path]').find(b=>'#'+b.getAttribute('aria-controls')===location.hash);
    if(button){
      button.click();
      document.querySelector('.flowdeck').scrollIntoView();
    }
  }
  window.addEventListener('hashchange',openRoute);
  openRoute();
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  if('IntersectionObserver' in window)new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)stop();
  }).observe(document.querySelector('.flowdeck'));
}

function transfers(){
  choice('[data-size]',b=>{
    all('[data-rate]').forEach(row=>{
      const us=transferTime(+b.dataset.size,+row.dataset.rate);
      row.querySelector('output').textContent=us.toFixed(2)+' μs';
    });
  });
}

// All values refer to one compute die. F is in FLOP, D in bytes and time in μs.
function estimate(m){
  const k=8192,n=8192;
  const f=2*m*k*n,d=2*(m*k+k*n+m*n);
  const tm=d/1.6e6,tf=f/354e6;
  const i=f/d;
  return {tm,tf,i,t:Math.max(tm,tf),rate:Math.min(354,1.6*i),mib:d/2**20};
}

function firstComputeRow(){
  const ridge=354/1.6;
  return Math.ceil(ridge/(1-ridge/4096));
}
function roofline(){
  const ridge=354/1.6;
  const crossing=firstComputeRow();
  const x=i=>52+(Math.log2(i)+0.2)*402/11.4;
  const y=t=>228-t*185/354;
  const line=(a,b,c,d,style='')=>`<path d="M${a} ${b}L${c} ${d}" ${style}/>`;
  const label=(a,b,text,anchor='middle')=>`<text x="${a}" y="${b}" text-anchor="${anchor}">${text}</text>`;
  const curve=Array.from({length:101},(_,k)=>{
    const intensity=2**(-0.2+k*(Math.log2(ridge)+0.2)/100);
    return x(intensity)+','+y(intensity*1.6);
  }).join(' ');
  const graph=[0,100,200,300,354].map(v=>line(52,y(v),454,y(v))+label(42,y(v)+5,v,'end')).join('')+
    [1,4,16,64,256,1024].map(v=>line(x(v),43,x(v),228)+label(x(v),249,v)).join('')+
    `<path d="M52 228 L${curve} H454 V228Z" fill="url(#roofFade)" stroke="none"/>`+
    line(x(ridge),43,x(ridge),228,'stroke="#bd6a27" stroke-dasharray="4 4"')+
    `<polyline points="${curve}" stroke="#008070" stroke-width="3.5" fill="none"/>`+
    line(x(ridge),43,454,43,'stroke="#c36625" stroke-width="3.5"')+
    label(x(ridge),28,'分界 221.25')+label(121,96,'带宽受限')+label(402,96,'算力受限');
  el('plotLines').innerHTML=graph;
  const slider=el('rows');
  function update(m){
    const {tm,tf,i,t,rate,mib}=estimate(m);
    const limit=tm>tf?'HBM 带宽受限':'Cube 算力受限';
    slider.value=m;
    put('mValue',m);
    all('[data-m]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.m===m)));
    const marker=el('probe');
    marker.setAttribute('transform',`translate(${x(i)} 0)`);
    marker.querySelector('line').setAttribute('y1',y(rate));
    all('circle',marker).forEach(dot=>dot.setAttribute('cy',y(rate)));
    put('roofText',`M = ${m}，算术强度 ${i.toFixed(2)} FLOP/B，理论上限 ${rate.toFixed(2)} TFLOPS。${limit}。`);
    put('limit',limit);
    el('limit').classList.toggle('compute',tf>=tm);
    put('speed',rate.toFixed(2)+' TFLOPS');
    put('intensity',i.toFixed(2)+' FLOP/B');
    put('perRow',(t/m).toFixed(3)+' μs');
    put('tm',tm.toFixed(2)+' μs');
    put('tf',tf.toFixed(2)+' μs');
    el('bm').style.width=(tm/t*100)+'%';
    el('bf').style.width=(tf/t*100)+'%';
    put('calcResult',`M = ${m}，理想耗时下限约 ${t.toFixed(2)} μs。${tm>tf?'继续复用权重可提高算术强度。':'计算已占主导，单独提高内存带宽的收益有限。'}`);
    put('detail',`HBM 流量 ${mib.toFixed(2)} MiB。M = ${crossing} 是首个达到算力上限的整数行数。两条柱以较长的时间为满刻度。`);
  }
  slider.oninput=()=>update(+slider.value);
  all('[data-m]').forEach(b=>b.onclick=()=>update(+b.dataset.m));
  el('cross').onclick=()=>update(crossing);
  // The plot itself is a picker. Invert I = M / (1 + M / 4096).
  el('roof').addEventListener('click',e=>{
    const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(el('roof').getScreenCTM().inverse());
    if(point.y<35||point.y>235||point.x<49||point.x>458)return;
    const i=2**((point.x-52)*11.4/402-.2);
    update(Math.min(2048,Math.max(1,Math.round(i/(1-i/4096)))));
  });
  update(1);
}

function readingTools(){
  choice('[data-run]',btn=>{
    const [batch,ms,total]=+btn.dataset.run?[8,14.9,538]:[96,49.4,1943];
    put('batch',batch);
    put('tpot',ms+' ms');
    put('single',(1000/ms).toFixed(1)+' token/s');
    put('total',total.toLocaleString('en-US')+' token/s');
  });
  const dictionary=el('dictionary'),field=el('findTerm');
  const entries=all('dl div',dictionary);
  el('terms').onclick=()=>{
    dictionary.showModal();
    field.focus();
    field.select();
  };
  el('closeTerms').onclick=()=>dictionary.close();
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
    closed=all('article details:not([open])');
    closed.forEach(d=>d.open=true);
  });
  window.addEventListener('afterprint',()=>closed.forEach(d=>d.open=false));
}

// Keep the published equations directly testable in Node without a browser.
if(typeof document==='undefined' && typeof module!=='undefined'){
  module.exports={weightUsage,transferTime,estimate,firstComputeRow};
  return;
}
makePackage();
architectureViewer();
capacity();
routes();
transfers();
roofline();
readingTools();
document.documentElement.classList.add('enhanced');
})();

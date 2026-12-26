// Ascend 910C. All distances are logical diagram coordinates, not a die floorplan.
(() => {
'use strict';
const reader=typeof module!=='undefined'?require('../../../assets/explorer.js'):window.HardwareExplorer;
const {el, all, put, choice, matches}=reader;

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
  const box=document.querySelector('.inspector');
  const data={
    all:{notes:'双裸片封装示意 · 选择部件查看参数',link:'arch',label:'设备映射与架构全图',rows:[['计算裸片','2 个'],['逻辑设备','2 个 Device'],['本地内存','2 × 64 GB']]},
    die:{notes:'高亮计算裸片 · 每个 Die 对应一个 Device',link:'flow',label:'矩阵与向量数据通路',rows:[['矩阵核','24 AIC / Die'],['向量核','48 AIV / Die'],['本地带宽','1.6 TB/s / Die']]},
    hbm:{notes:'高亮 HBM · 各裸片直连 4 栈本地内存',link:'memory',label:'存储层次与容量估算',rows:[['每栈容量','16 GB'],['单侧容量','4 × 16 GB'],['整颗容量','128 GB']]},
    sio:{notes:'高亮 SIO · 同一封装内两侧裸片之间的通路',link:'network',label:'链路带宽与时延',rows:[['连接范围','Die 0 ↔ Die 1'],['单向带宽','270 GB/s'],['收发合计','540 GB/s']]}
  };
  function focus(name){
    const info=data[name],one=scene.classList.contains('oneDie');
    scene.dataset.focus=box.dataset.focus=name;
    all('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(name===b.dataset.part)));
    const single=one&&name==='all';
    const fields=single?[['计算裸片','1 个'],['逻辑设备','1 个 Device'],['本地内存','4 × 16 GB']]:info.rows;
    put('partRead',single?'单个 Die · 高亮左侧裸片与四栈本地内存':info.notes);
    el('attributes').innerHTML=fields.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('');
    el('morePart').firstChild.textContent=info.label+' ';
    el('morePart').setAttribute('href','#'+info.link);
  }
  all('[data-part],[data-pick]').forEach(b=>b.addEventListener('click',()=>{
    const key=b.dataset.part||b.dataset.pick;
    focus(scene.dataset.focus===key&&!box.contains(b)?'all':key);
  }));
  el('explode').onclick=()=>{
    const open=scene.classList.toggle('exploded');
    el('explode').setAttribute('aria-pressed',String(open));
    el('explode').querySelector('span').textContent=open?'合并查看':'分层查看';
    focus('all');
    if(open)put('partRead','计算裸片与 HBM · 互连层 · 封装基板');
  };
  document.querySelector('.hotspots').hidden=false;
  const stats=all('#metrics b'),records=readParameters();
  choice('[data-unit]',b=>{
    const die=b.dataset.unit==='die';
    scene.classList.toggle('oneDie',die);
    box.classList.toggle('oneDie',die);
    ['aic','aiv','hbm','band','ub'].forEach((key,index)=>{
      const spec=records.find(r=>r.key===key);
      stats[index].textContent=(die?spec.single:spec.whole).split(' ')[0];
    });
    focus('all');
  });
}
function memoryLevels(){
  const rows=all('#memory tbody tr');
  choice('[data-mem]',btn=>{
    const cells=rows[+btn.dataset.mem].cells;
    put('memHint',cells[0].textContent+' · '+cells[1].textContent+'　'+cells[2].textContent);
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
    put('weightCount',(count*10).toLocaleString('zh-CN')+' 亿');
    input.setAttribute('aria-valuetext',el('weightCount').textContent+' 个参数');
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

function inference(){
  choice('[data-run]',btn=>{
    const [batch,ms,total]=+btn.dataset.run?[8,14.9,538]:[96,49.4,1943];
    put('batch',batch);
    put('tpot',ms+' ms');
    put('single',(1000/ms).toFixed(1)+' token/s');
    put('total',total.toLocaleString('en-US')+' token/s');
  });
}

// The reference table is the single source for lookup, filters and CSV.
function readParameters(){
  return all('#specTable tbody tr').map(row=>{
    const [name,npu,die,info,source]=row.cells.length===5?row.cells:
      [row.cells[0],row.cells[1],null,row.cells[2],row.cells[3]];
    const fields=[name,npu,die,info,source].map(c=>c?.textContent.trim()||'');
    const [title,whole,single,context]=fields;
    const summary=single?[whole!=='—'?'整颗 '+whole:'',single!=='—'?'单 Die '+single:''].filter(Boolean).join(' · '):whole;
    const {group,alias,key}=row.dataset;
    const keys=['昇腾 910C Ascend',title,group,alias,summary,context,fields[4]].join(' ');
    return {row,key,title,whole,single,context,group,keys,summary,href:source.querySelector('a').href};
  });
}
// Keep the published equations directly testable in Node without a browser.
if(typeof document==='undefined' && typeof module!=='undefined'){
  module.exports={weightUsage,transferTime,estimate,firstComputeRow,matches};
  return;
}
makePackage();
reader.architectureViewer(el('a910diagram'),{die:[420,500,760],link:[900,640,1080],cube:[908,1255,1440],vector:[1035,1550,1350]});
capacity();
transfers();
roofline();
inference();
memoryLevels();
reader.start(readParameters(),{
  title:'昇腾 910C',filename:'Ascend-910C',
  header:['参数类别','参数名称','整颗 NPU','单个 Die','按核或通用值','配置与口径','来源'],
  row:r=>[r.group,r.title,r.single?r.whole:'',r.single,r.single?'':r.whole,r.context,r.href]
});
})();

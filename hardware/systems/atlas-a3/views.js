// Shared by the Atlas A3 reference and the Ascend 910C explorer.
(()=>{
'use strict';
function routeOf(from,to){
  if(from[0]!==to[0])return 3;
  if(from[1]!==to[1])return 2;
  if(from[2]!==to[2])return 1;
  return from[3]===to[3]?-1:0;
}
const presets=[[[0,0,0,0],[0,0,0,1]],[[0,0,0,0],[0,0,3,0]],[[0,0,0,0],[0,7,1,1]],[[0,0,0,0],[1,0,0,0]]];
// Table 1 of CloudMatrix384 v2. A dash in the interface means the paper did not measure that route.
const p2p={1:{read:[167,1.2],write:[137,1.3]},2:{read:[164,1.9],write:[135,2.1]}};
const productRoot='https://e.huawei.com/cn/products/computing/ascend/atlas-';
const profiles={
  '900':{name:'Atlas 900 A3 SuperPoD',path:'900-a3-superpod',count:384,cpu:192,fp:'307.2 / 288.7',form:'16 柜 · 47U'},
  '800t':{name:'Atlas 800T A3',path:'800t-a3',count:8,cpu:4,fp:'6.0',int:'12.0',form:'10U · 风冷训练'},
  '800i':{name:'Atlas 800I A3',path:'800i-a3',count:8,cpu:4,fp:'4.48',int:'8.96',form:'10U · 风冷推理'}
};
const grades={
  '800':['900','按满配折算','307.2 × 1,000 ÷ 384 = 800 TFLOPS','Atlas 900 A3 的较高峰值配置。800T 表示单颗 FP16 折算值，与训练服务器名称 800T A3 分开检索。'],
  '752':['900','整机折算 · 公开机型标注','288.7 × 1,000 ÷ 384 ≈ 751.82 TFLOPS','四舍五入约为 752T。运行环境清单也标注了 800T A3 的 752T 配置。8 × 752 TFLOPS 为 6.016 PFLOPS，与产品页显示到一位小数的 6.0 PFLOPS 相容。'],
  '560':['800i','按推理服务器折算','4.48 × 1,000 ÷ 8 = 560 TFLOPS','Atlas 800I A3 的 8 卡配置。8.96 POPS 的 INT8 整机峰值折合每颗 1,120 TOPS。实际组网能力需单独核对。']
};
const range=n=>Array.from({length:n},(_,i)=>i);
const ranks=range(4);
function inputBlock(op,rank,block){
  return op==='AllGather'?rank+1:rank*10+block+1;
}
function outputBlock(op,rank,block){
  const column=op==='ReduceScatter'?rank:block;
  const inputs=op==='AlltoAll'?[[block,rank]]:op==='AllGather'?[[block,0]]:ranks.map(r=>[r,column]);
  const value=inputs.reduce((sum,[r,c])=>sum+inputBlock(op,r,c),0);
  return {inputs,value};
}
if(typeof document==='undefined'&&typeof module!=='undefined'){
  module.exports={routeOf,presets,p2p,profiles,grades,outputBlock};
  return;
}
const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const text=(id,value)=>$(id).textContent=value;
const mark=(type,id)=>all('[data-'+type+']').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset[type]===String(id))));
function selected(type,fn){
  all('[data-'+type+']').forEach(el=>el.onclick=()=>fn(el.dataset[type]));
}
function updateHash(page,params){
  if(location.hash.split('?')[0]!=='#'+page && !(page==='atlas'&&!location.hash&&$('machineTabs')))return;
  try{history.replaceState(null,'','#'+page+'?'+new URLSearchParams(params))}catch{/* Local readers can disable history writes. */}
}
const diagram=$('hardwarePicture').innerHTML;
const parts={
  cabinets:['计算柜','12 个计算柜共 48 个计算节点。每节点有 8 颗 910C、4 颗鲲鹏 CPU，机柜排列仅作数量示意。'],
  buses:['总线设备柜','4 个总线设备柜承担二级交换。7 个二级子平面分别连接节点内对应的一级交换芯片。'],
  tray:['单个节点','8 颗 910C 对应 16 个 Device，节点内有 7 颗一级交换芯片。此处按 CloudMatrix384 参考实现展示。'],
  npu:['NPU','8 颗物理 NPU，共 16 个逻辑设备。分组图仅表示数量与功能，不代表物理插槽位置。'],
  cpu:['CPU 与内存','4 颗鲲鹏 920，32 个 DDR5 插槽，单条最高 64 GB。主机内存与 NPU 片上内存各自统计。'],
  ports:['网络端口','图中每组 8 个 400GE 端口。橙色 7 组共 56 个总线端口，绿色 1 组为 8 个 RoCE 端口。']
};
function nodeDrawing(){
  const cells=(n,label,cls)=>range(n).map(i=>`<span class="${cls}">${label} ${i}</span>`).join('');
  return `<div class="serverDrawing">
    <div class="serverStrip"><b>NPU</b><div>${cells(8,'N','ncell')}</div></div>
    <div class="serverStrip"><b>CPU</b><div>${cells(4,'鲲鹏','ccell')}</div></div>
    <div class="serverStrip"><b>I/O</b><div>${range(8).map(i=>'<span class="jacks'+(i===7?' roce':'')+'">'+range(8).map(()=>'<i></i>').join('')+'</span>').join('')}</div></div>
    <small>功能分组示意 · 不表示实际布线</small>
   </div>`;
}
function devicePanel(key){
  const rack=['cabinets','buses'].includes(key);
  $('hardwarePicture').innerHTML=rack?diagram:nodeDrawing();
  $('hardwarePicture').dataset.pieceFocus=key;
  if(key==='tray'){
    const strip=$('hardwarePicture').querySelector('.serverStrip:nth-child(3)');
    strip.querySelector('b').textContent='UB';
    strip.querySelector('div').innerHTML=range(7).map(i=>'<span class="ubcell">L1</span>').join('');
  }
  mark('piece',key);
  text('chassisText',parts[key][1]);
}
function machine(key,save=true){
  const m=profiles[key];
  if(!Object.hasOwn(profiles,key))return;
  mark('machine',key);
  const rack=key==='900';
  const facts=rack?[
    ['形态','12 计算柜 + 4 总线设备柜'],['主机内存','最高 1,536 条 DDR5 · 64/96 GB'],['本地存储','最多 480 块 2.5 英寸盘'],['供电','双路三相 380 V AC'],['散热','计算柜液冷 · 总线设备柜风冷'],['单柜高×宽×深','2,250 × 600 × 1,150 mm¹']
  ]:[
    ['形态','10U 机架式 · 风冷'],['主机内存','32 个 DDR5 插槽 · 最高 64 GB/条'],['网络','8 × 400GE RoCE + 56 × 400GE 总线'],['本地存储','最多 2 × SATA + 8 × NVMe'],['扩展','最多 5 个 PCIe 5.0 槽'],['供电','220 V AC 或 336/240 V DC'],['高×宽×深','442 × 447 × 920 mm']
  ];
  facts.splice(1,0,['片上内存',m.count+' × 128 GB · 每颗 3.2 TB/s'],['灵衢互联','每颗双向 784 GB/s']);
  if(!rack)facts.splice(1,0,['INT8 整机峰值',m.int+' POPS']);
  const kpis=[m.count+' 颗',2*m.count+' 个',m.cpu+' 颗',m.fp+' PFLOPS'];
  all('#atlas .a3Kpis strong').forEach((node,i)=>node.textContent=kpis[i]);
  text('systemName',m.name);text('systemScale',m.form);
  all('[data-machine-link]').forEach(a=>a.hidden=a.dataset.machineLink!==key);
  $('specLink').href=productRoot+m.path;
  $('machineGrade').href='#spec?grade='+({'900':'800','800t':'752','800i':'560'})[key];
  $('systemList').innerHTML=facts.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+
    `<div><dt>DDR5 速率</dt><dd>最高 5,200 MT/s</dd></div>`;
  const choices=rack?['cabinets','buses','tray']:['npu','cpu','ports'];
  $('partPicker').innerHTML=choices.map(k=>`<button type="button" data-piece="${k}">${parts[k][0]}</button>`).join('');
  selected('piece',devicePanel);
  devicePanel(choices[0]);
  const scale=rack?['48 个节点','384 颗 NPU','768 个 Device','768 个 rank']:['1 台服务器','8 颗 NPU','16 个 Device','16 个 rank'];
  $('deviceScale').innerHTML=scale.map((v,i)=>`<b>${v}</b>`).join('<i>→</i>');
  text('systemCaption',(rack?'¹ 机柜尺寸不含前后门。节点划分按 CloudMatrix384 论文。':'以上为单机满配，产品页标明同型号多机最多可组成 384 卡超节点。')+'这里按所有 Device 各参与一个 rank 计算，实际作业以 rank table 与可见设备为准。');
  if(save)updateHash('atlas',{machine:key});
}
function grade(value,save=true){
  if(!Object.hasOwn(grades,value))return;
  const [id,label,math,note]=grades[value];
  mark('grade',value);
  text('gradeBasis',label);text('gradeMath',math);text('gradeText',note);
  $('gradeSource').href=productRoot+profiles[id].path;
  text('seeMachine','查看 '+profiles[id].name+' →');
  $('seeMachine').onclick=()=>location.hash='atlas?machine='+id;
  if(save)updateHash('spec',{grade:value});
}

const routes=[
  ['SIO',270,['SIO'],'封装内两颗裸片直连。270 GB/s 是这条链路的单向带宽。'],
  ['灵衢 · L1',196,['L1'],'同节点跨卡经一级交换。每个裸片的 7 条 224 Gb/s 链路合计 196 GB/s。'],
  ['灵衢 · L2',196,['L1','L2','L1'],'同超节点跨机先经过本机一级交换，再经二级子平面抵达目标节点的一级交换。'],
  ['RoCE',25,['RDMA','RoCE','RDMA'],'跨超节点按每个裸片 200 Gb/s 的 RDMA 接口估算。25 GB/s 为单向线速，未扣协议开销。']
];
const endpoints=all('[data-end]');
let operation='read';
function showRoute(save=true){
  const values=endpoints.map(el=>Number(el.value));
  const from=values.slice(0,4), to=values.slice(4);
  const id=routeOf(from,to);
  const [name,rate,hops,detail]=routes[id]||['本地',0,[],'两个端点指向同一逻辑设备。更改任意一项可查看跨设备路径。'];
  mark('route',id);mark('operation',operation);
  const read=operation==='read';
  function device([pod,node,card,die],label){
    return `<span><b>${label} · D${die}</b><small>${pod?'B':'A'} / 节点 ${node} / 卡 ${card}</small></span>`;
  }
  const a=device(from,'发起端'),b=device(to,'对端');
  const path=[a,...hops.map(h=>'<strong>'+h+'</strong>'),b];
  if(read)path.reverse();
  $('wirePath').innerHTML=id<0?a:path.join('<i aria-hidden="true">→</i>');
  text('wireText',(id<0?'':read?'读取数据由对端返回发起端。':'写入数据由发起端传向对端。')+detail);
  const data=p2p[id]?.[operation],verb=read?'读':'写';
  const facts=[['通信方式',name],['单向理论值',rate?rate+' GB/s':'不适用'],['实测'+verb+'带宽',data?data[0]+' GB/s':'—'],['512 B '+verb+'时延',data?data[1]+' μs':'—']];
  $('linkFacts').innerHTML=facts.map(([label,val])=>`<div><span>${label}</span><strong>${val}</strong></div>`).join('');
  if(save)updateHash('fabric',{ends:values.join('-'),op:operation});
}
function setRoute(values,save=true){
  if(values.length!==8||values.some((v,i)=>!Number.isInteger(v)||v<0||v>=Number(endpoints[i].dataset.n)))return;
  endpoints.forEach((el,i)=>el.value=String(values[i]));
  showRoute(save);
}
endpoints.forEach((el,i)=>{
  el.innerHTML=range(+el.dataset.n).map(n=>`<option value="${n}">${i%4===0?'AB'[n]:n}</option>`).join('');
  el.onchange=()=>showRoute();
});
const ops={
  AllReduce:['求和并同步','每个 rank 都收到完整的逐列求和结果。'],
  AllGather:['收集并拼接','每个 rank 贡献一块，按 rank 顺序拼接。所有 rank 均得到完整结果。'],
  ReduceScatter:['求和后分片','各列求和后，第 r 列的结果只发给 rank r。'],
  AlltoAll:['按目标交换','每个 rank 将自己的第 r 块交给 rank r。接收端按发送方顺序排列。']
};
function collective(op,save=true){
  if(!Object.hasOwn(ops,op))return;
  mark('prim',op);
  text('opName',op+' · '+ops[op][0]);text('opNote',ops[op][1]);
  const input=op==='AllGather'?[0]:ranks, output=op==='ReduceScatter'?[0]:ranks;
  const grid=$('collectiveGrid');
  grid.innerHTML='<div class="opHead"><span>Rank</span><span>输入</span><i></i><span>输出</span></div>'+ranks.map(r=>{
    const ins=input.map(c=>`<span data-cell="${r}-${c}">${inputBlock(op,r,c)}</span>`);
    const outs=output.map(c=>{
      const {value}=outputBlock(op,r,c);
      return `<button type="button" data-result="${r}-${c}" aria-label="Rank ${r} 输出块 ${c}，值 ${value}">${value}</button>`;
    });
    return `<div class="opRow"><b>R${r}</b><div>${ins.join('')}</div><i>→</i><div>${outs.join('')}</div></div>`;
  }).join('');
  function trace(id){
    const [r,c]=id.split('-').map(Number);
    const {value,inputs}=outputBlock(op,r,c);
    mark('result',id);
    all('[data-cell]').forEach(el=>el.classList.toggle('isUsed',inputs.some(pair=>pair.join('-')===el.dataset.cell)));
    const expr=inputs.map(([row,col])=>'R'+row+'['+col+'] ('+inputBlock(op,row,col)+')').join(' + ');
    text('opTrace',`R${r} 的输出块 ${c}　←　${expr} = ${value}`);
  }
  selected('result',trace);
  trace('1-'+(output.length===1?0:2));
  if(save)updateHash('collectives',{op});
}
selected('machine',machine);
selected('grade',grade);
selected('route',id=>setRoute(presets[id].flat()));
selected('operation',mode=>{operation=mode;showRoute()});
selected('prim',collective);
machine('900',false);
grade('800',false);
setRoute(presets[1].flat(),false);
collective('AllReduce',false);
function openPage(){
  const [id,query]=location.hash.slice(1).split('?');
  const args=new URLSearchParams(query);
  const tabs=$('machineTabs');
  const page=tabs&&!$(id)?.matches('.a3View')?'atlas':id;
  if(tabs){
    all('.a3View').forEach(view=>view.hidden=view.id!==page);
    all('#machineTabs a').forEach(a=>{
      if(a.hash==='#'+page){
        a.setAttribute('aria-current','page');
        document.title='Atlas A3 · '+a.textContent.trim()+' · HardwareHub';
      }else a.removeAttribute('aria-current');
    });
    if(location.hash && $(id)?.matches('.a3View'))tabs.scrollIntoView({block:'start'});
    else window.scrollTo(0,0);
  }
  if(page==='atlas'&&args.has('machine'))machine(args.get('machine'),false);
  if(page==='spec'&&args.has('grade'))grade(args.get('grade'),false);
  if(page==='fabric'&&args.has('scope')&&/^[0-3]$/.test(args.get('scope'))){
    operation=args.get('op')==='write'?'write':'read';
    setRoute(presets[args.get('scope')].flat(),false);
  }
  if(page==='fabric'&&args.has('ends')){
    operation=args.get('op')==='write'?'write':'read';
    setRoute(args.get('ends').split('-').map(Number),false);
  }
  if(page==='collectives'&&args.has('op'))collective(args.get('op'),false);
}
window.addEventListener('hashchange',openPage);
openPage();
})();

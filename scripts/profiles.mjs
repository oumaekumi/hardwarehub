// Build static profiles from the catalogue so links, comparison data and offline copies stay in sync.
export const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const n=v=>v.toLocaleString('en-US',{maximumFractionDigits:4});
const repeat=(count,f)=>Array.from({length:count},(_,i)=>f(i)).join('');
const field=(label,value)=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`;
const fields=items=>items.map(([key,value])=>field(key,value)).join('');
const go=(m,label=m.title)=>`<a href="{{root}}${m.path}/">${esc(label)} <span aria-hidden="true">↗</span></a>`;
const data=value=>esc(JSON.stringify(value));
const metric=(label,val,unit)=>`<div><dt>${label}</dt><dd><b>${val}</b> ${unit}</dd></div>`;
const pf=value=>value>=1000?n(value/1000)+' EFLOPS':n(value)+' PFLOPS';
const feature=(key,label,css,inside)=>`<button type="button" data-zone="${key}" class="${css}" aria-label="${label}" aria-pressed="false">${inside}</button>`;
export const capacity=p=>p.mem==null?null:p.count*p.mem;
export const bandwidth=p=>p.band==null?null:(p.band*1000)*p.count/1000;

function chipMap(p){
 const stack=()=>repeat(p.stacks/2,i=>'<i>HBM</i>');
 const die=i=>`<span>AI Die ${i}<em>${repeat(18,()=>'<i></i>')}</em><small>Cube + Vector</small></span>`;
 return {
  shape:`<div class="packageGrid">
   ${feature('memory','片上内存','memBank',stack())}
   <div class="dieArea">
    ${feature('io','IO Die 0','chipIO','IO Die 0 <small>· HiLink</small>')}
    ${feature('core','计算裸片','diePair',die(0)+die(1))}
    ${feature('cache','统一 L2','chipL2','L2 Cache　128 MB')}
    ${feature('io','IO Die 1','chipIO','IO Die 1 <small>· HiLink</small>')}
   </div>
   ${feature('memory','片上内存','memBank',stack())}
  </div>`,
  parts:{
    core:['计算裸片','两颗 AI Die 通过 D2D Clink 与其他芯粒互联。每个亮格代表 1 个 Cube 和 2 个 Vector。两侧均分仅作数量示意，实际启用位置以设备为准。'],
    memory:[p.memory,p.stacks+' 个片上内存模块，容量可选 '+p.mem.join(' 或 ')+' GB。两颗 AI Die 共享统一内存地址空间，不能按两个独立设备重复计量。'],
    cache:['全局 L2 Cache','128 MB 统一访问缓存。支持 Cache Hint、按 Way 锁定与驻留策略，优化离散访问和数据复用。'],
    io:['互联与 I/O','两颗 IO Die，整芯片有 18 个 x4 HiLink 端口。灵衢 2.0 支持 URMA 与 UB Memory，物理端口可复用，PCIe 和 UBoE 峰值不能直接相加。']
  }
 };
}
function serverMap(p){
 const rack=p.racks;
 const cpus=()=>repeat(p.sockets||2,i=>'<span>CPU '+i+'</span>');
 const modules=(count,label,cls)=>repeat(count,i=>`<i class="${cls}"><b>${label}${i+1}</b><em></em></i>`);
 const card=feature('core',rack?'计算柜':'加速卡','slots',modules(rack?rack.compute:p.count,rack?'C':'',rack?'rack':'unit'));
 const link=feature('fabric','设备间互联','backplane',rack?modules(rack.switches,'UB ','switch'):`<span>${esc(p.wire)}</span>`);
 return {
  shape:`<div class="serverMap ${rack?'superpod grid'+rack.compute:''}">
   ${rack?'':feature('host','主机处理器与内存','hostSlots',cpus()+'<small>DDR</small>')}
   <div class="tray">${card}<div class="traces">${repeat(rack?rack.compute/2:p.count,()=>'<i></i>')}</div>${link}</div>
   ${rack?'':feature('net','网络扩展','netPorts','<span>'+ (p.network?'集群网络':'网络扩展')+'</span><em>'+repeat(p.network?8:4,()=>'<i></i>')+'</em><b>'+(p.network?p.network+' Gb/s':'按配置')+'</b>')}
  </div>`,
  parts:{
    core:[rack?rack.compute+' 个计算柜':p.count+' × '+p.chip,rack?rack.detail:p.mem?'每颗 '+p.mem+' GB '+p.memory+'，共 '+n(capacity(p))+' GB。模型并行可以分摊权重，实际可用容量还要扣除运行时和缓存开销。':'每个计算节点包含两个 NPU 抽屉、共 8 个 950PR 模组。实际装配容量需查设备清单。'],
    fabric:[p.wire,p.inside],
    ...(!rack?{host:['主机与内存',p.cpu+'。'+p.ram+'。主机内存和加速器本地内存分别计量。'],net:['网络与扩展',p.netText+'。图中为逻辑分组，接口数量与位置以设备清单为准。']}:{})
  }
 };
}
function topology(p,chip){
 const {shape,parts}=chip?chipMap(p):serverMap(p);
 const info=chip?[
  ['芯片封装','2 × AI Die + 2 × IO Die'],['片上内存',p.stacks+' 个模块 · '+p.memory],['容量档位',p.mem.join(' / ')+' GB'],['内存带宽',p.bw.join(' / ')+' TB/s'],['L2 Cache','128 MB · UMA 统一访问'],['编程模型','SIMD + SIMT'],['互联接口','灵衢 2.0 · 18 × x4 HiLink'],['协议能力','PCIe 5.0 x16 · 2 × 400 Gb/s UBoE']
 ]:[
  ['设备规模',p.count+' × '+p.chip+' · '+p.form],...(p.racks?[['机柜组成',p.racks.compute+' 个计算柜 + '+p.racks.switches+' 个'+p.racks.role]]:[]),['处理器',p.cpu],['系统内存',p.ram],['加速器内存',p.mem?p.count+' × '+p.mem+' GB '+p.memory:'随 950PR 版本变化'],[p.chip==='950PR'?'机框结构':'本地存储',p.storage],['集群网络',p.netText],['电源与功耗',p.power]
 ];
 return `<section id="map" class="topology">
   <div class="board" data-parts="${data(parts)}">
    <div class="boardHead"><h2>${chip?'封装与数据通路':p.racks?'机柜组成':'整机结构'}</h2><span>逻辑示意 · 点选部件</span></div>
    ${chip?`<div class="binPicker" role="group" aria-label="选择启用的 Cube 核数"><span>Cube 数量</span>${p.bins.map((b,i)=>`<button type="button" data-bin="${b.cube}" data-peak="${n(b.total[0])}" aria-pressed="${!i}">${b.cube} 核</button>`).join('')}</div>`:''}
    ${shape}
    <div class="partTabs">${Object.entries(parts).map(([key,[label]])=>feature(key,label,'partKey',esc(label))).join('')}</div>
    <p id="partText" aria-live="polite">${esc(parts.core[1])}</p>
   </div>
   <div class="plate inventory"><h2>${chip?'芯片规格':'硬件清单'}</h2><dl>${fields(info)}</dl></div>
  </section>`;
}
function chipSections(p,systems){
 const matches=systems.filter(s=>s.profile.chip===p.chip);
 const series=matches[0]?.series;
 const labels=['MXFP4','HiF8 / MXFP8 / FP8','INT8','BF16 / FP16','TF32'];
 const vlabels=['FP16 / BF16','FP32','INT8','INT16','INT32','INT64'];
 const header=p.bins.map(b=>`<th scope="col">${b.cube} / ${b.cube*2} 核</th>`).join('');
 const tbl=(key,terms)=>terms.map((label,i)=>`<tr><th scope="row">${label} <small>${label.startsWith('INT')?'TOPS':'TFLOPS'}</small></th>${p.bins.map(b=>`<td>${n(b[key][i])}</td>`).join('')}</tr>`).join('');
 return `<section class="plate" id="compute">
  <div class="headRow"><h2>算力档位</h2><span>单颗芯片理论峰值 · 列头为 Cube / Vector 数量</span></div>
  <div class="pills" role="group" aria-label="选择计算单元">${[['total','Cube + Vector'],['matrix','仅 Cube'],['vector','仅 Vector']].map(([k,label],i)=>`<button type="button" data-engine="${k}" aria-pressed="${!i}">${label}</button>`).join('')}</div>
  <div class="matrixWrap" tabindex="0" role="region" aria-label="各精度峰值表"><table id="peaks"><thead><tr><th>精度</th>${header}</tr></thead>
   <tbody data-kind="total">${tbl('total',labels)}</tbody>
   <tbody data-kind="matrix" hidden>${tbl('matrix',labels)}</tbody>
   <tbody data-kind="vector" hidden>${tbl('vector',vlabels)}</tbody>
  </table></div>
  <p class="fine">高亮列对应结构图选择的核数。白皮书表 3-1 分别列出总峰值和分项，取整可能导致少量差异。仅使用矩阵单元时查看 Cube 列表。内存与核心档位分别列示，具体组合取决于产品。</p>
 </section>
 <section class="plate" id="flow">
   <div class="headRow"><h2>数据流动</h2><span>以矩阵乘与向量后处理为例</span></div>
   <div class="route">${['HBM','L2 / L1','L0A · L0B','Cube → L0C','FixPipe → UB','Vector'].map(esc).map(v=>'<span>'+v+'</span>').join('<i>→</i>')}</div>
   <p>分块权重和输入进入矩阵缓冲区，Cube 执行乘加并把结果累积到 L0C。可通过 FixPipe 直接传给向量侧的 Unified Buffer，再执行激活等操作。此处 UB 指核内缓冲区，跨设备的 UB 则指灵衢总线。</p>
   <p class="fine">${esc(p.focus)}</p>
 </section>
 <section class="plate" id="systems"><div class="headRow"><h2>对应整机</h2><span>${p.chip} · 已收录配置</span></div>
  <div class="relatedMachines">${matches.map(m=>`<div>${go(m)}<span>${m.profile.count} × ${p.chip} · ${m.profile.form}</span><b>${m.profile.peaks.MXFP4?pf(m.profile.peaks.MXFP4):'—'} MXFP4</b></div>`).join('')}</div>
  <p class="fine">${esc(p.example)} ${series?go(series,series.title+' 总览'):''}</p></section>`;
}

function systemSections(m,systems){
 const p=m.profile;
 const rows=systems.map(s=>{
  const v=s.profile;
  return [s.title,v.chip,v.count,v.mem,capacity(v),bandwidth(v),v.link,v.network,v.peaks];
 });
 const addr=p.type==='GPU'?'GPU':'NPU';
 const ib=p.network?n(p.network/8)+' GB/s':'按部署核对';
 const transfer=[['同卡 HBM',p.band&&p.band*1000],[p.racks?'柜间互联':'机内互联',p.link&&p.link/2],['对外网络',p.network&&p.network/8]].filter(a=>a[1]);
 return `<section id="compute" class="plate">
  <div class="headRow"><h2>${p.racks?'超节点':'单机'}理论峰值</h2><span>${p.type==='GPU'?'Tensor Core · 稠密口径':'按产品资料的精度标注'}</span></div>
  <div class="peakList">${Object.entries(p.peaks).map(([label,val])=>`<div><span>${esc(label)}</span><b>${label.startsWith('INT')?n(val)+' POPS':pf(val)}</b></div>`).join('')}${Object.entries(p.alternatePeaks||{}).map(([label,val])=>`<div><span>${esc(label)} · 另一配置</span><b>${pf(val)}</b></div>`).join('')}</div>
  <p class="fine">${esc(p.sourceNote)}</p></section>
 <section id="links" class="plate">
  <div class="headRow"><h2>卡间通信</h2><span>带宽分别按本地读取、双向互联、单向网络标注</span></div>
  <div class="route">${[addr+' 1',p.wire,addr+' 2'].map(v=>'<span>'+esc(v)+'</span>').join('<i>↔</i>')}</div>
  <p>${esc(p.inside)}</p>
  <dl class="linkMetrics">${fields([['单颗 HBM',p.band?n(p.band)+' TB/s':'按芯片版本核对'],['每颗双向',p.link?n(p.link)+' GB/s':'未列实装值'],['每路网络单向',ib]])}</dl>
  ${transfer.length?`<div class="estimate" data-rates="${data(transfer)}">
    <div class="headRow"><h3>单段传输下限</h3><div class="pills" role="group" aria-label="数据块大小">${[1,16,128,1024].map(v=>`<button type="button" data-size="${v}" aria-pressed="${v===128}">${v} MiB</button>`).join('')}</div></div>
    <div id="times" aria-live="polite"></div>
    <p class="fine">相同数据量 ÷ 单向速率。互联暂按收发对称取双向值的一半，网络按一条端口线速折算。各段独立估计，不含启动、协议及争用开销，不能视作点对点实测。</p>
  </div>`:`<p class="fine">此机型未取得各段单向速率，不按芯片接口峰值推算实机传输时间。</p>`}
  ${m.series&&p.chip==='910C'?`<div class="references"><a href="{{root}}${m.series.path}/#spec">算力档位 ↗</a><a href="{{root}}${m.series.path}/#fabric">通信路径模拟 ↗</a><a href="{{root}}${m.series.path}/#collectives">集合通信 ↗</a></div>`:''}
 </section>
 <section class="plate" id="compare" data-machines="${data(rows)}">
  <div class="headRow"><h2>机型对比</h2><label>对照机型 <select id="other">${systems.map((v,i)=>v===m?'':`<option value="${i}">${esc(v.title)} · ${v.profile.chip}</option>`).join('')}</select></label></div>
  <dl id="comparison" aria-live="polite"></dl>
  <p class="fine">容量按物理芯片加总，本地带宽按所有芯片同时访问各自内存计算。带宽合计无法代表单次跨卡传输能力。只对照双方都列出的精度，多个配置取较高峰值。不同架构对峰值的统计方法见各自的规格说明。横线表示缺少可比数据。</p>
 </section>`;
}
export function renderProfile(m,entries){
 const p=m.profile,chip=p.kind==='chip';
 const systems=entries.filter(e=>e.profile?.kind==='system').sort((a,b)=>a.profile.type.localeCompare(b.profile.type)||a.profile.count-b.profile.count||a.profile.chip.localeCompare(b.profile.chip,'en',{numeric:true})||a.title.localeCompare(b.title,'en',{numeric:true}));
 const siblings=chip?entries.filter(e=>e.profile?.kind==='chip'):systems.filter(v=>v.profile.type===p.type&&v.series?.path===m.series?.path);
 const order=['H20','H200','B200','B300','950PR','950DT'];
 siblings.sort((a,b)=>m.series?a.series.order-b.series.order:order.indexOf(a.profile.chip)-order.indexOf(b.profile.chip));
 const counterpart=chip?systems.find(v=>v.profile.chip===p.chip&&v.path===p.primarySystem):entries.find(v=>v.path.endsWith((p.type==='GPU'?'gpu/nvidia-':'npu/ascend-')+p.chip.toLowerCase()));
 if(!counterpart)throw Error('Missing related profile for '+m.title);
 const tabs=chip?[['map','架构图'],['compute','算力档位'],['flow','数据流'],['systems','对应整机']]:[['map','整机配置'],['compute','理论算力'],['links','卡间通信'],['compare','机型对比']];
 const kpis=chip?[
   ['Cube / Vector',p.bins[0].cube+' / '+p.bins[0].cube*2,'核'],['片上内存上限',p.mem[0],'GB'],['内存峰值带宽',p.bw[0],'TB/s'],['MXFP4 总峰值',n(p.bins[0].total[0]),'TFLOPS']
 ]:[
   ['物理 '+p.type,n(p.count),'颗'],['每颗内存',p.mem||'待核实',p.mem?'GB':''],['本地内存合计',p.mem?n(capacity(p)):'待核实',p.mem?'GB':''],[p.band?'本地带宽合计':'MXFP4 峰值',p.band?n(bandwidth(p)):n(p.peaks.MXFP4),p.band?'TB/s':'PFLOPS']
 ];
 if(!chip&&!p.mem){
   kpis[1]=['处理器','2','颗'];
   kpis[2]=['FP8 峰值',n(p.peaks.FP8),'PFLOPS'];
 }
 return `<header class="specBar"><div class="specFrame">{{brand}}<div class="specCrumb">{{breadcrumb}}</div>
 <div class="specTools">${go(counterpart,chip?'查看 '+counterpart.title:'查看 '+p.chip+(p.type==='GPU'?' 单卡' :' 芯片'))}{{download}}</div></div></header>
<main><div class="specFrame" id="work" tabindex="-1" data-title="${esc(m.title)}">
 <div class="profileTitle"><div><h1>${esc(m.title)}</h1><span>${esc(m.subtitle)}</span></div>
 <nav class="peers" aria-label="切换型号">${m.series?go(m.series,m.series.title+' 总览'):''}${siblings.map(e=>`<a ${m===e?'aria-current="page" ':''}href="{{root}}${e.path}/">${esc(chip||p.type==='GPU'?e.profile.chip:e.title.replace('Atlas ',''))}</a>`).join('')}</nav></div>
 <nav class="profileNav" aria-label="页面目录">${[...tabs,['refs','来源']].map(([key,label])=>`<a href="#${key}">${label}</a>`).join('')}</nav>
 <dl data-preview class="profileMetrics">${kpis.map(a=>metric(...a)).join('')}</dl>
 ${topology(p,chip)}
 ${chip?chipSections(p,systems):systemSections(m,systems)}
 <section class="plate" id="refs"><h2>资料来源</h2><div class="references">${p.refs.map(([name,url])=>`<a href="${esc(url)}" target="_blank" rel="noopener">${esc(name)} ↗</a>`).join('')}</div></section>
 <div class="profileEnd">${go(counterpart)}<a href="#top">回到顶部 ↑</a></div>
</div></main>`.replace(/^[ \t]+$/gm,'');
}

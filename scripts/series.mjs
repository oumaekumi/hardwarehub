import {esc,capacity,bandwidth} from './profiles.mjs';

const n=value=>value.toLocaleString('en-US',{maximumFractionDigits:4});
const link=(m,label,anchor='')=>`<a href="{{root}}${m.path}/${anchor}">${esc(label)}</a>`;

export function renderSeries(group,all,explorer){
  const members=all.filter(e=>e.series?.path===group.path).sort((a,b)=>a.series.order-b.series.order);
  const chips=[...new Set(members.map(e=>e.profile.chip))].map(chip=>{
    const target=all.find(e=>e.path==='hardware/npu/ascend-'+chip.toLowerCase());
    if(!target)throw Error('系列缺少芯片入口 '+chip);
    return target;
  });
  const metrics=[
    [group.precision+' 峰值','PFLOPS',p=>p.peaks[group.precision]],
    ['内存合计','GB',capacity],
    ['本地带宽合计','TB/s',bandwidth],
    ['每颗双向互联','GB/s',p=>p.link]
  ];
  const servers=members.filter(e=>!e.profile.racks);
  const scale=list=>metrics.map(([,,value])=>Math.max(0,...list.map(e=>value(e.profile)??0)));
  const max=scale(members),serverMax=scale(servers);
  const filter=servers.length&&servers.length<members.length
    ? '<label><input type="checkbox" id="serversOnly"> 仅看服务器</label>':'';
  const rows=members.map(e=>{
    const p=e.profile;
    const bars=metrics.map(([,unit,value],i)=>{
      const v=value(p);
      const label=v==null?'待核实':n(v)+' '+unit;
      return `<div class="measure" data-measure="${i}" ${i?'hidden':''}>
        <span><i style="--all:${v?100*v/max[i]:0}%;--server:${v&&!p.racks?100*v/serverMax[i]:0}%"></i></span><b>${label}</b></div>`;
    }).join('');
    return `<div class="seriesRow"${p.racks?' data-pod':''}>
      <div><h3>${link(e,e.title+' ↗')}</h3><span>${n(p.count)} × ${esc(p.chip)} · ${esc(e.subtitle.split(' · ').at(-1))}</span></div>
      <div>${bars}</div>
      <nav aria-label="${esc(e.title)} 快捷查询">${link(e,'配置','#map')}${link(e,'通信','#links')}${link(e,'对比','#compare')}</nav>
    </div>`;
  }).join('');
  const related=all.filter(e=>e.category===group.category&&e.models);
  return `<header class="specBar"><div class="specFrame">{{brand}}<div class="specCrumb">{{breadcrumb}}</div>
  <div class="specTools">${link({path:group.category.path},'整机目录')}{{download}}</div></div></header>
<main><div id="work" tabindex="-1">
 <div class="specFrame seriesPage">
  <div class="profileTitle"><div><h1>${esc(group.title)}</h1><span>系列总览</span></div>
  <nav class="peers" aria-label="切换系列">${related.map(e=>`<a ${e===group?'aria-current="page" ':''}href="{{root}}${e.path}/">${esc(e.title)}</a>`).join('')}</nav></div>
  <p class="fine">${esc(group.summary)}</p>
  <section id="models" class="plate">
   <div class="headRow"><div class="seriesScope"><h2>机型对照</h2>${filter}</div><div class="pills" role="group" aria-label="选择对照指标">${metrics.map(([name],i)=>`<button type="button" aria-pressed="${!i}" data-metric="${i}">${esc(name)}</button>`).join('')}</div></div>
   <div class="seriesRows" aria-live="polite">${rows}</div>
   <p class="fine">按表中所列整机规模比较理论峰值。内存容量和本地带宽按物理 NPU 加总，互联带宽按单颗双向统计。待核实表示尚无实装数据。</p>
  </section>
  <nav class="chipShelf" aria-label="芯片专题"><strong>对应芯片</strong>${chips.map(e=>link(e,e.title+' ↗')).join('')}</nav>
 </div>
${explorer}
</div></main>`;
}

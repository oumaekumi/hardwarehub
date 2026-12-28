// All calculations run locally and stay available in the downloaded copy.
(()=>{
'use strict';
const timeUS=(mib,gbps)=>mib*1024*1024/(gbps*1000);
if(typeof document==='undefined'){
  module.exports={timeUS};
  return;
}
const one=s=>document.querySelector(s);
const all=s=>Array.from(document.querySelectorAll(s));
const put=(node,string)=>node.textContent=string;
const make=(tag,txt)=>Object.assign(document.createElement(tag),{textContent:txt});
const num=value=>value.toLocaleString('en-US',{maximumFractionDigits:3});
function buttons(key,fn){
  const list=all('[data-'+key+']');
  if(!list.length)return;
  function choose(value){
    for(const b of list)b.setAttribute('aria-pressed',String(b.dataset[key]===value));
    fn(value);
  }
  for(const button of list)button.addEventListener('click',()=>choose(button.dataset[key]));
  choose((list.find(b=>b.getAttribute('aria-pressed')==='true')||list[0]).dataset[key]);
}
const board=one('.board');
const parts=JSON.parse(board.dataset.parts);
one('.slots, .diePair').setAttribute('aria-pressed','true');
buttons('zone',key=>put(one('#partText'),parts[key][1]));
buttons('bin',key=>{
  const opts=all('[data-bin]');
  const index=opts.findIndex(b=>b.dataset.bin===key);
  const labels=all('.profileMetrics b');
  put(labels[0],key+' / '+Number(key)*2);
  put(labels[3],opts[index].dataset.peak);
  for(const side of all('.diePair em')){
    Array.from(side.children).forEach((cell,i)=>cell.classList.toggle('idle',i>=Number(key)/2));
  }
  for(const row of one('#peaks').rows){
    Array.from(row.cells).forEach((cell,i)=>cell.classList.toggle('selectedBin',i===index+1));
  }
  one('.diePair').click();
});
buttons('engine',key=>{
  for(const body of all('#peaks tbody')){
    body.hidden=body.dataset.kind!==key;
    if(!body.hidden)for(const row of body.rows){
      const cells=Array.from(row.cells).slice(1);
      const values=cells.map(td=>Number(td.textContent.replaceAll(',','')));
      cells.forEach((td,i)=>td.style.setProperty('--amount',100*values[i]/Math.max(...values)+'%'));
    }
  }
});
buttons('size',size=>{
  const rates=JSON.parse(one('.estimate').dataset.rates);
  const times=rates.map(([,r])=>timeUS(+size,r));
  const root=one('#times');root.replaceChildren();
  rates.forEach(([label],i)=>{
    const line=make('div',''),bar=make('i','');
    bar.style.setProperty('--amount',100*times[i]/Math.max(...times)+'%');
    line.append(make('span',label),bar,make('b',num(times[i])+' μs'));root.append(line);
  });
});
const selector=one('#other');
if(selector){
  const models=JSON.parse(one('#compare').dataset.machines);
  const active=models.find(m=>m[0]===one('#work').dataset.title);
  const labels=['型号','芯片','芯片数','每颗内存 · GB','本地内存合计 · GB','本地带宽合计 · TB/s','每颗双向互联 · GB/s','单路网络 · Gb/s'];
  function render(){
    const target=models[selector.value];
    const list=one('#comparison');list.replaceChildren();
    const common=Object.keys(active[8]).filter(k=>Object.hasOwn(target[8],k));
    const fp16=m=>Object.entries(m[8]).find(([name])=>name.split(' / ').includes('FP16'))?.[1];
    if(!common.some(k=>k.split(' / ').includes('FP16'))&&fp16(active)&&fp16(target))common.push('FP16');
    const fields=[...labels,...common.map(k=>k+(k.startsWith('INT')?' · POPS':' · PFLOPS'))];
    const line=item=>[...item.slice(0,8),...common.map(k=>k==='FP16'?fp16(item):item[8][k])];
    const columns=[line(active),line(target)];
    fields.forEach((label,i)=>{
      const row=make('div','');row.append(make('dt',label));
      for(const item of columns){
        const v=item[i],val=make('dd',v==null?'—':typeof v==='number'?num(v):v);
        if(i>=2&&v!=null&&columns.every(c=>c[i]!=null)){
          val.style.setProperty('--amount',100*v/Math.max(...columns.map(c=>c[i]))+'%');
          val.className='compareAmount';
        }
        row.append(val);
      }
      list.append(row);
    });
  }
  const pair={H20:'H200',H200:'H20',B200:'B300',B300:'B200','950PR':'950DT','950DT':'950PR'};
  const best=models.findIndex(m=>{
    if(m===active)return false;
    if(active[2]>8)return m[2]>8;
    if(active[1]==='910C')return m[1]==='910C'&&m[2]===active[2];
    return m[1]===pair[active[1]]&&(m[1]!=='950DT'||m[0]==='Atlas 850E');
  });
  if(best>=0)selector.value=String(best);
  selector.addEventListener('change',render);
  render();
}
const tabs=all('.profileNav a');
function highlight(){
 const top=one('.profileNav').getBoundingClientRect().bottom+35;
 const active=tabs.filter(a=>one(a.hash).getBoundingClientRect().top<=top).pop()||tabs[0];
 const atEnd=window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-2;
 for(const a of tabs){
   if(a===(atEnd?tabs.at(-1):active))a.setAttribute('aria-current','location');
   else a.removeAttribute('aria-current');
 }
}
window.addEventListener('scroll',highlight,{passive:true});
highlight();
})();

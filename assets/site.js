(()=>{
 const el=id=>document.getElementById(id);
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
 el('archin').onclick=()=>zoom(big.clientWidth*1.35);
 el('archout').onclick=()=>zoom(big.clientWidth/1.35);
 el('archfit').onclick=()=>zoom(pane.clientWidth,false);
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
})();

(()=>{
const byId=id=>document.getElementById(id);
const buttons=[...document.querySelectorAll("[data-m]")];
function calculate(m){
  const k=8192,n=8192,macs=m*k*n,bytes=2*(m*k+n*k+m*n),intensity=2*macs/bytes;
  const tM=bytes/1.6e6,tF=2*macs/354e6,slow=Math.max(tM,tF);
  byId("tm").textContent=tM.toFixed(2)+" μs";
  byId("tf").textContent=tF.toFixed(2)+" μs";
  byId("bm").style.width=(100*tM/slow)+"%";
  byId("bf").style.width=(100*tF/slow)+"%";
  byId("calcResult").textContent="理想下限约 "+slow.toFixed(2)+" μs，主要受"+(tM>tF?" HBM 带宽":" Cube 算力")+"限制。";
  byId("detail").textContent="算术强度 "+intensity.toFixed(2)+" FLOP/B，HBM 流量 "+(bytes/1048576).toFixed(2)+" MiB，每行分摊 "+(slow/m).toFixed(3)+" μs。两条柱以本组较长的耗时为满刻度。";
  buttons.forEach(b=>b.setAttribute("aria-pressed",String(+b.dataset.m===m)));
}
buttons.forEach(b=>b.addEventListener("click",()=>calculate(+b.dataset.m)));
calculate(1)
})();

/* Match the figures in the report to the selected accounting unit. */
(()=>{
 const all = query => [...document.querySelectorAll(query)];
 const stats = all('#metrics b');
 const views = {npu:[48,96,128,3.2,392], die:[24,48,64,1.6,196]};
 function choose(selector, action) {
   const buttons = all(selector);
   function select(button) {
     buttons.forEach(b=>b.setAttribute('aria-pressed', String(b===button)));
     action(button);
   }
   buttons.forEach(b=>b.onclick=()=>select(b));
   select(buttons[0]);
 }
 choose('[data-unit]', b => views[b.dataset.unit].forEach((v,i)=>stats[i].textContent=v));
 const paths=all('.flowpath');
 choose('[data-path]', b => paths.forEach(panel=>panel.hidden=panel.id!==b.getAttribute('aria-controls')));
 const nav=document.getElementById('toc'),links=all('#toc a');
 const chapters=links.map(a=>document.querySelector(a.hash));
 const progress=document.querySelector('.progressline');
 let current=-1,frame=0;
 function update(){
   frame=0;
   const bottom=document.documentElement.scrollHeight-innerHeight;
   const atBottom=scrollY>=bottom-3;
   const idx=atBottom ? links.length-1 : Math.max(0,chapters.findLastIndex(s=>s.getBoundingClientRect().top<155));
   if(idx!==current){
     links.forEach((a,n)=>n===idx?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
     current=idx;
     const active=links[idx];
     if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft=active.offsetLeft-(nav.clientWidth-active.clientWidth)/2;
   }
   progress.style.transform='scaleX('+Math.min(1,Math.max(0,scrollY/Math.max(1,bottom)))+')';
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update)}
 window.addEventListener('scroll',schedule,{passive:true});
 window.addEventListener('resize',schedule);
 window.addEventListener('load',schedule);
 new ResizeObserver(schedule).observe(document.querySelector('article'));
 update();
})();

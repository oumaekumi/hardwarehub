// Reading progress and chapter selection are shared by all guides.
(()=>{
 const all = selector => [...document.querySelectorAll(selector)];
 if(!document.querySelector('article'))return;
 const nav=document.getElementById('toc'),links=all('#toc a');
 const chapters=links.map(a=>document.querySelector(a.hash));
 const progress=document.querySelector('.progressline');
 let current=-1,frame=0;
 function update(){
   frame=0;
   const bottom=document.documentElement.scrollHeight-innerHeight;
   const atBottom=scrollY>=bottom-3;
   const idx=!links.length ? -1 : atBottom ? links.length-1 : Math.max(0,chapters.findLastIndex(s=>s.getBoundingClientRect().top<155));
   if(idx>=0 && idx!==current){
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

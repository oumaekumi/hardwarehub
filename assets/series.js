// Bars are precomputed at build time, including the offline version.
(()=>{
  const buttons=document.querySelectorAll('[data-metric]');
  const bars=document.querySelectorAll('[data-measure]');
  for(const trigger of buttons)trigger.addEventListener('click',()=>{
    for(const button of buttons)button.setAttribute('aria-pressed',String(button===trigger));
    for(const bar of bars)bar.hidden=bar.dataset.measure!==trigger.dataset.metric;
  });
})();

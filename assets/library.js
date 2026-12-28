// Search uses the pre-rendered catalogue. It also works without a server.
const field=document.querySelector('#q');
const clear=document.querySelector('#reset');
const result=document.querySelector('#result');
const entries=[...document.querySelectorAll('[data-search]')];
const groups=[...document.querySelectorAll('.group')];
const reports=document.querySelector('#reports');
const normalize=str=>str.normalize('NFKC').toLowerCase().replace(/[\s._-]+/g,'');
const indexed=entries.map(el=>[el,normalize(el.dataset.search)]);
let scope='';
const choices=[...document.querySelectorAll('[data-scope]')];
for(const b of choices)b.addEventListener('click',()=>{scope=b.dataset.scope;update()});
function update(){
  for(const b of choices)b.setAttribute('aria-pressed',String(scope===b.dataset.scope));
  const query=field.value.trim();
  const terms=query.split(/\s+/).map(normalize).filter(Boolean);
  for(const [el,text] of indexed)el.hidden=!terms.every(term=>text.includes(term)) || !!(scope&&el.dataset.category&&el.dataset.category!==scope);
  let count=0;
  for(const group of groups){
    const n=group.querySelectorAll('.tile:not([hidden])').length;
    group.hidden=!n;
    count+=n;
    group.querySelector('h2 span').textContent=n+' 个分类';
  }
  const n=reports.querySelectorAll('article:not([hidden])').length;
  reports.hidden=!!query&&!n&&!scope;
  reports.querySelector('h2 span').textContent=n+' 篇';
  result.hidden=!query&&!scope;
  result.textContent=(n||count)?`匹配 ${count} 个分类、${n} 篇专题`:'未找到匹配内容，请更换关键词或清空搜索。';
  clear.hidden=!field.value&&!scope;
  document.querySelector('kbd').hidden=!!field.value;
  document.querySelector('.groups').hidden=!count;
}
function reset(){scope='';field.value='';update();field.focus()}
clear.addEventListener('click',reset);
field.addEventListener('input',update);
document.addEventListener('keydown',e=>{
  if(e.key==='/' && !e.altKey && !e.metaKey && !e.ctrlKey && document.activeElement!==field){
    e.preventDefault();field.focus();
  }
  if(e.key==='Escape' && document.activeElement===field)reset();
});
window.addEventListener('pageshow',update);
update();

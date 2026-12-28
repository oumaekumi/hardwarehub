import {existsSync, readdirSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const root=fileURLToPath(new URL('../',import.meta.url));
export const url='https://oumaekumi.github.io/hardwarehub/';
export const repo='https://github.com/oumaekumi/hardwarehub';
export const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function check(condition, message) {
  if(!condition) throw new Error(message);
}
function local(path) {
  const full=resolve(root,path);
  check(full.startsWith(root) && !path.includes('..') && !path.includes('\\'), '无效路径 '+path);
  return full;
}
export const has=path=>existsSync(local(path));
export const read=path=>readFileSync(local(path),'utf8').replace(/\r\n/g,'\n');
export const data=path=>{
  const type={svg:'image/svg+xml',png:'image/png',webp:'image/webp',jpg:'image/jpeg'}[path.split('.').at(-1)];
  check(type, '离线版不支持的图片格式 '+path);
  return 'data:'+type+';base64,'+readFileSync(local(path)).toString('base64');
};
export const save=(path,text)=>{
  const full=local(path);
  mkdirSync(dirname(full),{recursive:true});
  writeFileSync(full,text.trimEnd()+'\n');
};
export const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export const groups=JSON.parse(read('catalog.json')).groups;
const cats=new Map(), seen=new Set(), downloads=new Set();
function register(path) {
  check(!seen.has(path) && path.split('/').every(id=>slug.test(id)), '无效或重复的路径 '+path);
  seen.add(path);
}
for(const g of groups){
  register(g.id);
  check(!['assets','downloads','scripts','test'].includes(g.id),'分组与保留目录冲突 '+g.id);
  check(g.name && g.summary && g.categories.length,'分类组缺少名称或子分类 '+g.id);
  for(const c of g.categories){
    c.path=g.id+'/'+c.id;
    register(c.path);
    check(c.name && c.subtitle && c.summary,'分类资料不完整 '+c.path);
    c.group=g;
    c.entries=[];
    c.series=[];
    cats.set(c.path,c);
  }
}
export const categories=[...cats.values()];
export const entries=[];
export function category(path) {
  check(cats.has(path),'未知分类 '+path);
  return cats.get(path);
}
function dirs(p) {
  return has(p)?readdirSync(local(p),{withFileTypes:true}).filter(i=>i.isDirectory()).map(i=>i.name).sort():[];
}
for(const group of groups){
  for(const dir of dirs(group.id)) category(group.id+'/'+dir);
}
const published=[];
for(const c of categories){
  for(const ref of c.related||[]) category(ref);
  for(const [,href] of c.links||[])check(new URL(href).protocol==='https:','请使用 HTTPS 资料链接');
  for(const id of dirs(c.path)){
    const path=c.path+'/'+id;
    register(path);
    check(has(path+'/module.json'),'缺少 module.json '+path);
    const item=JSON.parse(read(path+'/module.json'));
    check(typeof item.published==='boolean','请指定 published '+path);
    if(!item.published) {
      check(!has(path+'/index.html'),'草稿目录包含旧网页，请先核对该文件 '+path);
      continue;
    }
    for(const k of ['title','summary','date'])check(typeof item[k]==='string' && item[k].trim(),'缺少 '+k+' '+path);
    check(/^\d{4}-\d{2}-\d{2}$/.test(item.date) && !Number.isNaN(Date.parse(item.date)) && new Date(item.date).toISOString().slice(0,10)===item.date,'日期无效 '+path);
    check(Array.isArray(item.tags||[]) && (item.tags||[]).every(s=>typeof s==='string'),'tags 应为字符串数组 '+path);
    check(Array.isArray(item.shortcuts||[]) && (item.shortcuts||[]).every(a=>Array.isArray(a) && a.length===2 && a.every(s=>typeof s==='string' && s.trim())),'快捷链接格式错误 '+path);
    check(!item.cover || has(item.cover),'封面不存在 '+path);
    if(item.offline){
      check(/^[\w-]+\.html$/.test(item.offline) && !downloads.has(item.offline.toLowerCase()),'离线文件名重复或格式无效 '+path);
      downloads.add(item.offline.toLowerCase());
    }
    published.push({...item,path,category:c});
  }
}
// A series is a navigation page. Only individual models count as systems.
for(const group of published.filter(e=>e.models)){
  check(Array.isArray(group.models)&&group.models.length>0,'系列缺少机型 '+group.path);
  for(const [order,id] of group.models.entries()){
    const entry=published.find(e=>e.path===group.category.path+'/'+id);
    check(entry?.profile?.kind==='system'&&!entry.series,'机型缺失或重复归属 '+id);
    check(Number.isFinite(entry.profile.peaks[group.precision]),'系列对照精度缺失 '+id);
    entry.series={title:group.title,path:group.path,order};
  }
}
for(const item of published){
    const {path,category:c}=item;
    let body=item.models
      ? (await import('./series.mjs')).renderSeries(item,published,item.viewSource?read(path+'/article.html'):'')
      : item.profile
      ? (await import('./profiles.mjs')).renderProfile(item,published)
      : read(path+'/article.html');
    if(item.viewSource){
      const parts=item.viewSource.split('/');
      check(parts.length===3 && parts.every(p=>slug.test(p)) && cats.has(parts.slice(0,2).join('/')), '共享视图路径无效 '+path);
      const source=JSON.parse(read(item.viewSource+'/module.json'));
      check(source.published===true && body.includes('{{sharedViews}}'),'共享视图尚未发布或缺少插入位置 '+path);
      body=body.replace('{{sharedViews}}',()=>read(item.viewSource+'/views.html').trim());
    }
    check(!body.includes('{{sharedViews}}'),'共享视图未解析 '+path);
    const anchors=[...body.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
    check(new Set(anchors).size===anchors.length,'章节 ID 重复 '+path);
    for(const [,anchor] of item.shortcuts||[])check(anchors.includes(anchor),'快捷链接没有对应章节 '+path+'#'+anchor);
    const entry={...item,path,category:c,body,anchors};
    entries.push(entry);
    (item.models?c.series:c.entries).push(entry);
}
export const newest=(a,b)=>b.date.localeCompare(a.date)||a.path.localeCompare(b.path);
entries.sort(newest);
for(const c of categories)c.entries.sort(newest);
check(entries.filter(e=>e.legacyRoot).length<=1,'首页旧地址只能绑定一个专题');

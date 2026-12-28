import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync,mkdtempSync,copyFileSync,readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {categories,entries,groups,root,url,read,has} from '../scripts/catalog.mjs';

test('生成的目录、站内链接、资源和章节均可访问',()=>{
  const pages=['index.html',...[...groups.map(g=>g.id),...categories.map(c=>c.path),
    ...entries.map(e=>e.path)].map(p=>p+'/index.html')];
  for(const e of entries)if(e.offline)pages.push('downloads/'+e.offline);
  for(const page of pages){
    const html=read(page);
    const base=new URL(page,url);
    assert.doesNotMatch(html,/\{\{(root|breadcrumb)\}\}/);
    for(const [,href] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)){
      if(href.startsWith('data:'))continue;
      const target=new URL(href,base);
      if(target.origin!==base.origin)continue;
      assert.ok(target.href.startsWith(url),page+' → '+href);
      const file=target.pathname.slice(new URL(url).pathname.length)+(target.pathname.endsWith('/')?'index.html':'');
      assert.ok(has(file),page+' 缺少 '+file);
      if(target.hash)assert.ok(read(file).includes('id="'+target.hash.slice(1)+'"'),page+' 缺少章节 '+href);
    }
  }
  const home=read('index.html');
  assert.equal([...home.matchAll(/<article class="feature"/g)].length,entries.filter(e=>!e.models).length);
  for(const entry of entries){
    assert.ok(home.includes('href="./'+entry.path+'/"'));
    assert.ok(read('README.md').includes(url+entry.path+'/'));
  }
});

test('新增硬件、软件栈和分类时自动索引，草稿与错误配置不发布',t=>{
  const parent=resolve(tmpdir());
  const dir=mkdtempSync(join(parent,'hardwarehub-test-'));
  t.after(()=>{
    assert.equal(dirname(dir),parent);
    assert.ok(dir.startsWith(join(parent,'hardwarehub-test-')));
    rmSync(dir,{recursive:true,force:true});
  });
  const get=file=>readFileSync(join(dir,file),'utf8');
  const set=(file,value)=>writeFileSync(join(dir,file),JSON.stringify(value));
  for(const f of ['catalog.json','README.md','assets/mark.svg','assets/circuit.svg','assets/site.js','assets/site.css',
    'scripts/catalog.mjs','scripts/library.mjs','scripts/build.mjs','scripts/new.mjs']){
    mkdirSync(dirname(join(dir,f)),{recursive:true});
    copyFileSync(join(root,f),join(dir,f));
  }
  function run(ok,script,...args){
    const r=spawnSync(process.execPath,['scripts/'+script+'.mjs',...args],{cwd:dir,encoding:'utf8'});
    assert.ifError(r.error);
    assert.equal(r.status===0,ok,r.stderr||r.stdout);
    return r.stderr;
  }
  const config=JSON.parse(get('catalog.json'));
  config.groups.find(g=>g.id==='hardware').categories.push({
    id:'fixture',name:'示例处理器',subtitle:'测试',summary:'仅临时使用',icon:'chip'
  });
  set('catalog.json',config);
  const gpu='hardware/gpu/sample',software='software/cann/sample';
  run(true,'new',gpu,'测试硬件 | V1');
  run(true,'new',software,'测试软件');
  assert.match(run(false,'new',gpu,'重复内容'),/目录已存在/);
  assert.match(run(false,'new','hardware/no-such-category/sample','未知'),/未知分类/);
  run(true,'build');
  assert.ok(existsSync(join(dir,'hardware/fixture/index.html')));
  assert.ok(!existsSync(join(dir,gpu,'index.html')));
  assert.doesNotMatch(get('index.html'),/测试硬件|测试软件/);
  for(const p of [gpu,software]){
    const f=p+'/module.json';
    set(f,{...JSON.parse(get(f)),published:true,summary:'临时测试',tags:['索引测试'],shortcuts:[['概述','overview']]});
  }
  const file=gpu+'/module.json';
  const meta=JSON.parse(get(file));
  meta.offline='Example.html';
  set(file,meta);
  run(true,'build');
  const home=get('index.html');
  assert.match(home,/data-search="[^"]*测试硬件[^"]*索引测试/);
  assert.match(home,/测试软件/);
  assert.match(get('hardware/gpu/index.html'),/测试硬件/);
  assert.doesNotMatch(get('hardware/gpu/index.html'),/测试软件/);
  assert.match(get('software/cann/index.html'),/测试软件/);
  assert.doesNotMatch(get('software/index.html'),/测试硬件/);
  assert.ok(get('README.md').includes('测试硬件 \\| V1'));
  assert.match(get('downloads/Example.html'),/id="overview"/);
  assert.match(get(gpu+'/index.html'),/<h1>测试硬件 \| V1<\/h1>/);
  run(true,'build');
  assert.equal(get('index.html'),home);
  set(file,{...meta,shortcuts:[['断链','missing']]});
  assert.match(run(false,'build'),/没有对应章节/);
  set(file,{...meta,date:'2025-02-30'});
  assert.match(run(false,'build'),/日期无效/);
  set(file,{...meta,published:false});
  assert.match(run(false,'build'),/草稿目录包含旧网页/);
});

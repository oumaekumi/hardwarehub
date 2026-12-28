import {test} from 'node:test';
import assert from 'node:assert/strict';
import {entries,category,read,url} from '../scripts/catalog.mjs';
import legacy from '../hardware/systems/atlas-a3/views.js';

const cat=category('hardware/systems');
const models=cat.entries.filter(e=>e.series);
test('系列与整机分别索引，同代机型同序收录且可双向跳转',()=>{
  const directory=read(cat.path+'/index.html');
  assert.equal([...directory.matchAll(/<article class="feature"/g)].length,cat.entries.length);
  for(const [name,count] of [['Atlas A3',3],['Atlas A5',4]]){
    const series=cat.series.find(e=>e.title===name);
    assert.ok(entries.includes(series)&&!cat.entries.includes(series));
    assert.ok(directory.includes('href="../../'+series.path+'/"'));
    assert.equal(series.models.length,count);
    const offline=read('downloads/'+series.offline);
    assert.equal([...series.body.matchAll(/class="seriesRow"/g)].length,count);
    assert.equal([...series.body.matchAll(/data-measure=/g)].length,count*4);
    assert.match(series.body,/id="serversOnly"/);
    assert.equal([...series.body.matchAll(/class="seriesRow" data-pod/g)].length,1);
    assert.match(series.body,/--server:100%/);
    assert.doesNotMatch(series.body,/Infinity/);
    const members=models.filter(e=>e.series.path===series.path).sort((a,b)=>a.series.order-b.series.order);
    assert.deepEqual(members.map(e=>e.path.split('/').at(-1)),series.models);
    for(const m of members){
      assert.ok(m.body.includes('{{root}}'+series.path+'/'));
      assert.ok(offline.includes(url+m.path+'/#links'));
      assert.ok(read('downloads/'+m.offline).includes(url+series.path+'/'));
      assert.equal([...m.body.matchAll(/aria-current="page"/g)].length,1);
    }
    assert.doesNotMatch(series.body,/undefined|NaN/);
    assert.doesNotMatch(offline,/<script[^>]+src=|<link rel="stylesheet"/);
  }
});
test('A3 新旧视图使用一致的物理卡、峰值、CPU 数和单位',()=>{
  for(const v of Object.values(legacy.profiles)){
    const {profile:p,body}=models.find(e=>e.title===v.name);
    assert.equal(p.count,v.count);
    assert.equal(p.peaks.FP16,Number(v.fp.split(' / ')[0]));
    assert.equal(p.link,784);
    if(p.racks){
      assert.ok(body.includes('288.7 PFLOPS'));
      assert.equal(p.alternatePeaks.FP16,Number(v.fp.split(' / ')[1]));
    }else{
      assert.equal(p.sockets,v.cpu);
      assert.equal([...body.matchAll(/<span>CPU \d<\/span>/g)].length,v.cpu);
      assert.equal(p.peaks.INT8,Number(v.int));
      assert.ok(body.includes(Number(v.int)+' POPS'));
    }
  }
});
test('超节点按机型绘制机柜，服务器按节点展示加速卡',()=>{
  for(const {profile:p,body} of models){
    if(p.racks){
      assert.equal([...body.matchAll(/class="rack"/g)].length,p.racks.compute);
      assert.equal([...body.matchAll(/class="switch"/g)].length,p.racks.switches);
      assert.doesNotMatch(body,/单机理论峰值/);
    }else assert.equal([...body.matchAll(/class="unit"/g)].length,p.count);
  }
});

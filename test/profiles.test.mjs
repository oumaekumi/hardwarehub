import {test} from 'node:test';
import assert from 'node:assert/strict';
import {entries,read,url} from '../scripts/catalog.mjs';
import {capacity,bandwidth} from '../scripts/profiles.mjs';
import calculations from '../assets/profiles.js';

const lookup=id=>entries.find(m=>m.path.endsWith('/'+id));
const systems=entries.filter(e=>e.profile?.kind==='system');
test('新整机 · 芯片与整机相互可达，网页与离线资料均有来源和对应入口',()=>{
  const expected={
    'dell-xe9680-h20':'nvidia-h20','dgx-h200':'nvidia-h200',
    'dgx-b200':'nvidia-b200','dgx-b300':'nvidia-b300',
    'atlas-800t-a3':'ascend-910c','atlas-800i-a3':'ascend-910c','atlas-900-a3-superpod':'ascend-910c',
    'atlas-850':'ascend-950pr','atlas-850e':'ascend-950dt',
    'atlas-650e':'ascend-950dt','atlas-950-superpod':'ascend-950dt'
  };
  for(const [system,chip] of Object.entries(expected)){
    const a=lookup(system),b=lookup(chip);
    for(const [from,to] of [[a,b],[b,a]]){
      assert.ok(from.body.includes('{{root}}'+to.path+'/'));
      const offline=read('downloads/'+from.offline);
      assert.ok(offline.includes(url+to.path+'/'));
      assert.doesNotMatch(offline,/<script[^>]+src=|<link rel="stylesheet"/);
    }
    assert.ok(a.profile.refs.length>=2);
    for(const [name,href] of a.profile.refs)assert.ok(name&&new URL(href).protocol==='https:');
    assert.match(a.body,/id="other"/);
    assert.equal([...a.body.matchAll(/<option /g)].length,systems.length-1);
  }
});
test('整机 · 容量和本地带宽按物理设备计算，未披露的值保持为空',()=>{
  for(const [id,gb,tbs] of [
    ['dell-xe9680-h20',768,32],['dgx-h200',1128,38.4],['dgx-b200',1440,64],['dgx-b300',2304,64],
    ['atlas-800t-a3',1024,25.6],['atlas-800i-a3',1024,25.6],['atlas-900-a3-superpod',49152,1228.8],
    ['atlas-850',null,null],['atlas-850e',768,32],['atlas-650e',768,32],['atlas-950-superpod',98304,4096]
  ]){
    const {profile:p}=lookup(id);
    assert.equal(capacity(p),gb);
    assert.equal(bandwidth(p),tbs);
  }
  assert.equal(lookup('atlas-650e').profile.link,784);
  assert.equal(lookup('atlas-850e').profile.link,1680);
  assert.equal(calculations.timeUS(128,400/8),2684.35456);
});
test('950 · 表 3-1 的核心档位、分项、容量与带宽独立呈现',()=>{
  for(const [id,cores,mem,bw,mx4] of [
    ['ascend-950pr',[32,28],[128,112],[1.6,1.4],[1784,1561]],
    ['ascend-950dt',[36,32,28],[144,96],[4],[2007,1784,1561]]
  ]){
    const {profile:p,body}=lookup(id);
    assert.deepEqual(p.bins.map(b=>b.cube),cores);
    assert.deepEqual(p.bins.map(b=>b.total[0]),mx4);
    assert.deepEqual(p.mem,mem);
    assert.deepEqual(p.bw,bw);
    for(const b of p.bins){
      assert.equal(b.total.length,5);
      assert.equal(b.matrix.length,5);
      assert.equal(b.vector.length,6);
      assert.ok(Math.abs(b.total[3]-b.matrix[3]-b.vector[0])<=1);
    }
    assert.doesNotMatch(body,/undefined|NaN|？/);
  }
});

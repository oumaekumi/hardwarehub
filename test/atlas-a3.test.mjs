import test from 'node:test';
import assert from 'node:assert/strict';
import model from '../hardware/systems/atlas-a3/views.js';
import {entries} from '../scripts/catalog.mjs';

test('Atlas A3 · 两个入口引用同一组视图，保留原 #spec 链接',()=>{
  for(const path of ['hardware/systems/atlas-a3','hardware/npu/ascend-910c']){
    const entry=entries.find(item=>item.path===path);
    assert.equal(entry.viewSource,'hardware/systems/atlas-a3');
    for(const id of ['atlas','spec','fabric','collectives']){
      assert.equal(entry.anchors.filter(a=>a===id).length,1);
      assert.ok(entry.body.includes('href="#'+id+'"'));
    }
    assert.doesNotMatch(entry.body,/\{\{sharedViews\}\}|？/);
  }
});
test('Atlas A3 · FP16 档位按物理 NPU 数量折算',()=>{
  const {profiles,grades}=model;
  for(const key of ['800','752','560']){
    const [profile,,expression]=grades[key];
    const {fp,count}=profiles[profile];
    const pf=fp.split(' / ')[key==='752'?1:0];
    assert.ok(expression.startsWith(pf+' × 1,000 ÷ '+count));
    assert.equal(Math.round(Number(pf)*1000/count),Number(key));
  }
  assert.equal(Number(profiles['800i'].int)*1000/profiles['800i'].count,1120);
  assert.equal(profiles['800t'].fp,'6.0');
});
test('Atlas A3 · 两个满配超节点到同一个端点的链路分类和双向对称性',()=>{
  const {routeOf,presets,p2p}=model;
  const start=[0,0,0,0],counts=[0,0,0,0,0];
  for(let p=0;p<2;p++)for(let n=0;n<48;n++)for(let c=0;c<8;c++)for(let d=0;d<2;d++){
    const end=[p,n,c,d],id=routeOf(start,end);
    assert.equal(id,routeOf(end,start));
    counts[id+1]++;
  }
  assert.deepEqual(counts,[1,1,14,752,768]);
  presets.forEach((pair,i)=>assert.equal(routeOf(...pair),i));
  assert.deepEqual(p2p,{1:{read:[167,1.2],write:[137,1.3]},2:{read:[164,1.9],write:[135,2.1]}});
});
test('HCCL · 归约分片、全量归约、拼接与按目标交换',()=>{
  const {outputBlock}=model,ranks=[0,1,2,3];
  for(const r of ranks){
    const row=op=>ranks.map(c=>outputBlock(op,r,c).value);
    assert.deepEqual(row('AllReduce'),[64,68,72,76]);
    assert.deepEqual(outputBlock('ReduceScatter',r,0),outputBlock('AllReduce',0,r));
    assert.deepEqual(row('AllGather'),[1,2,3,4]);
    assert.deepEqual(row('AlltoAll'),ranks.map(i=>10*i+r+1));
  }
});

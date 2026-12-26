import {entries} from '../scripts/catalog.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import model from '../hardware/npu/ascend-910c/script.js';

test('910C · 裸权重容量按十进制 GB 换算，双设备均分',()=>{
  assert.deepEqual(model.weightUsage(40,16),{total:80,half:40});
  assert.deepEqual(model.weightUsage(40,8),{total:40,half:20});
  assert.equal(model.weightUsage(64,16).half,64);
});

test('910C · 同一块数据在各条链路的理想耗时单位为微秒',()=>{
  for(const rate of [1600,270,196,25]){
    assert.equal(model.transferTime(128,rate),134217728/(rate*1000));
  }
  assert.equal(model.transferTime(128,25).toFixed(2),'5368.71');
});

test('910C · Roofline 的曲线、时间与带宽分界使用相同的单裸片口径',()=>{
  assert.equal(model.estimate(1).tm.toFixed(2),'83.91');
  assert.equal(model.estimate(1).tf.toFixed(2),'0.38');
  assert.equal(model.firstComputeRow(),234);
  for(let m=1;m<=2048;m++){
    const {i,tm,tf,t,rate,mib}=model.estimate(m);
    assert.equal(mib,128+m/32);
    assert.equal(tm>tf,m<model.firstComputeRow());
    assert.equal(i,m/(1+m/4096));
    assert.equal(t,Math.max(tm,tf));
    assert.ok(Math.abs(rate-134217728*m/t/1e6)<1e-9);
  }
});

test('910C · 总览和参数筛选所用的表格包含独立键与逐行来源',()=>{
  const source=entries.find(item=>item.path==='hardware/npu/ascend-910c').body;
  const rows=[...source.matchAll(/<tr data-key="([^"]+)" data-group="([^"]+)"[^>]*>(.*?)<\/tr>/gs)];
  const keys=new Set(rows.map(([,key])=>key));
  assert.equal(keys.size,rows.length);
  for(const k of ['aic','aiv','hbm','band','ub','sio','fpHi','fpLo','fpI','intI','sameRead','xWrite'])assert.ok(keys.has(k));
  for(const [,key,group,html] of rows){
    assert.match(html,/<a href="https:\/\//,key+' 缺少出处');
    assert.ok(source.includes('data-filter="'+group+'"'),group);
    const link=html.match(/<a href="#([a-z]+)"(?: data-detail="([^"]+)")?>/);
    assert.ok(link&&source.includes('id="'+link[1]+'"'),key+' 缺少视图');
    if(link[2])assert.match(link[2],link[1]==='spec'?/^grade=(800|752|560)$/:/^scope=[0-3](&amp;op=write)?$/);
  }
  const views=[...source.matchAll(/<section (?:class="view(?: a3View)?" id="([^"]+)"|id="([^"]+)" class="view")>/g)];
  assert.ok(views.length>=14);
  for(const [,a,b] of views)assert.ok(source.includes('href="#'+(a||b)+'" data-keys='));
  assert.doesNotMatch(source,/？/);
});

test('910C · 缩写、速率单位与数值搜索',()=>{
  assert.equal(model.matches('FP16 Cube 峰值','UB'),false);
  assert.equal(model.matches('核内 UB 缓冲区','ub'),true);
  assert.equal(model.matches('RDMA 200 Gb/s','GB/s'),false);
  assert.equal(model.matches('HBM 3.2 TB/s','HBM 3.2TB/s'),true);
  assert.equal(model.matches('HBM 128 GB','hbm 128'),true);
});

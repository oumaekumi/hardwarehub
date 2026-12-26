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

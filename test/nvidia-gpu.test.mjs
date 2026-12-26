import test from 'node:test';
import assert from 'node:assert/strict';
import {category, read} from '../scripts/catalog.mjs';
import model from '../hardware/gpu/nvidia-h20/views.js';

const models = ['H20', 'H200', 'B200', 'B300'];
const source = 'hardware/gpu/nvidia-h20';
const views = read(source + '/views.html');
const stats = Object.fromEntries(
  [...views.matchAll(/<tr data-stat="(\w+)">([\s\S]*?)<\/tr>/g)].map(([, key, row]) =>
    [key, [...row.matchAll(/<td>(.*?)<\/td>/g)].map(([, value]) => value === '—' ? null : Number(value))]
  )
);

test('NVIDIA · 单卡规格与对照表、目录预览、README 和离线版一致', () => {
  const headers = [...views.matchAll(/<th scope="col"><a [^>]+>(.*?)<\/a>/g)];
  assert.deepEqual(headers.map(match => match[1]), models);
  const catalog = read('hardware/gpu/index.html');
  const readme = read('README.md');
  for (const [i, name] of models.entries()) {
    const path = 'hardware/gpu/nvidia-' + name.toLowerCase();
    const entry = category('hardware/gpu').entries.find(e => e.path === path);
    assert.equal(entry.viewSource, source);
    assert.ok(entry.body.includes('data-model="' + name + '"'));
    assert.ok(headers[i][0].includes(path + '/'));
    const preview = entry.body.match(/<dl data-preview[^>]*>[\s\S]*?<\/dl>/)[0];
    const values = [...preview.matchAll(/<b>(.*?)<\/b>/g)].map(m => Number(m[1]));
    assert.deepEqual(values, [stats.memory[i], stats.bandwidth[i], stats.bf16[i], stats.nvlink[i]]);
    const row = readme.split('\n').find(line => line.includes('](' + path + '/)'));
    assert.deepEqual(row.split('|').slice(3, 7).map(v => parseFloat(v)), values);
    assert.ok(catalog.includes(preview));
    for (const page of [path + '/index.html', 'downloads/' + entry.offline]) {
      const html = read(page);
      assert.ok(html.includes(preview));
      assert.ok(html.includes('id="gpuTable"'));
      assert.doesNotMatch(html, /\{\{\w+\}\}/);
    }
  }
});

test('NVIDIA · 由稀疏峰值或 HGX 整板规格换算单卡稠密算力', () => {
  assert.deepEqual(stats.memory, [96, 141, 180, 288]);
  assert.deepEqual(stats.bandwidth, [4, 4.8, 8, 8]);
  assert.deepEqual(stats.nvlink, [900, 900, 1800, 1800]);
  const dense = pf => pf * 1000 / 8 / 2;
  assert.deepEqual(stats.tf32, [74, 989 / 2, dense(18), dense(18)]);
  assert.deepEqual(stats.bf16, [148, 1979 / 2, dense(36), dense(36)]);
  assert.deepEqual(stats.fp8, [296, 3958 / 2, dense(72), dense(72)]);
  assert.deepEqual(stats.fp4, [null, null, 72000 / 8, 108000 / 8]);
});

test('NVIDIA · Roofline 上限、分界点和无原生 FP4 的情况', () => {
  const estimate = intensity => model.estimate(stats.bf16[0], stats.bandwidth[0], intensity);
  assert.deepEqual(estimate(0), {throughput: 0, bound: '显存带宽'});
  assert.deepEqual(estimate(37), {throughput: 148, bound: '分界点'});
  assert.deepEqual(estimate(128), {throughput: 148, bound: '计算峰值'});
  assert.equal(model.estimate(NaN, 4, 128), null);
  assert.equal(model.estimate(stats.fp4[3], 8, 2048).throughput, 13500);
});

test('NVIDIA · CSV 使用 UTF-8 签名并保留中文、逗号和双引号', () => {
  assert.equal(model.csv([['型号', 'H20'], ['项目,"值"', '148']]),
    '\uFEFF"型号","H20"\r\n"项目,""值""","148"\r\n');
});

test('NVIDIA · 总览、侧栏与深链接覆盖 14 个视图，保留原专题锚点', () => {
  for (const entry of category('hardware/gpu').entries.filter(e => e.gpu)) {
    const {body, anchors, layout} = entry;
    assert.equal(layout, 'explorer');
    const sections = ['chip','params','arch','compare','node','fabric','collectives','flow',
      'memory','model','inference','spec','check','refs'];
    for (const id of sections) {
      assert.ok(anchors.includes(id), id);
      assert.ok(body.includes('href="#' + id + '" data-keys='), id);
    }
    assert.ok(anchors.includes('roofline'));
    assert.equal([...body.matchAll(/class="flowpath"/g)].length, 4);
    const rows = [...body.matchAll(/<tr data-key="([^"]+)" data-group="([^"]+)"[^>]*>(.*?)<\/tr>/gs)];
    const keys = new Set(rows.map(r => r[1]));
    assert.equal(keys.size, rows.length);
    for (const k of ['sm','bf16','hbm','band','nvlink','shared','ridge','regs','p2p']) assert.ok(keys.has(k));
    for (const [, key, group, html] of rows) {
      assert.ok(body.includes('data-filter="' + group + '"'));
      assert.match(html, /<a href="https:\/\//, key);
      const link = html.match(/<a href="#([a-z]+)"/);
      assert.ok(link && anchors.includes(link[1]), key);
    }
    assert.doesNotMatch(body, /昇腾|NPU|SIO 互联|\{\{gpu\./);
    const offline = read('downloads/' + entry.offline);
    assert.match(offline, /window\.HardwareExplorer=api/);
    assert.doesNotMatch(offline, /<script[^>]+src=|<link rel="stylesheet"/);
  }
});

test('NVIDIA · 参数表按型号取值，单卡和八卡聚合范围分开', () => {
  for (const entry of category('hardware/gpu').entries.filter(e => e.gpu)) {
    const index = models.indexOf(entry.gpu);
    for (const [key, stat] of [['hbm','memory'], ['band','bandwidth'], ['nvlink','nvlink'], ['bf16','bf16']]) {
      const row = entry.body.split('data-key="' + key + '"')[1].split('</tr>')[0];
      const values = [...row.matchAll(/<td>([\d.]+)/g)].map(m => Number(m[1]));
      const value = stats[stat][index];
      assert.deepEqual(values.slice(0, 2), [value, value * 8]);
    }
    assert.match(entry.body, /data-key="shared".*?<td>228 KB<\/td><td>—<\/td>/);
  }
});

test('NVIDIA · 推理预算区分十进制权重 GB 和二进制缓存 GiB', () => {
  const {weights, kv, total} = model.kvBudget(70, 16, 32768);
  assert.equal(weights, 140);
  assert.equal(kv * 1e9, 10 * 2 ** 30);
  assert.equal(total, weights + kv);
  assert.equal(model.kvBudget(70, 4, 1).weights, 35);
});

test('NVIDIA · 四种集合通信遵循分片次序和归约关系', () => {
  for (let r = 0; r < 4; r++) {
    assert.deepEqual(model.outputBlock('AllReduce',r), [28,32,36,40]);
    assert.deepEqual(model.outputBlock('ReduceScatter',r), [28 + 4 * r]);
    assert.deepEqual(model.outputBlock('AllGather',r), Array.from({length:16},(_,i)=>i + 1));
    assert.deepEqual(model.outputBlock('AllToAll',r), [1,5,9,13].map(n=>n + r));
  }
});

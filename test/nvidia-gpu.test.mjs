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

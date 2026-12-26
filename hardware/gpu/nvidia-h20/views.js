(() => {
  // The static table remains readable offline and is the input for both tools.
  function estimate(peak, bandwidth, intensity) {
    if (!Number.isFinite(peak)) return null;
    const memoryLimit = bandwidth * intensity;
    return {
      throughput: Math.min(peak, memoryLimit),
      bound: memoryLimit < peak ? '显存带宽' : memoryLimit > peak ? '计算峰值' : '分界点'
    };
  }

  function csv(rows) {
    const quote = value => '"' + value.replaceAll('"', '""') + '"';
    return '\uFEFF' + rows.map(row => row.map(quote).join(',')).join('\r\n') + '\r\n';
  }

  if (typeof module !== 'undefined') module.exports = {estimate, csv};
  if (typeof document === 'undefined') return;

  const table = document.querySelector('#gpuTable');
  const rows = Array.from(table.rows);
  const models = Array.from(rows[0].cells).slice(1).map(cell => cell.textContent);
  const active = models.indexOf(document.querySelector('.gpuProfile').dataset.model);
  // Keep the selected model visible beside the sticky labels on narrow screens.
  const scroller = table.parentElement;
  const header = rows[0].cells[active + 1];
  if (header.offsetLeft + header.offsetWidth > scroller.clientWidth) {
    scroller.scrollLeft = header.offsetLeft - rows[0].cells[0].offsetWidth;
  }
  const stats = {};
  for (const row of rows) {
    row.cells[active + 1].classList.add('gpuActive');
    if (row.dataset.stat) {
      stats[row.dataset.stat] = Array.from(row.cells).slice(1).map(cell => Number(cell.textContent));
    }
  }

  const download = document.querySelector('#gpuCsv');
  download.hidden = false;
  download.addEventListener('click', () => {
    const values = rows.map(row => Array.from(row.cells, cell => cell.textContent.trim()));
    const file = new Blob([csv(values)], {type: 'text/csv;charset=utf-8'});
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = 'NVIDIA-GPU.csv';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  const precision = document.querySelector('#gpuPrecision');
  const input = document.querySelector('#gpuIntensity');
  const results = document.querySelector('#gpuResults');
  const format = new Intl.NumberFormat('zh-CN', {maximumFractionDigits: 3});
  function render() {
    if (!input.validity.valid) {
      results.textContent = '请输入 0 到 1,000,000 之间的算术强度。';
      return;
    }
    const peaks = stats[precision.value];
    const ceiling = Math.max(...peaks.filter(Number.isFinite));
    results.innerHTML = models.map((model, i) => {
      const result = estimate(peaks[i], stats.bandwidth[i], input.valueAsNumber);
      const width = result ? 100 * result.throughput / ceiling : 0;
      const value = result ? format.format(result.throughput) + ' TFLOPS' : '—';
      return `<div class="gpuRow">
        <strong>${model}</strong>
        <div class="gpuTrack" aria-hidden="true"><div style="width:${width}%"></div></div>
        <b>${value}</b>
        <span>${result ? result.bound : '无原生支持'}</span>
      </div>`;
    }).join('');
  }
  precision.addEventListener('change', render);
  input.addEventListener('input', render);
  render();
  document.querySelector('.gpuLab').hidden = false;
})();

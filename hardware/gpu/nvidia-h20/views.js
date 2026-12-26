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

  function kvBudget(billions,bits,tokens){
    const weights=billions*bits/8;
    const kv=tokens*2*80*8*128*2/1e9;
    return {weights,kv,total:weights+kv};
  }
  function outputBlock(op,rank){
    const input=[0,1,2,3].map(r=>[1,2,3,4].map(n=>4*r+n));
    const sum=input[0].map((_,k)=>input.reduce((n,v)=>n+v[k],0));
    if(op==='AllGather')return input.flat();
    if(op==='AllReduce')return sum;
    if(op==='ReduceScatter')return [sum[rank]];
    return input.map(row=>row[rank]);
  }

  if (typeof module !== 'undefined') module.exports = {estimate, csv, kvBudget, outputBlock};
  if (typeof document === 'undefined') return;

  const table = document.querySelector('#gpuTable');
  const rows = Array.from(table.rows);
  const models = Array.from(rows[0].cells).slice(1).map(cell => cell.textContent);
  const reader=window.HardwareExplorer;
  const {el,all,choice,put}=reader;
  const model=el('work').dataset.model;
  const active=models.indexOf(model);
  // Keep the selected model visible beside the sticky labels on narrow screens.
  const scroller = table.parentElement;
  const header = rows[0].cells[active + 1];
  function onView(view){
    if (view==='compare' && header.offsetLeft + header.offsetWidth > scroller.clientWidth) {
      scroller.scrollLeft = header.offsetLeft - rows[0].cells[0].offsetWidth;
    }
  }
  const stats = {}, device = {};
  for (const row of rows) {
    row.cells[active + 1].classList.add('gpuActive');
    if (row.dataset.stat) {
      device[row.dataset.stat]=row.cells[active+1].textContent;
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
  function referenceRows(){
    return all('#specTable tbody tr').map(row=>{
      const [name,one,eight,info,source]=Array.from(row.cells,c=>c.textContent.replace(' ↗','').trim());
      const {key,group,alias}=row.dataset;
      const summary=one+(eight==='—'?'':' · 八卡 '+eight);
      const keys=[model,name,group,alias,summary,info,source].join(' ');
      return {row,key,group,summary,keys,title:name,fields:[model,group,name,one,eight,info,row.cells[4].querySelector('a').href]};
    });
  }

  function overview(){
    const scene=document.querySelector('.package');
    const inspector=document.querySelector('.inspector');
    const initial=el('attributes').innerHTML;
    let count=1;
    const parts={
      all:['封装层次示意 · 选择部件查看参数','arch','查看逻辑架构全图'],
      die:['计算裸片 · SM 负责调度和运算','flow','跟踪核内数据流',
        [['流式多处理器',device.sm+' SM'],['L2 缓存',device.l2+' MB'],['FP32 峰值',device.fp32+' TFLOPS']]],
      hbm:['HBM · 当前 GPU 的本地显存','memory','查看存储层次',
        [['显存类型',device.type],['容量',device.memory+' GB'],['峰值带宽',device.bandwidth+' TB/s']]],
      io:['金色区域表示对外互联，位置仅作示意','fabric','估算卡间传输时间',
        [['双向合计',device.nvlink+' GB/s'],['单向估计',device.nvlink/2+' GB/s'],['节点内交换','NVSwitch']]]
    };
    function focus(key){
      const node=['八卡理论合计 · 图示为其中一张卡','node','查看 HGX 整机',
        [['节点配置','8 × '+model],['各卡显存合计',device.memory*8+' GB'],['BF16 稠密合计',device.bf16*8+' TFLOPS']]];
      const [tip,link,label,fields]=count===8&&key==='all'?node:parts[key];
      scene.dataset.focus=inspector.dataset.focus=key;
      all('[data-part]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.part===key)));
      put('partRead',tip);
      el('morePart').firstChild.textContent=label+' ';
      el('morePart').href='#'+link;
      el('attributes').innerHTML=fields?fields.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join(''):initial;
    }
    all('[data-part],[data-pick]').forEach(button=>button.onclick=()=>{
      const key=button.dataset.part||button.dataset.pick;
      focus(key===scene.dataset.focus&&!inspector.contains(button)?'all':key);
    });
    document.querySelector('.hotspots').hidden=false;
    el('explode').onclick=()=>{
      const open=scene.classList.toggle('exploded');
      el('explode').setAttribute('aria-pressed',String(open));
      el('explode').querySelector('span').textContent=open?'合并查看':'分层查看';
      focus('all');
      if(open)put('partRead','计算裸片与 HBM · 互连层 · 封装基板');
    };
    choice('[data-unit]',button=>{
      count=Number(button.dataset.unit);
      focus('all');
      put('scopeLabel',device.arch+(count===1?' · 单卡规格':' · 八卡理论合计'));
      all('[data-rate-key]').forEach(b=>{
        const value=device[b.dataset.rateKey];
        b.textContent=count===1?value:String(value*count);
      });
    });
  }

  function resources(){
    choice('[data-hint]',b=>put('memHint',b.dataset.hint));
    const tile=el('tile');
    function updateTile(){
      const kb=tile.value**2*8/1024;
      put('tileRead',tile.value+' × '+tile.value);
      el('tileFill').style.width=Math.min(kb/227*100,100)+'%';
      el('tileFill').classList.toggle('over',kb>227);
      put('tileNote',`双缓冲需要 ${kb} KiB。`+(kb>227?'超过单个线程块的共享内存上限。':`仅按共享内存，每个 SM 最多容纳 ${Math.min(32,Math.floor(228/kb))} 个这样的块。`));
    }
    tile.oninput=updateTile;
    updateTile();
    const fields=['paramsB','bits','tokens'].map(el);
    function update(){
      if(fields.some(field=>!field.validity.valid)){
        for(const id of ['weight','kv','used','remaining'])put(id,'—');
        put('fit','请输入有效的非负参数量和正整数序列长度。');
        el('fill').style.width='0';
        return;
      }
      const {weights,kv,total}=kvBudget(...fields.map(field=>+field.value));
      const remaining=device.memory-total;
      for(const [key,size] of Object.entries({weight:weights,kv,used:total,remaining})){
        put(key,format.format(size)+' GB');
      }
      el('fill').style.width=Math.min(100,total/device.memory*100)+'%';
      el('fill').classList.toggle('over',remaining<=0);
      put('fit',remaining>0?'权重与单条序列的 KV 缓存可放入标称容量，仍需预留运行空间。':remaining===0?'恰好用完标称容量，未留运行空间。':'超出标称容量，请降低位宽、缩短序列或分片到多卡。');
    }
    fields.forEach(field=>field.oninput=update);
    update();
  }

  function network(){
    choice('[data-size]',b=>{
      const rates=[device.bandwidth*1000,device.nvlink/2];
      all('.xfer').forEach((row,i)=>{
        row.querySelector('i').style.width=100*rates[i]/rates[0]+'%';
        row.querySelector('output').textContent=(b.dataset.size*2**20/(rates[i]*1000)).toFixed(2)+' μs';
      });
    });
    choice('[data-op]',b=>{
      const op=b.dataset.op;
      const hints={AllReduce:'按列求和，每个 rank 都拿到完整和。',ReduceScatter:'按列归约后，第 i 个 rank 只保留第 i 个分片。',AllGather:'每个 rank 按顺序拼接所有输入，保留全部元素。',AllToAll:'第 i 个 rank 从每个发送方各收取第 i 个分片。'};
      const tiles=values=>values.map(n=>`<b>${n}</b>`).join('');
      el('ranks').innerHTML=[0,1,2,3].map(r=>`<tr><td>${r}</td><td>${tiles([1,2,3,4].map(n=>4*r+n))}</td><td>${tiles(outputBlock(op,r))}</td></tr>`).join('');
      put('opNote',hints[op]);
    });
  }

  function chart(peak,bandwidth,i){
    const svg=el('roof');
    const result=estimate(peak,bandwidth,i);
    svg.setAttribute('viewBox','0 0 520 275');
    if(!result){
      svg.onclick=null;
      put('ridge','—');put('rate','—');put('limit','无原生支持');
      svg.innerHTML='<text x="260" y="130" text-anchor="middle">此卡无原生 FP4 峰值，请切换精度</text>';
      return;
    }
    const ridge=peak/bandwidth;
    put('ridge',format.format(ridge)+' FLOP/B');
    put('rate',format.format(result.throughput)+' TFLOPS');
    put('limit',result.bound);
    el('limit').classList.toggle('compute',result.bound==='计算峰值');
    const max=Math.max(2*ridge,i*1.1);
    const x=v=>65+430*v/max;
    const y=v=>224-177*v/peak;
    const label=(u,v,s,anchor='middle')=>`<text x="${u}" y="${v}" text-anchor="${anchor}">${s}</text>`;
    const grid=[0,1,2,3,4].map(k=>{
      const a=max*k/4,t=peak*k/4;
      return `<path d="M65 ${y(t)}H495M${x(a)} 47V224" stroke="#d5e3e6"/>`+label(56,y(t)+4,format.format(+t.toFixed(1)),'end')+label(x(a),246,format.format(+a.toFixed(1)),k===4?'end':'middle');
    }).join('');
    svg.innerHTML=grid+label(65,26,'理论吞吐 (TFLOPS)','start')+label(284,270,'算术强度 (FLOP/B)')+
      `<path d="M65 224L${x(ridge)} 47H495" fill="none" stroke="#008671" stroke-width="4"/>
       <path d="M${x(ridge)} 47V224" stroke="#718897" stroke-dasharray="4 4"/>
       <circle cx="${x(i)}" cy="${y(result.throughput)}" r="7" fill="#ca5c18" stroke="#fff" stroke-width="2"/>`;
    svg.onclick=e=>{
      const pos=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      input.value=Math.max(0,Math.min(1e6,max*(pos.x-65)/430)).toFixed(2);
      render();
    };
  }

  function architectureViewer(){
    const figure=el('archtrigger').querySelector('svg');
    const uri='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(figure));
    el('saveSvg').href=el('archpng').href=uri;
    reader.architectureViewer({src:uri},{
      die:[600,290,1150],link:[600,840,1100],cube:[314,630,570],vector:[945,555,535]
    },1200,1000);
  }

  function render() {
    document.querySelector('.chartRow').hidden=!input.validity.valid;
    if (!input.validity.valid) {
      results.textContent = '请输入 0 到 1,000,000 之间的算术强度。';
      return;
    }
    const peaks = stats[precision.value];
    chart(peaks[active],stats.bandwidth[active],input.valueAsNumber);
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
  overview();
  architectureViewer();
  resources();
  network();
  reader.start(referenceRows(),{
    title:'NVIDIA '+model,filename:'NVIDIA-'+model,onView,
    header:['型号','分类','参数名称','单卡','八卡合计','配置与口径','来源'],
    row:r=>r.fields
  });
})();

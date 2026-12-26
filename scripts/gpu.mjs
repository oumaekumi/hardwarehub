import {packageDiagram, architecture} from './gpu-diagrams.mjs';

// The comparison matrix also supplies every device-specific sheet and the offline guide.
export function renderGpu(item, template, example, esc) {
  const model=item.gpu;
  const matrix=template.match(/<table id="gpuTable">([\s\S]*?)<\/table>/)[1];
  const names=[...matrix.matchAll(/<th scope="col"><a [^>]+>(.*?)<\/a>/g)].map(m=>m[1]);
  const index=names.indexOf(model);
  if(index<0)throw Error('对照表缺少 '+model);
  const data={};
  for(const [,key,row] of matrix.matchAll(/<tr data-stat="(\w+)">(.+?)<\/tr>/g)){
    data[key]=[...row.matchAll(/<td>(.*?)<\/td>/g)][index][1];
  }
  const h20=model==='H20', blackwell=model.startsWith('B');
  const dies=blackwell?2:1;
  const source={
    hopper:['Hopper 架构','https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/'],
    cuda:['CUDA 指南','https://docs.nvidia.com/cuda/cuda-programming-guide/05-appendices/compute-capabilities.html'],
    mig:['MIG 指南','https://docs.nvidia.com/datacenter/tesla/mig-user-guide/latest/supported-gpus.html'],
    hgx:['HGX 表 1','https://docs.nvidia.com/reference-architectures/hgx-ai-factory/components'],
    link:['NVLink','https://www.nvidia.com/en-us/data-center/nvlink/'],
    h20:['规格报道','https://www.tomshardware.com/news/nvidias-latest-regulation-compliant-gpu-for-china-has-been-delayed-to-early-next-year'],
    sm20:['样品报道','https://www.ithome.com/0/868/512.htm'],
    h200:['H200 SXM','https://www.nvidia.com/en-us/data-center/h200/'],
    b200:['产品指南','https://lenovopress.lenovo.com/lp2226.pdf#page=3'],
    b300:['规格表','https://dam-cdn.nvd.orangelogic.com/AssetLink/1k0p832eq8r5ca0u5383ie5o4tp3bst1.pdf#page=5'],
    tensor:['HGX 算力','https://www.nvidia.com/en-us/data-center/hgx/'],
    chip:['论文表 1','https://arxiv.org/pdf/2609.24270#page=2'],
    ultra:['实验配置','https://arxiv.org/pdf/2611.07535#page=3'],
    roof:['估算方法','https://docs.nvidia.com/deeplearning/performance/dl-performance-gpu-background/index.html']
  };
  for(const key of ['sm','cc','memory','bandwidth','nvlink','l2','power','fp64','fp32','tf32','bf16','fp8','fp4']){
    if(key==='fp4' && !blackwell && data[key]==='—')continue;
    if(!Number.isFinite(Number(data[key])) || Number(data[key])<=0)throw Error(model+' 规格无效 '+key);
  }
  const card=model.toLowerCase();
  const chip=h20?'sm20':model==='B300'?'ultra':'chip';
  const memory=h20?'h20':'hgx';
  const compute=blackwell?'tensor':card;
  const rows=[];
  function row(key,group,name,value,unit,note,ref,dest,sum=false,alias=''){
    const [title,url]=source[ref];
    const format=v=>v==='—'||!unit?String(v):v+' '+unit;
    const total=sum&&value!=='—'?format(Number((8*value).toFixed(3))):'—';
    rows.push(
      '<tr data-key="'+key+'" data-group="'+group+'" data-alias="'+esc(alias)+'">'+
      '<th scope="row"><a href="#'+dest+'">'+esc(name)+' ↗</a></th>'+
      '<td>'+esc(format(value))+'</td><td>'+esc(total)+'</td><td>'+esc(note)+'</td>'+
      '<td><a href="'+url+'">'+title+' ↗</a></td></tr>');
  }
  row('sm','计算','流式多处理器 SM',data.sm,'个','启用数量，随 SKU 变化',chip,'arch',true,'Streaming Multiprocessor');
  row('bf16','计算','BF16 / FP16',data.bf16,'TFLOPS','Tensor Core 稠密理论峰值',compute,'model',true,'半精度 Tensor Core');
  row('hbm','存储','HBM 容量',data.memory,'GB',data.type+'，多卡分属各设备',memory,'memory',true,'显存');
  row('band','存储','HBM 峰值带宽',data.bandwidth,'TB/s','本地显存，合计按各卡并发读取',memory,'memory',true,'显存带宽 bandwidth');
  row('nvlink','互联','NVLink 双向',data.nvlink,'GB/s','每卡收发合计，单向取一半',h20?card:'link','fabric',true,'卡间通信');
  row('l2','存储','L2 缓存',data.l2,'MB','单卡共享，实际命中率取决于工作集',chip,'memory');
  row('arch','封装','架构',data.arch,'','完整 GPU，未切分 MIG','mig','arch');
  row('die','封装','计算裸片',dies,'个',blackwell?'双裸片组成一个 GPU':'单片 GPU',blackwell?chip:'hopper','arch',true,'die');
  row('cc','计算','CUDA 计算能力',data.cc,'','编译目标 sm_'+data.cc.replace('.',''),'mig','check',false,'SM_'+data.cc.replace('.','')+' compute capability');
  row('fp64','计算','FP64',data.fp64,'TFLOPS','常规双精度浮点峰值',card,'compare',true);
  row('fp32','计算','FP32',data.fp32,'TFLOPS','常规单精度浮点峰值',compute,'model',true);
  for(const key of ['tf32','fp8','fp4']){
    const note=data[key]==='—'?'没有原生 FP4 Tensor Core 峰值':key==='fp4'?'整板稠密值除以 8':'Tensor Core 稠密峰值';
    row(key,'计算',key.toUpperCase(),data[key],'TFLOPS',note,data[key]==='—'?'cuda':compute,'compare',true,'Tensor Core');
  }
  row('warp','计算','Warp 大小',32,'线程','一个线程束','cuda','flow');
  row('resident','计算','每 SM 驻留 Warp',64,'个','资源允许时的上限','cuda','flow');
  row('threads','计算','每 SM 驻留线程',2048,'个','64 个 Warp × 32 线程','cuda','flow');
  row('block','计算','每 Block 线程',1024,'个','线程块上限','cuda','flow');
  row('blocks','计算','每 SM 驻留 Block',32,'个','同时受寄存器和共享内存限制','cuda','flow');
  row('regs','存储','每 SM 寄存器',65536,'个','每个寄存器 32 位','cuda','memory',false,'register');
  row('regThread','存储','每线程寄存器',255,'个','编译器分配上限','cuda','memory');
  row('shared','存储','每 SM 共享内存',228,'KB','最大配置','cuda','memory',false,'shared memory SMEM');
  row('blockMem','存储','每 Block 共享内存',227,'KB','大容量动态分配需显式启用','cuda','memory');
  row('bank','存储','共享内存 Bank',32,'个','跨步读写要检查 Bank 冲突','cuda','flow');
  row('mig','封装','MIG 实例上限',7,'个','实际切分取决于实例规格','mig','check',false,'多实例 GPU');
  row('power','封装','参考功耗上限',data.power,'W','单卡配置值，整机另含 CPU 与散热等',card,'node',false,'TDP TGP');
  row('direction','互联','NVLink 单向',data.nvlink/2,'GB/s','收发对称时的推算上限',h20?card:'link','fabric',false,'P2P');
  row('p2p','互联','128 MiB 单向传输',(128*2**20/(data.nvlink/2*1000)).toFixed(2),'μs','仅算链路传输时间',h20?card:'link','fabric');
  row('ridge','推理','BF16 分界点',Number((data.bf16/data.bandwidth).toFixed(2)),'FLOP/B','稠密峰值 ÷ 显存带宽','roof','model',false,'Roofline 算术强度');
  row('weight','推理','70B 裸权重',140,'GB','BF16，700 亿参数 × 2 字节','roof','inference',false,'模型容量');
  row('read','推理','读取 70 GB 下限',(70/data.bandwidth).toFixed(2),'ms','假设所有字节从 HBM 读取一次',memory,'inference',false,'解码');
  const fields={
    ...data,model,dies,example:example.trim(),count:rows.length,rows:rows.join('\n'),
    memory8:8*data.memory,band8:8*data.bandwidth,nv8:8*data.nvlink,bf8:8*data.bf16,
    half:data.nvlink/2,smTarget:data.cc.replace('.',''),
    package:packageDiagram(model,dies),architecture:architecture(model,data,dies)
  };
  return template.replace(/\{\{gpu\.(\w+)\}\}/g,(_,key)=>{
    if(!Object.hasOwn(fields,key))throw Error('不存在的 GPU 字段 '+key);
    return fields[key];
  });
}

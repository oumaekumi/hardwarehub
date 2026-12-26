// Package coordinates are illustrative. Labels are drawn from the selected profile.
export function packageDiagram(model,count){
  const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
  const plane=(x,y,z)=>`matrix(.92 .354 -.74 .465 ${360+.92*x-.74*y} ${207+.354*x+.465*y-z})`;
  const rect=(x,y,w,h,fill,stroke='none',r=1)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}"/>`;
  const layer=(x,y,z,body)=>`<g transform="${plane(x,y,z)}">${body}</g>`;
  const grad=(id,a,b,c)=>`<linearGradient id="${id}" x2=".85" y2="1"><stop stop-color="${a}"/><stop offset=".52" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
  const slab=(x,y,w,h,z,depth,color,rim,top,details)=>repeat(depth,d=>layer(x,y,z-depth+d,rect(-w/2,-h/2,w,h,color,d===0?rim:'none',3)))+layer(x,y,z,rect(-w/2,-h/2,w,h,top,rim,3)+details);
  const traces=repeat(17,i=>`<path d="M-${195-i*3} -146v14l52 53v161l-42 42v22" stroke="#70beba" fill="none" stroke-width=".8" opacity=".6"/>`);
  const defs=`<defs>
    ${grad('board','#306273','#0a3444','#12716b')}
    ${grad('silicon','#327991','#132c41','#166570')}
    ${grad('stack','#d7edeb','#699697','#3e707a')}
    ${grad('ramtop','#357580','#193747','#2b525c')}
    ${grad('gold','#fff5ba','#f0b566','#a76f34')}
    <pattern id="contacts" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2.1" fill="url(#gold)"/></pattern>
    <pattern id="banks" width="7" height="5" patternUnits="userSpaceOnUse"><path d="M0 0H6V4H0Z" fill="#387988"/><path d="M1 1H5" stroke="#a7e6cb" stroke-width="1.1"/></pattern>
    <pattern id="gridcells" width="23" height="25" patternUnits="userSpaceOnUse">
    <rect x="1" y="1" width="20" height="22" fill="#10394a" stroke="#80e4ce" stroke-width=".8"/>
    <rect x="3" y="3" width="16" height="12" fill="url(#banks)"/><path d="M3 17h16m-16 3h9m2 0h5" stroke="#5be3cc" stroke-width="1.6"/></pattern>
    <pattern id="memline" width="4" height="10" patternUnits="userSpaceOnUse"><path d="M0 0V10" stroke="#87beb9" stroke-width="1.7"/></pattern>
  </defs>`;
  const pins=layer(0,0,-21,rect(-199,-151,398,302,'url(#contacts)'));
  const pcb=slab(0,0,414,310,-10,8,'#071e2a','#68aba6','url(#board)',rect(-201,-149,402,298,'none','#63c1b0')+traces+`<g transform="rotate(180)">${traces}</g>`+
    rect(-199,-145,398,290,'url(#contacts)')+rect(-182,-135,364,270,'url(#silicon)','#87c9b9'));
  const interposer=slab(0,0,368,276,0,6,'#133142','#c7dfcb','url(#board)',rect(-180,-134,360,268,'url(#banks)','#89c6b4')+rect(-175,-130,350,260,'url(#contacts)'));
  const dies=repeat(count,i=>{
    const w=count===1?218:160,x=count===1?0:i*180-90;
    const grid=rect(-w/2+9,-64,w-18,128,'url(#gridcells)')+
      rect(-w/2+5,-19,w-10,38,'#0b3440','#3bcfbc')+
      `<text text-anchor="middle" fill="#d3fff1" font-family="Consolas,monospace" font-weight="bold" font-size="25" letter-spacing="2" y="9">${model}${count===1?'':' · '+i}</text>`;
    return `<g class="dieArt" data-pick="die">${slab(x,0,w,140,16,13,'#15505a','#9af8dc','url(#silicon)',grid)}</g>`;
  });
  const stacks=count===1?3:4;
  const hbm=y=>repeat(stacks,i=>{
    const x=(i-(stacks-1)/2)*(stacks===3?106:87);
    const top=rect(-34,-18,68,36,'url(#ramtop)','#d0f3ec')+rect(-30,-14,60,28,'url(#memline)')+
      rect(-2,-17,4,34,'#a4d9cc')+rect(-33,-1,66,2,'#a4d9cc')+rect(-32,-16,5,4,'#f9bd6a');
    const stack=repeat(5,j=>layer(x,y,3+j*3,rect(-38,-22,76,44,'#132f3b','#88b9b5',2)));
    return `<g class="hbmArt" data-pick="hbm">${stack}${layer(x,y,18,rect(-38,-22,76,44,'url(#stack)','#ebfff4',2)+top)}</g>`;
  });
  const edge=layer(192,0,4,rect(-10,-90,19,180,'#785431')+repeat(26,i=>rect(-9,-89+7*i,17,4,'url(#gold)')));
  const wires=[[146,70,283,155],[600,85,536,178],[574,332,535,273]].map(([x,y,u,v],i)=>
    `<path d="M${x} ${y}L${u} ${v}"/><circle cx="${u}" cy="${v}" r="7" fill="#09343e"/><circle cx="${u}" cy="${v}" r="3.5" fill="${i===2?'#ffc375':'#7bffde'}" stroke="none"/>`).join('');
  return `<svg viewBox="0 0 720 412" role="img" aria-label="${model} 封装示意，${count} 个计算裸片，周围为 HBM，金色标记表示对外互联">
    ${defs}<g class="under">${pins}${pcb}</g><g class="interposer">${interposer}</g>
    <g class="chips">${hbm(-104)}${dies}${hbm(104)}<g class="ioArt" data-pick="io">${edge}</g></g>
    <g class="leads" fill="none" stroke="#a2e6d7" stroke-width="1.5">${wires}</g></svg>`;
}

export function architecture(model,d,dies){
  const ink='#102f40',teal='#006c61',blue='#265997',gold='#964e19';
  const line=(x,y,u,v)=>`<path d="M${x} ${y}L${u} ${v}" stroke="#527987" stroke-width="3" marker-end="url(#arr)"/>`;
  const box=(x,y,w,h,bg,border)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${bg}" stroke="${border}" stroke-width="1.6"/>`;
  const txt=(x,y,s,c=ink,size=20,bold=600,anchor='middle')=>
    `<text x="${x}" y="${y}" font-size="${size}" fill="${c}" text-anchor="${anchor}" font-weight="${bold}">${s}</text>`;
  const block=(x,y,w,label,note,c=teal,bg='#e3f5ef')=>box(x,y,w,84,bg,c)+txt(x+w/2,y+34,label,c,23)+txt(x+w/2,y+63,note,c,18,450);
  const section=(y,s)=>txt(36,y,s,ink,25,700,'start');
  const grid=(x,w)=>Array.from({length:12},(_,i)=>box(x+i*w/12,355,w/12-6,24,'#73a8d5','#4782b6')).join('');
  const compute=dies===1?box(65,286,1070,112,'#eef5fb',blue)+txt(600,330,`单计算裸片　·　${d.sm} 个 SM`,blue,25)+grid(90,1026):
    [65,700].map((x,i)=>box(x,286,435,112,'#eef5fb',blue)+txt(x+217,330,'计算裸片 '+i+'　·　SM 阵列',blue,22)+grid(x+18,404)).join('')+txt(600,326,'片间互联',gold)+txt(600,366,'⟷',gold,42);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1000" viewBox="0 0 1200 1000" role="img" aria-label="NVIDIA ${model} 逻辑架构图" font-family="Segoe UI,Microsoft YaHei,PingFang SC,sans-serif">
  <defs><marker id="arr" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="#527987"/></marker></defs>
  <rect width="1200" height="1000" fill="white"/><rect width="1200" height="92" fill="${ink}"/>
  ${txt(38,56,'NVIDIA '+model+'  |  GPU 逻辑架构','#fff',32,700,'start')}
  ${txt(1160,54,d.arch+'　 /　 '+d.sm+' SM　 /　 '+d.memory+' GB '+d.type,'#a7e6d5',22,600,'end')}
  ${section(137,'01　单卡封装与存储')}
  ${box(35,158,1130,265,'#f6fafa','#c5dce1')}
  ${block(65,176,490,d.memory+' GB '+d.type, d.bandwidth+' TB/s 峰值带宽')}
  ${line(558,218,640,218)}${block(645,176,490,d.l2+' MB L2 缓存','全卡共享的缓存层')}
  ${line(911,262,911,284)}${compute}
  ${section(473,'02　展开一个流式多处理器（SM）')}
  ${box(35,496,1130,236,'#f6fafa','#c5dce1')}
  ${block(65,517,310,'Warp 调度','每束 32 线程，最多驻留 64 束',blue,'#edf5ff')}
  ${block(445,517,310,'寄存器文件','65,536 × 32 位')}
  ${block(825,517,310,'共享内存','每 SM 上限 228 KB')}
  ${line(378,559,442,559)}${line(820,559,760,559)}
  ${line(515,603,405,630)}${line(685,603,795,630)}
  ${block(65,631,490,'Tensor Core  ·  矩阵乘加','BF16 全卡稠密峰值 '+d.bf16+' TFLOPS',blue,'#edf5ff')}
  ${block(645,631,490,'CUDA Core  ·  标量运算','FP32 全卡峰值 '+d.fp32+' TFLOPS',blue,'#edf5ff')}
  ${section(787,'03　跨卡通信路径')}
  ${block(35,816,312,'GPU 0',model+' 本地显存')}
  ${line(352,858,438,858)}${block(443,816,314,'NVSwitch','节点内交换',gold,'#fff3e6')}
  ${line(762,858,848,858)}${block(853,816,312,'GPU 1',model+' 本地显存')}
  ${txt(600,940,'每卡 NVLink 双向 '+d.nvlink+' GB/s　·　按收发对称折算，单向 '+d.nvlink/2+' GB/s',gold,21)}
  ${txt(600,978,'逻辑示意，方块数量不代表物理单元数。算力与带宽均为单卡理论值。','#526c79',17,400)}
  </svg>`;
}

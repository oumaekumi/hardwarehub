import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {root,slug,category,check,save,has} from './catalog.mjs';

const [path,title]=process.argv.slice(2);
const parts=path?.split('/')||[];
check(parts.length===3 && parts.every(p=>slug.test(p)) && title?.trim(),
  '用法 node scripts/new.mjs hardware/gpu/example-gpu "专题名称"');
category(parts.slice(0,2).join('/'));
check(!has(path),'目录已存在，未覆盖 '+path);
mkdirSync(join(root,...parts.slice(0,2)),{recursive:true});
mkdirSync(join(root,path));
save(path+'/module.json',JSON.stringify({
  title:title.trim(),
  summary:'',
  date:new Date().toISOString().slice(0,10),
  tags:[],
  published:false
},null,2));
save(path+'/article.html',`<section id="overview">
  <h2>概述</h2>
  <p>请在此填写专题内容，并注明适用的型号或软件版本。</p>
</section>
<section id="refs">
  <h2>参考资料</h2>
  <ul>
    <!-- 为关键论据添加原始资料链接。 -->
  </ul>
</section>`);
console.log('已创建草稿 '+path+'。请编辑正文和摘要，准备发布时将 published 设为 true 并重新构建。');

// Rebuild the self-contained report and the GitHub cover using only Node.js.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const root = new URL('../', import.meta.url);
const read = (file) => readFileSync(new URL(file, root), 'utf8').replaceAll('\r\n','\n');
const save = (file, data) => writeFileSync(new URL(file, root), data);
const svg = (file) => 'data:image/svg+xml;base64,' + Buffer.from(read(file)).toString('base64');

const base = 'assets/ascend-910c/';
const art = base + 'package.svg';
const arch = base + 'architecture.svg';
const html = read('index.html')
  .replace('<link rel="stylesheet" href="assets/site.css">', () => '<style>\n' + read('assets/site.css') + '</style>')
  .replace('  <script defer src="assets/site.js"></script>', '')
  .replace('</body>', () => '<script>\n' + read('assets/site.js') + '</script>\n</body>')
  .replaceAll('assets/mark.svg', svg('assets/mark.svg'))
  .replaceAll(art, svg(art))
  .replaceAll(arch, svg(arch))
  .replace(base + 'architecture.png', 'https://oumaekumi.github.io/hardwarehub/' + base + 'architecture.png')
  .replace(/<a class="download" [^>]+>.*?<\/a>/, '<a class="download" href="#arch">架构图</a>');
if (/\b(?:href|src)="(?:assets|downloads)\//.test(html)) throw Error('Report still depends on local files');
mkdirSync(new URL('downloads/',root),{recursive:true});
save('downloads/Ascend-910C.html', html);

const drawing = read(art).replace('<svg ', '<svg x="580" y="-10" width="610" height="350" ');
save('assets/cover.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="330" viewBox="0 0 1200 330" font-family="Segoe UI, Microsoft YaHei, PingFang SC, sans-serif">
  <title>HardwareHub · 昇腾 910C 双裸片架构与推理性能</title>
  <rect width="1200" height="330" rx="16" fill="#eef8f6"/>
  <defs><pattern id="lines" width="30" height="30" patternUnits="userSpaceOnUse"><path d="M0 30V0H30" fill="none" stroke="#dfedea"/></pattern></defs>
  <rect x="570" width="630" height="330" fill="url(#lines)"/>
  <g transform="translate(60 49)">${read('assets/mark.svg')}</g>
  <text x="114" y="79" font-size="30" font-weight="700" fill="#112f3b">HardwareHub</text>
  <text x="59" y="181" font-size="76" font-weight="700" fill="#112f3b">昇腾 <tspan fill="#067367">910C</tspan></text>
  <text x="62" y="239" font-size="33" font-weight="600" fill="#112f3b">双裸片架构与推理性能</text>
  <text x="63" y="285" font-size="21" fill="#46636c">Atlas A3    /    CloudMatrix384</text>
  ${drawing}
</svg>\n`);

// Node 24 + @napi-rs/canvas。测试三种 PDF 内容，进程内构造文件，无外部请求。
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {parsePdf} from '../modules/pdf.js';
const {DOMMatrix, ImageData, Path2D} = createRequire(import.meta.url)('@napi-rs/canvas');
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D});
globalThis.document={
  baseURI:new URL('../index.html',import.meta.url).href,
  getElementById:id=>id==='pdf-tables'?{textContent:readFileSync(new URL('../vendor/pdfjs/tables.json',import.meta.url),'utf8')}:null
};
globalThis.fetch=()=>{throw new Error('Network request not allowed')};
function sample(pages) {
  const objects=['<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids ['+pages.map((_,i)=>(4+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  for(const line of pages) {
    const stream=line?'BT /F1 12 Tf 50 700 Td ('+line+') Tj ET':'';
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(objects.length+2)+' 0 R >>',
      '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');
  }
  let output='%PDF-1.4\n',offsets='0000000000 65535 f \n';
  for(const [i,obj] of objects.entries()) {
    offsets+=String(output.length).padStart(10,'0')+' 00000 n \n';
    output+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  }
  const n=objects.length+1;
  return new TextEncoder().encode(output+'xref\n0 '+n+'\n'+offsets+'trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+output.length+'\n%%EOF').buffer;
}
const pdf=await parsePdf(sample(['Target role: Data Analyst','Skills: SQL and Python for monthly reports']));
assert.equal(pdf.pages,2);
assert.equal(pdf.text,'Target role: Data Analyst\n\nSkills: SQL and Python for monthly reports');
assert.equal(pdf.warning,'');
const mixed=await parsePdf(sample(['','Example University']));
assert.match(mixed.warning,/第 1 页/);
await assert.rejects(parsePdf(sample([''])),/扫描件/);
await assert.rejects(parsePdf(sample(Array(31).fill('Test'))),/超过 30 页/);
await assert.rejects(parsePdf(new ArrayBuffer(4)),/无法识别 PDF/);
console.log('PDF local text, page counts, empty pages, invalid and oversize documents passed.');

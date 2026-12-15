// All data is synthetic. Verify PDF generation, the page image and the text
// layer with the same PDF.js importer used by the browser.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {resumePdf} from '../modules/resumePdf.js';
import {parsePdf} from '../modules/pdf.js';
const {DOMMatrix,ImageData,Path2D,createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D});
let created=0;
globalThis.document={
  baseURI:new URL('../index.html',import.meta.url).href,
  getElementById:id=>id==='pdf-tables'?{textContent:readFileSync(new URL('../vendor/pdfjs/tables.json',import.meta.url),'utf8')}:null,
  createElement(tag){
    assert.equal(tag,'canvas');
    created++;
    return createCanvas(1,1);
  }
};
globalThis.fetch=()=>{throw Error('Unexpected network request')};
const measure=createCanvas(1,1).getContext('2d');
const font='Arial, sans-serif';
function line(text,y,bold=false){
  const size=bold?18:11;
  measure.font=(bold?'700 ':'400 ')+size+'px '+font;
  return {type:'text',font,x:45,y,text,bold,size,width:measure.measureText(text).width,color:bold?'#ffffff':'#162748'};
}
const header={type:'rect',x:0,y:0,w:595,h:75,color:'#162748'};
const pages=[
  [header,line('陈小明 · Data Analyst',45,true),line('工作经历',115),
    line('数据分析 (2024–2026) · SQL / Python · 提升 25% & 实验结果',135),
    line('R&D <analytics> + QA \\ team@example.com | café | 🚀',155)],
  [header,line('Education & Projects',45,true),line('项目经历',115),
    line('报告自动化与数据可视化 • Monthly reviews 2026',135)],
];
// Exercise multiple subsets in the middle of a line, including switches back.
for(let i=0;i<11;i++){
  const cjk=Array.from({length:30},(_,n)=>String.fromCodePoint(0x4e00+30*i+n)).join('');
  pages[1].push(line(cjk+' SQL 一二三',170+i*18));
}
const bytes=await resumePdf(pages);
assert.equal(created,1);
assert(bytes instanceof Uint8Array);
const raw=Buffer.from(bytes);
assert(raw.subarray(0,8).toString()==='%PDF-1.4');
const start=raw.indexOf(Buffer.from([255,216,255]));
assert(start>0);
const jpeg=raw.subarray(start,raw.indexOf(Buffer.from([255,217]),start)+2);
const image=await loadImage(jpeg);
assert.equal(image.width,595*3);
assert.equal(image.height,842*3);
const ctx=createCanvas(595,842).getContext('2d');
ctx.drawImage(image,0,0,595,842);
assert(ctx.getImageData(5,10,1,1).data[0]<50);
assert(ctx.getImageData(5,100,1,1).data[0]>250);
assert(ctx.getImageData(45,122,330,17).data.some(byte=>byte<130));
const parsed=await parsePdf(bytes.buffer);
assert.equal(parsed.pages,pages.length);
const expected=pages.map(page=>page.filter(op=>op.type==='text').map(op=>op.text).join('\n')).join('\n\n');
assert.equal(parsed.text,expected);
assert.equal(parsed.warning,'');
await assert.rejects(resumePdf([]),/先填写/);
console.log('Resume PDF passed. Multipage A4, text extraction, multilingual Unicode, page image and offline export.');

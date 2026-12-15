// Node 24 + @napi-rs/canvas after python3 ocr_build.py. No network or
// sample files. Load the real packaged browser worker in an isolated VM.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {recognizeResume} from '../modules/resumeOCR.js';
import {parsePdf} from '../modules/pdf.js';
import {resumePdf} from '../modules/resumePdf.js';

const {DOMMatrix,ImageData,Path2D,createCanvas,loadImage}=createRequire(import.meta.url)('@napi-rs/canvas');
const origin='https://jobwin.test';
let workers=0, closed=0;
const files=[];
function asset(url) {
  const prefix=origin+'/data/ocr/7/';
  assert.ok(url.startsWith(prefix));
  const file=url.slice(prefix.length);
  assert.match(file,/^(worker\.min\.js|tesseract-core-(?:(?:relaxed)?simd-)?lstm\.wasm\.js|(?:chi_sim|eng)\.traineddata\.gz)$/);
  files.push(file);
  return readFileSync(new URL('../dist/data/ocr/7/'+file,import.meta.url));
}
class LocalWorker {
  constructor(url) {
    workers++;
    const context=vm.createContext({
      WorkerGlobalScope:class{},location:new URL(url),console,setTimeout,clearTimeout,
      TextDecoder,TextEncoder,URL,atob,btoa,performance,crypto,
      addEventListener:(type,fn)=>{if (type==='message') this.receive=fn;},
      postMessage:data=>queueMicrotask(()=>this.onmessage?.({data})),
      importScripts:file=>vm.runInContext(asset(file).toString(),context),
      fetch:async file=>new Response(asset(file)),
    });
    vm.runInContext('self=globalThis',context);
    vm.runInContext(asset(url).toString(),context);
  }
  postMessage(data) { this.receive({data}); }
  terminate() { closed++; }
}
Object.assign(globalThis,{
  DOMMatrix,ImageData,Path2D,location:new URL(origin),Worker:LocalWorker,
  document:{
    createElement:tag=>{assert.equal(tag,'canvas');return createCanvas(1,1);},
    baseURI:new URL('../index.html',import.meta.url).href,
    getElementById:id=>id==='pdf-tables'?{textContent:readFileSync(new URL('../vendor/pdfjs/tables.json',import.meta.url),'utf8')}:null,
  },
  createImageBitmap:async blob=>{
    const img=await loadImage(Buffer.from(await blob.arrayBuffer()));
    img.close=()=>{};
    return img;
  },
  fetch:()=>{throw Error('External network request');},
});
const canvas=createCanvas(1100,500);
const ctx=canvas.getContext('2d');
ctx.fillStyle='#fff';ctx.fillRect(0,0,1100,500);
ctx.fillStyle='#000';
ctx.font='44px "Hiragino Sans GB", "Noto Sans CJK SC", sans-serif';
ctx.fillText('工作经历',60,90);
ctx.fillText('数据分析师',60,160);
ctx.font='44px Arial, sans-serif';
ctx.fillText('Senior Data Analyst',60,240);
ctx.fillText('Python and SQL',60,320);
const image=ext=>canvas.toBuffer('image/'+ext);
const png=image('png');
await assert.rejects(recognizeResume(new Uint8Array(30),'png'),/无法读取/);
const large=Buffer.from(png);
large.writeUInt32BE(30000,16);
await assert.rejects(recognizeResume(large,'png'),/图片过大/);
await assert.rejects(recognizeResume(new ArrayBuffer(10*1024*1024+1),'pdf'),/10 MB/);
await assert.rejects(recognizeResume(png,'png',undefined,AbortSignal.abort()),{name:'AbortError'});
assert.equal(workers,0);
const progress=[];
for (const ext of ['png','jpeg','webp']) {
  const result=await recognizeResume(image(ext),ext,msg=>progress.push(msg));
  console.log(ext,JSON.stringify(result.text));
  assert.match(result.text,/Data Analyst/i);
  assert.match(result.text,/工作经历|数据分析/);
  assert.match(result.warning,/核对/);
}
assert.ok(progress.some(text=>text.includes('%')));
assert.ok(files.includes('chi_sim.traineddata.gz') && files.includes('eng.traineddata.gz'));
assert.equal(closed,workers);

// Remove only the first page's hidden, selectable text. Keep its rendered
// image and every cross-reference byte position, as in a mixed scan PDF.
const op=(text,y)=>({x:40,y,text,type:'text',size:20,color:'#000',font:'Arial'});
const native='This native text should stay exactly as originally entered.';
const pdf=await resumePdf([[op('Project Manager',100),op('Product Design',140)],[op(native,100)]]);
const mixed=Buffer.from(pdf);
for(let i=0;i<2;i++) {
  const start=mixed.indexOf('BT 3 Tr ');
  assert.ok(start>0);
  const end=mixed.indexOf(' Tj ET\n',start);
  assert.ok(end>start);
  mixed.fill(32,start,end+6);
}
const plain=await parsePdf(mixed);
assert.equal(plain.text,native);
assert.match(plain.warning,/第 1 页/);
const read=await recognizeResume(mixed,'pdf');
console.log('pdf',JSON.stringify(read));
assert.equal(read.pages,2);
assert.match(read.text,/Project Manager/);
assert.ok(read.text.endsWith('\n\n'+native));
assert.equal(read.text.split(native).length,2);
assert.match(read.warning,/第 1 页使用/);
const count=workers;
const nativeOnly=await resumePdf([[op(native,100)]]);
assert.equal((await recognizeResume(nativeOnly,'pdf')).text,native);
assert.equal(workers,count,'Native PDF should never start OCR');
const many=await resumePdf(Array.from({length:6},()=>[]));
let scans=0;
await assert.rejects(parsePdf(many,undefined,undefined,async()=>{scans++;return 'Scan';}),/最多识别 5/);
assert.equal(scans,5);
await assert.rejects(recognizeResume(png,'jpg'),/图片无法读取/);

// A worker waiting for a download can remain silent indefinitely. Cancellation
// must discard the worker and reject promptly, even before initialization.
const stop=new AbortController();
globalThis.Worker=class {
  constructor(){workers++;}
  postMessage({action}){assert.equal(action,'load');queueMicrotask(()=>stop.abort());}
  terminate(){closed++;}
};
await assert.rejects(recognizeResume(png,'png',undefined,stop.signal),{name:'AbortError'});
globalThis.Worker=class {
  constructor(){workers++;}
  postMessage(){queueMicrotask(()=>this.onerror());}
  terminate(){closed++;}
};
await assert.rejects(recognizeResume(png,'png'),/组件未能加载/);
assert.equal(closed,workers);
console.log('OCR bilingual recognition, mixed PDF, same-origin requests, limits and cancellation passed.');

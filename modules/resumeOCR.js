// Local, opt-in recognition. Only same-origin static assets are requested.
// Source documents, pixels and recognised text stay on the device.
import { parsePdf } from './pdf.js';

const BAD_IMAGE = '图片无法读取，请选择清晰的 PNG、JPG 或 WebP 静态图片。';
const LOAD_ERROR = '本机文字识别组件未能加载，请联网刷新正式站后重试，或直接粘贴文字。';
const MAX_PIXELS = 20000000;

function checkDimensions(w,h) {
  if (!w || !h) throw new Error(BAD_IMAGE);
  if (w*h > MAX_PIXELS || Math.max(w,h)>10000) {
    throw new Error('图片过大，请缩小到 2000 万像素以内，长边不超过 10000 像素。');
  }
}

// Check declared dimensions before asking the browser to allocate a bitmap.
// Also verify the decoded dimensions in case the file header was inconsistent.
function imageType(bytes,ext) {
  if (bytes.length<26) throw new Error(BAD_IMAGE);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = offset => String.fromCharCode(...bytes.subarray(offset,offset+4));
  if (ext==='png' && view.getUint32(0)===0x89504e47 && view.getUint32(4)===0x0d0a1a0a && tag(12)==='IHDR') {
    checkDimensions(view.getUint32(16),view.getUint32(20));
    return 'image/png';
  }
  if ((ext==='jpg'||ext==='jpeg') && view.getUint16(0)===0xffd8) {
    let i=2;
    while (i+9<bytes.length && bytes[i++]===255) {
      while (bytes[i]===255) i++;
      const marker = bytes[i++];
      if (i+7>bytes.length || marker===0xda || marker===0xd9) break;
      const length = view.getUint16(i);
      if (length<2 || i+length>bytes.length) break;
      if (marker>=0xc0 && marker<=0xcf && ![0xc4,0xc8,0xcc].includes(marker)) {
        checkDimensions(view.getUint16(i+5),view.getUint16(i+3));
        return 'image/jpeg';
      }
      i+=length;
    }
  }
  if (ext==='webp' && tag(0)==='RIFF' && tag(8)==='WEBP') {
    if (tag(12)==='VP8L' && bytes[20]===0x2f) {
      const size=view.getUint32(21,true);
      checkDimensions((size&16383)+1,((size>>>14)&16383)+1);
    } else if (tag(12)==='VP8 ' && bytes.length>=30) {
      checkDimensions(view.getUint16(26,true)&16383,view.getUint16(28,true)&16383);
    } else if (tag(12)==='VP8X' && bytes.length>=30 && !(bytes[20]&2)) {
      const size = i => view.getUint16(i,true)+bytes[i+2]*65536+1;
      checkDimensions(size(24),size(27));
    } else throw new Error(BAD_IMAGE);
    return 'image/webp';
  }
  throw new Error(BAD_IMAGE);
}

// Keep the active page below 4 MP, even on narrow mobile devices. Render on
// white at roughly 200 dpi for a normal A4 page, not at screen resolution.
function scaleFor(width,height,maxScale) {
  if (!(width>0 && height>0 && Number.isFinite(width*height))) throw new Error(BAD_IMAGE);
  return Math.min(maxScale,Math.sqrt(4000000/(width*height)),2800/Math.max(width,height));
}

function canvasFor(width,height) {
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.floor(width));
  canvas.height=Math.max(1,Math.floor(height));
  const ctx=canvas.getContext('2d',{alpha:false});
  if (!ctx) throw new Error('浏览器内存不足，请缩小图片或粘贴文字。');
  ctx.fillStyle='#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  return ctx;
}

async function imageCanvas(bytes,ext,signal) {
  const type=imageType(bytes,ext);
  const blob=new Blob([bytes],{type});
  let bitmap,url;
  try {
    try {
      if (typeof createImageBitmap==='function') bitmap=await createImageBitmap(blob);
      else {
        bitmap=new Image();
        bitmap.src=url=URL.createObjectURL(blob);
        await bitmap.decode();
      }
    } catch {
      throw new Error(BAD_IMAGE);
    }
    signal.throwIfAborted();
    const {width,height}=bitmap;
    checkDimensions(width,height);
    const scale=scaleFor(width,height,2);
    const ctx=canvasFor(width*scale,height*scale);
    ctx.drawImage(bitmap,0,0,ctx.canvas.width,ctx.canvas.height);
    return ctx.canvas;
  } finally {
    bitmap?.close?.();
    if (url) URL.revokeObjectURL(url);
  }
}

async function pageCanvas(page,signal) {
  const {width,height}=page.getViewport({scale:1});
  const viewport=page.getViewport({scale:scaleFor(width,height,3)});
  const ctx=canvasFor(viewport.width,viewport.height);
  const task=page.render({canvasContext:ctx,viewport,background:'#fff'});
  const stop=()=>task.cancel();
  signal.addEventListener('abort',stop,{once:true});
  try {
    await task.promise;
    return ctx.canvas;
  } catch {
    signal.throwIfAborted();
    throw new Error('无法读取扫描页，请把该页另存为图片再导入。');
  } finally {
    signal.removeEventListener('abort',stop);
  }
}

async function toPng(canvas) {
  try {
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if (!blob) throw new Error(BAD_IMAGE);
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    canvas.width=canvas.height=1;
  }
}

// Use the pinned Tesseract.js 7 worker protocol directly. This gives us a
// handle we can terminate even during WASM/model download, before init returns.
// Only one request is in flight at a time and the worker dies with this file.
function localEngine(signal,report) {
  if (!/^https?:$/.test(location.protocol) || typeof Worker==='undefined' || typeof WebAssembly==='undefined') {
    throw new Error('请使用新版浏览器打开正式站进行本机文字识别，或直接粘贴文字。');
  }
  const root=new URL('/data/ocr/7/',location.origin).href;
  const langs='chi_sim+eng';
  let worker;
  try { worker=new Worker(root+'worker.min.js'); }
  catch { throw new Error(LOAD_ERROR); }
  let sequence=0;
  function request(action,payload,progress) {
    signal.throwIfAborted();
    const jobId=String(++sequence);
    let stop;
    return new Promise((resolve,reject)=>{
      const fail=()=>reject(new Error(action==='recognize'
        ? '识别失败，请使用清晰、正向的图片或粘贴文字。' : LOAD_ERROR));
      stop=()=>reject(signal.reason);
      signal.addEventListener('abort',stop,{once:true});
      worker.onerror=worker.onmessageerror=fail;
      worker.onmessage=({data:msg})=>{
        if (msg.jobId!==jobId || signal.aborted) return;
        if (msg.status==='resolve') resolve(msg.data);
        else if (msg.status==='reject') fail();
        else if (msg.status==='progress') progress?.(msg.data.progress);
      };
      worker.postMessage({workerId:'resume',jobId,action,payload},payload.image?[payload.image.buffer]:[]);
    }).finally(()=>{
      signal.removeEventListener('abort',stop);
      worker.onmessage=worker.onerror=worker.onmessageerror=null;
    });
  }
  return {
    async start() {
      report('正在加载本机识别引擎…');
      await request('load',{options:{lstmOnly:true,corePath:root}});
      report('正在加载简体中文和英文识别包…');
      await request('loadLanguage',{langs,options:{lstmOnly:true,langPath:root,gzip:true,cacheMethod:'none'}});
      await request('initialize',{langs,oem:1,config:{}});
    },
    async read(image,page) {
      const show=value=>report('正在本机识别'+page+' · '+Math.min(100,Math.round(value*100))+'%');
      show(0);
      const result=await request('recognize',{
        image,options:{tessedit_pageseg_mode:'3',user_defined_dpi:'200',rotateAuto:true},output:{text:true},
      },show);
      return result.text.replace(/[ \t]+$/gm,'').replace(/(\p{Script=Han})[ \t]+(?=\p{Script=Han})/gu,'$1')
        .replace(/\n{3,}/g,'\n\n').trim();
    },
    close() { worker.terminate(); },
  };
}

export async function recognizeResume(buffer,ext,onProgress=()=>{},signal) {
  signal?.throwIfAborted();
  if (buffer.byteLength>10*1024*1024) throw new Error('文件超过 10 MB，请压缩后重试。');
  ext=ext.toLowerCase().replace(/^\./,'');
  const controller=new AbortController();
  const active=controller.signal;
  const abort=()=>controller.abort(signal.reason);
  signal?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(()=>controller.abort(new Error('识别超时，请拆分文件或粘贴文字。')),180000);
  const report=msg=>{ if (!active.aborted) onProgress(msg); };
  let engine;
  async function scan(canvas,page) {
    const image=await toPng(canvas);
    active.throwIfAborted();
    if (!engine) {
      engine=localEngine(active,report);
      await engine.start();
    }
    return engine.read(image,page);
  }
  async function read() {
    if (ext==='pdf') {
      return parsePdf(buffer,(i,n)=>report('正在检查第 '+i+' / '+n+' 页…'),active,async(page,i,n)=>{
        active.throwIfAborted();
        return scan(await pageCanvas(page,active),'第 '+i+' / '+n+' 页');
      });
    }
    report('正在本机读取图片…');
    const text=await scan(await imageCanvas(new Uint8Array(buffer),ext,active),'图片');
    if (!/[\p{N}\p{L}]/u.test(text)) throw new Error('图片没有识别出文字，请使用清晰、正向的图片，或粘贴文字。');
    return {text,pages:1,warning:'本机文字识别可能有误，请核对姓名、联系方式、日期和数字。'};
  }
  // Native image decode and canvas encoding cannot be interrupted. Let the UI
  // cancel immediately and release any late image after it finishes decoding.
  const cancelled=new Promise((_,reject)=>{
    active.addEventListener('abort',()=>reject(active.reason),{once:true});
  });
  try {
    return await Promise.race([read(),cancelled]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
    controller.abort();
    engine?.close();
  }
}

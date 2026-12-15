// Use JobWin's verified static copies of Mozilla model assets.
// Files are checksummed even on cache hits. Never cache the input or the result.
const cacheName='jobwin-language-models-v1';
async function binary(file,cache,signal,progress){
  const {hash,size}=file;
  if(!/^[a-f0-9]{64}$/.test(hash))throw Error('模型来源无效。');
  const origin=location.protocol==='file:'?'https://www.jobwinglobal.com':location.origin;
  const url=origin+'/data/resume/'+hash+'.pack';
  const valid=async data=>{
    if(data.byteLength!==size)return false;
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',data));
    return [...digest].map(b=>b.toString(16).padStart(2,'0')).join('')===hash;
  };
  let hit;
  try{hit=await cache?.match(url);}catch{}
  if(hit){
    const data=await hit.arrayBuffer();
    if(await valid(data)){progress(size);return data;}
    try{await cache.delete(url);}catch{}
  }
  signal.throwIfAborted();
  const response=await fetch(url,{signal,credentials:'omit',referrerPolicy:'no-referrer',mode:'cors',redirect:'error'});
  if(!response.ok)throw Error('语言包下载失败（'+response.status+'）。请切换翻译方式或稍后重试。');
  let data;
  if(response.body){
    const rd=response.body.pipeThrough(new DecompressionStream('gzip'),{signal}).getReader(),out=new Uint8Array(size);
    let offset=0;
    for(;;){
      const {value,done}=await rd.read();
      if(done)break;
      if(offset+value.length>size){await rd.cancel();throw Error('语言包长度不符。');}
      out.set(value,offset);offset+=value.length;progress(offset);
    }
    if(offset!==size)throw Error('语言包未完整下载，请重试。');
    data=out.buffer;
  }else throw Error('语言包内容为空，请稍后重试。');
  if(!await valid(data))throw Error('语言包校验失败，请重新下载。');
  try{if(cache)await cache.put(url,new Response(data));}catch{ /* In private browsing the pack is memory-only. */ }
  return data;
}
async function bundled(signal){
  const source=document.getElementById('resume-worker')?.textContent;
  const manifest=document.getElementById('resume-packs')?.textContent;
  if(source&&manifest)return {source,manifest:JSON.parse(manifest)};
  const load=async path=>{
    const r=await fetch(path,{signal,credentials:'omit'});
    if(!r.ok)throw Error('无法加载本机翻译程序。');
    return r.text();
  };
  const [loader,worker,metadata]=await Promise.all(['vendor/bergamot/bergamot-translator.js','modules/resumeWorker.js','vendor/bergamot/models.json'].map(load));
  return {source:loader+'\n'+worker,manifest:JSON.parse(metadata)};
}
export async function resumeEngine(source,signal,progress=()=>{}){
  if(!globalThis.Worker||!globalThis.WebAssembly||!globalThis.crypto?.subtle)throw Error('此浏览器无法运行本机翻译，请使用新版浏览器。');
  if(!globalThis.DecompressionStream)throw Error('此浏览器无法解压语言包，请更新浏览器或选择免下载模式。');
  const controller=new AbortController();
  let worker,cache,seq=0;
  const waiting=new Map();
  function stop(error=new DOMException('Cancelled','AbortError')){
    controller.abort();
    worker?.terminate();
    signal.removeEventListener('abort',cancel);
    for(const entry of waiting.values()){clearTimeout(entry.timer);entry.reject(error);}
    waiting.clear();
  }
  const cancel=()=>stop();
  signal.throwIfAborted();
  signal.addEventListener('abort',cancel,{once:true});
  const request=(data,transfer=[])=>new Promise((resolve,reject)=>{
    controller.signal.throwIfAborted();
    const id=++seq;
    const timer=setTimeout(()=>stop(Error('设备处理超时，请缩短输入或关闭其他页面后重试。')),45000);
    waiting.set(id,{resolve,reject,timer});
    worker.postMessage({...data,id},transfer);
  });
  try{
    const {source:script,manifest}=await bundled(controller.signal);
    const files={};
    const parts=Object.entries(manifest).filter(([k])=>k.includes(source==='zh'?'.zhen.':'.enzh.')||k.endsWith('.wasm'));
    const total=parts.reduce((sum,[,f])=>sum+f.size,0);
    let offset=0;
    try{cache=await globalThis.caches?.open(cacheName);}catch{}
    for(const [name,file] of parts){
      controller.signal.throwIfAborted();
      files[name]=await binary(file,cache,controller.signal,n=>progress((offset+n)/total));
      offset+=file.size;
      progress(offset/total);
    }
    controller.signal.throwIfAborted();
    const uri=URL.createObjectURL(new Blob([script],{type:'text/javascript'}));
    try{worker=new Worker(uri);}finally{URL.revokeObjectURL(uri);}
    worker.onmessage=({data})=>{
      const item=waiting.get(data.id);
      if(!item)return;
      waiting.delete(data.id);clearTimeout(item.timer);
      if(data.error)item.reject(Error('本机翻译失败，请检查设备可用内存。'));
      else item.resolve(data.text||'');
    };
    worker.onerror=()=>stop(Error('设备无法加载翻译模型，请使用新版浏览器。'));
    await request({files,source},Object.values(files));
    return {translate:text=>request({text}),destroy:cancel};
  }catch(error){
    stop();
    if(error.name==='AbortError'||/[\u4e00-\u9fff]/.test(error.message))throw error;
    throw Error('本地翻译模型加载失败，请检查网络或设备内存后重试。');
  }
}

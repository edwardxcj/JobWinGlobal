// No network. The optional argument names a local directory of the checksummed
// Mozilla assets, to exercise the real worker and both language directions.
import fs from 'node:fs';
import vm from 'node:vm';
import {gzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {resumeEngine} from '../modules/resumeEngine.js';
const packs=JSON.parse(fs.readFileSync('vendor/bergamot/models.json'));
globalThis.location=new URL('https://jobwin.invalid/');
const script=fs.readFileSync('vendor/bergamot/bergamot-translator.js','utf8')+'\n'+fs.readFileSync('modules/resumeWorker.js','utf8');
globalThis.document={getElementById:id=>({textContent:id==='resume-worker'?script:JSON.stringify(packs)})};
let destroyed=0;
globalThis.Worker=class{
  constructor(){
    this.api={location:{href:'blob:https://jobwin.invalid/'},postMessage:data=>queueMicrotask(()=>this.onmessage?.({data}))};
    const box=vm.createContext({WebAssembly,URL,performance,TextEncoder,TextDecoder,importScripts(){},self:this.api});
    vm.runInContext(script,box);
  }
  postMessage(data){this.api.onmessage({data});}
  terminate(){destroyed++;}
};
const bad=new AbortController();
bad.abort();
await assert.rejects(resumeEngine('zh',bad.signal),e=>e.name==='AbortError');
globalThis.fetch=async()=>new Response(gzipSync(new Uint8Array(10)));
await assert.rejects(resumeEngine('en',new AbortController().signal),/下载|校验/);
assert.equal(destroyed,0);
if(process.argv[2]){
  const cache=new Map();
  globalThis.caches={open:async()=>({match:async url=>cache.get(url)?.clone(),put:async (url,response)=>cache.set(url,response)})};
  const calls=[];
  globalThis.fetch=async(url,options)=>{
    calls.push(url);assert.equal(options.credentials,'omit');assert.equal(options.referrerPolicy,'no-referrer');
    const file=Object.keys(packs).find(n=>url===location.origin+'/data/resume/'+packs[n].hash+'.pack');
    assert(file);
    return new Response(gzipSync(fs.readFileSync(process.argv[2]+'/'+file)));
  };
  for(const dir of ['en','zh','zh']){
    const ctrl=new AbortController();
    const engine=await resumeEngine(dir,ctrl.signal);
    for(const s of dir==='zh'?['软件工程师','每周使用 SQL 分析销售数据。']:['Software Engineer','Reduced delivery time by 20%.']){
      const output=await engine.translate(s);
      console.log(s,'→',output);
      assert(dir==='zh'?/[a-zA-Z]/.test(output)&&!/[一-龥]/.test(output):/[一-龥]/.test(output));
    }
    engine.destroy();
  }
  assert.equal(destroyed,3);assert.equal(calls.length,Object.keys(packs).length);
}
console.log('Model verification, cancellation and optional local translation passed.');

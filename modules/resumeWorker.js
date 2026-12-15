// Runs after the vendored Mozilla loader in an isolated, short-lived classic worker.
// All model buffers are transferred from the page after hash verification.
const config = [
  'beam-size: 1','normalize: 1.0','word-penalty: 0','max-length-break: 128',
  'mini-batch-words: 512','workspace: 64','max-length-factor: 2.0',
  'skip-cost: true','cpu-threads: 0','quiet: true','quiet-translation: true',
  'gemm-precision: int8shiftAlphaAll','alignment: soft','',
].join('\n');
let runtime,model,service;
async function initialize({files,source}){
  const wasmBinary=new Uint8Array(files['bergamot-translator.wasm']);
  await new Promise((resolve,reject)=>{
    runtime=loadBergamot({wasmBinary,INITIAL_MEMORY:41943040,print(){},printErr(){},
      onRuntimeInitialized:resolve,onAbort:()=>reject(Error('WASM'))});
  });
  function aligned(name){
    const data=files[name];
    const block=new runtime.AlignedMemory(data.byteLength,name.startsWith('model.')?256:64);
    block.getByteArrayView().set(new Uint8Array(data));
    delete files[name];
    return block;
  }
  const zh=source==='zh',pair=zh?'zhen':'enzh';
  const vocabulary=new runtime.AlignedMemoryList();
  for(const name of zh?['vocab.zhen.spm']:['srcvocab.enzh.spm','trgvocab.enzh.spm'])vocabulary.push_back(aligned(name));
  model=new runtime.TranslationModel(zh?'zh-Hans':'en',zh?'en':'zh-Hans',config,
    aligned('model.'+pair+'.intgemm.alphas.bin'),aligned('lex.50.50.'+pair+'.s2t.bin'),vocabulary,null);
  service=new runtime.BlockingService({cacheSize:0});
}
function translate(text){
  const messages=new runtime.VectorString(),options=new runtime.VectorResponseOptions();
  let responses,item;
  try{
    messages.push_back(text);
    options.push_back({qualityScores:false,alignment:true,html:false});
    responses=service.translate(model,messages,options);
    item=responses.get(0);
    return item.getTranslatedText();
  }finally{
    item?.delete?.();
    responses?.delete();messages.delete();options.delete();
  }
}
self.onmessage=async({data})=>{
  try{
    if(data.files){await initialize(data);self.postMessage({id:data.id,ready:true});}
    else self.postMessage({id:data.id,text:translate(data.text)});
  }catch{self.postMessage({id:data.id,error:true});}
};

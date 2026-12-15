// All account / model responses are synthetic. No outbound requests.
import assert from 'node:assert/strict';
import polish,{config} from '../netlify/functions/resume-gpt.mjs';

const origin='https://www.jobwinglobal.com';
const cookie='__Host-jobwin='+'a'.repeat(64);
const status={action:'status'};
const request={action:'polish',text:'协助分析了 20 个门店的客流。',role:'数据分析师',jd:'分析客流',mode:'concise',consent:true};
const suggestion={rewrite:'协助分析 20 个门店的客流。',reason:'删去多余助词。',question:'这份分析支持了什么决定？'};
const ctx={geo:{country:{code:'AU'}}};
const output=edit=>({status:'completed',output:[
  {type:'reasoning'},
  {type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify(edit)}]},
]});
const env=process.env;
// This test runs in its own process and never reads real credentials.
for (const key of ['OPENAI_API_KEY','JOBWIN_GPT_ENABLED','JOBWIN_GPT_MODEL','JOBWIN_GPT_COUNTRIES']) delete env[key];
const accountCalls=[],modelCalls=[];
let profile={owner:'private-account',verified:true,data:{resumeDraft:{text:'private-file'}}};
let provider=()=>Response.json(output(suggestion));
let login=()=>Response.json(profile);
globalThis.fetch=async (url,init)=>{
  if (url==='https://jobwin-global.edwardxcj.chatgpt.site/api/me') {
    accountCalls.push({...init,body:new TextDecoder().decode(init.body)});
    return login();
  }
  modelCalls.push({url,...init});
  return provider();
};
async function send(data,code=200,{path=config.path,method='POST',headers={},geo=ctx,signal}={}) {
  const req=new Request(origin+path,{method,signal,headers:{
    origin,cookie:cookie+'; irrelevant=private','content-type':'application/json',...headers,
  },body:typeof data==='string'?data:JSON.stringify(data)});
  const res=await polish(req,geo);
  const result=await res.json();
  assert.equal(res.status,code,JSON.stringify(result));
  assert.match(res.headers.get('cache-control'),/no-store/);
  assert.equal(res.headers.get('set-cookie'),null);
  if(code!==200) {
    assert.deepEqual(Object.keys(result),['error']);
    assert.match(result.error,/[\u4e00-\u9fff]/);
    assert.doesNotMatch(result.error,/private|mock-key|客流/);
  }
  return result;
}
const available=async(opts)=> (await send(status,200,opts)).available;
assert.equal(config.path,'/resume-gpt');
assert.deepEqual(config.rateLimit,{action:'rate_limit',aggregateBy:['ip','domain'],windowSize:60,windowLimit:8});
assert.equal(await available(),false);
await send(request,503);
env.OPENAI_API_KEY='mock-key';
env.JOBWIN_GPT_MODEL='mock-model';
assert.equal(await available(),false);
env.JOBWIN_GPT_ENABLED='1';
for(const name of ['OPENAI_API_KEY','JOBWIN_GPT_MODEL']) {
  const value=env[name];
  delete env[name];
  await send(request,503);
  env[name]=value;
}
for (const geo of [null,{}, {geo:{country:{code:'CN'}}},{geo:{country:{code:'XX'}}}]) {
  const opts={geo,headers:{'x-country':'AU'}};
  assert.equal(await available(opts),false);
  await send(request,503,opts);
}
env.JOBWIN_GPT_COUNTRIES='NZ,CN';
assert.equal(await available(),false);
assert.equal(await available({geo:{geo:{country:{code:'CN'}}}}),false);
env.JOBWIN_GPT_COUNTRIES='au, NZ';
await send(request,404,{path:'/.netlify/functions/resume-gpt'});
await send(request,404,{path:config.path+'?query=abc'});
await send(request,403,{method:'PUT'});
await send(request,403,{headers:{origin:'https://example.com'}});
await send(request,403,{headers:{'content-type':'text/plain'}});
await send(request,413,{headers:{'content-length':'50000'}});
await send('一'.repeat(6000),413);
for (const bad of ['{',null,[],{...status,text:'extra'}]) await send(bad,400);
for (const change of [
  {text:''},{text:' '.repeat(30)},{text:'abc\0'},{text:'a'.repeat(1601)},{text:null},
  {role:'x'.repeat(101)},{jd:'a'.repeat(1801)},{mode:'__proto__'},{mode:['clear']},
  {profile:{}},{contact:{email:'private@example.org'}},{role:'私有@example.org'},
  {jd:'联系 +61 400 000 000'},{text:'电话：13000000000'},{text:'https://example.org'},
  {role:'站点 www.example.org'},{text:'身份证：123456789012345678'},
]) await send({...request,...change},400);
for (const consent of ['true',false,1]) await send({...request,consent},403);
await send(request,403,{headers:{cookie:''}});
assert.equal(accountCalls.length,0);
assert.equal(await available(),true);
assert.equal(accountCalls.at(-1).headers.Cookie,cookie);
assert.equal(accountCalls.at(-1).body,'{}');
for (const value of [{},{owner:'guest',verified:false},{verified:true},{owner:'guest',verified:'true'}]) {
  login=()=>Response.json(value);
  assert.equal(await available(),false);
  await send(request,403);
}
login=()=>{throw Error('private');};
assert.equal(await available(),false);
await send(request,503);
login=()=>Response.json(profile);
await send(request,502,{signal:AbortSignal.abort()});
assert.equal(modelCalls.length,0);
for (const mode of ['clear','concise','bullets']) {
  assert.deepEqual(await send({...request,mode}),suggestion);
  const call=modelCalls.at(-1);
  assert.equal(call.url,'https://api.openai.com/v1/responses');
  assert.equal(call.method,'POST');
  assert.equal(call.redirect,'error');
  assert.equal(call.headers.Authorization,'Bearer mock-key');
  assert.ok(call.signal instanceof AbortSignal);
  assert.doesNotMatch(JSON.stringify(call),/private|jobwin|aaaaaaa/i);
  const out=JSON.parse(call.body);
  assert.deepEqual(JSON.parse(out.input),{text:request.text,role:request.role,jd:request.jd});
  assert.equal(out.model,'mock-model');
  assert.equal(out.store,false);
  assert.equal(out.tools,undefined);
  assert.equal(out.max_output_tokens,1800);
  assert.equal(out.text.format.strict,true);
  assert.equal(out.text.format.schema.additionalProperties,false);
}
const dated='2023-02 - 2024-08 参与客户调研';
provider=()=>Response.json(output({...suggestion,rewrite:dated}));
assert.equal((await send({...request,text:dated})).rewrite,dated);
for (const response of [
  {status:'incomplete',output:output(suggestion).output},
  {status:'completed',output:[{type:'message',role:'assistant',content:[{type:'refusal'}]}]},
  output({...suggestion,unknown:1}),output({...suggestion,reason:null}),output({...suggestion,rewrite:' '}),
  output({...suggestion,rewrite:'private@example.org'}),output({...suggestion,rewrite:'z'.repeat(2801)}),
]) {
  provider=()=>Response.json(response);
  await send(request,502);
}
provider=()=>Response.json({error:'private'},{status:429});
await send(request,429);
provider=()=>new Response('private');
await send(request,502);
provider=()=>{throw Error('private');};
await send(request,502);
assert.ok(accountCalls.every(call=>call.body==='{}' && !JSON.stringify(call).includes('客流')));
console.log('Resume GPT passed. Opt-in, region, authentication, input limits, privacy, provider contract and failures verified with mocks.');

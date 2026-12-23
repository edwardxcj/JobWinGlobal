// No requests leave this process. Exercise the real route, account proxy,
// form reader, answer validation, request construction and receipt handling.
import assert from 'node:assert/strict';
import {Buffer} from 'node:buffer';
const realFetch=globalThis.fetch,realNetlify=globalThis.Netlify;
const site='https://www.jobwinglobal.com',path='/jobs/apply/acommerce/73122';
const upstream='https://boards-api.greenhouse.io/v1/boards/acommerce/jobs/73122';
const me='https://jobwin-global.edwardxcj.chatgpt.site/api/me';
const owner='sample-account',cookie='__Host-jobwin='+'a'.repeat(64);
const token='local-fixture-only',job='acommerce-73122';
const fakePDF=content=>Buffer.from('%PDF-1.4\n% Local test fixture\n'+content+'\n'+' '.repeat(110)+'\n%%EOF\n').toString('base64');
const pdf=fakePDF('Example');
const field=(name,type='input_text',values=[])=>({name,type,values});
const question=(name,...fields)=>({label:name,required:true,fields:fields.length?fields:[field(name)]});
const posting={id:73122,title:'Example analyst',company_name:'Example employer',internal_job_id:234,
  updated_at:'2025-01-01T00:00:00Z',content:'Test posting',questions:[
    question('first_name'),question('last_name'),question('email'),
    question('Resume',field('resume','input_file'),field('resume_text','textarea')),
    question('Available?',field('question_10','multi_value_single_select',[{label:'Yes',value:1},{label:'No',value:0}])),
    question('Skills',field('question_11[]','multi_value_multi_select',[{label:'SQL',value:10},{label:'Excel',value:20}])),
  ]};
const answers={first_name:'Sample',last_name:'Applicant',email:'test@example.org',question_10:'0',question_11:['20','10']};
const validUser={owner,verified:true,data:{applications:[]}};
const records=new Map(),network=[],failures=[];
const storage={
  async set(key,value,opts){
    if(opts?.onlyIfNew!==true)failures.push('Expected atomic claim');
    if(records.has(key))return {modified:false};
    records.set(key,value);return {modified:true};
  },
  async setJSON(key,value,opts){return storage.set(key,value,opts);},
  async get(key){return records.get(key)??null;},
  async delete(key){records.delete(key);},
};
let formResponse=()=>Response.json(posting);
let applicationResponse=()=>Response.json({success:true});
let identity=()=>Response.json(validUser);
const requests=method=>network.filter(item=>item.url===upstream&&item.method===method);
const request=(method='GET',data,options={})=>{
  const {origin=site,route=path,headers={}}=options;
  return new Request(origin+route,{method,headers:{
    origin,cookie,'content-type':'application/json',...headers
  },body:data===undefined?undefined:typeof data==='string'?data:JSON.stringify(data)});
};
async function expect(result,status,code){
  const response=await result;
  const raw=await response.text();
  assert.equal(response.status,status,raw.slice(0,130));
  assert.match(response.headers.get('cache-control'),/no-store/);
  for(const value of [token,cookie,owner,pdf,answers.email,'private upstream failure'])assert(!raw.includes(value));
  const body=JSON.parse(raw);
  if(code)assert.equal(body.code,code);
  if(status!==200)assert.notEqual(body.status,'accepted');
  return body;
}

try{
  globalThis.Netlify={env:{get(){return undefined;}}};
  globalThis.fetch=async(url,init={})=>{
    const item={url:String(url),method:init.method||'GET',headers:new Headers(init.headers),init};
    network.push(item);
    if(item.url===upstream+'?questions=true'&&item.method==='GET')return formResponse();
    if(item.url===me&&item.method==='POST')return identity();
    if(item.url===upstream&&item.method==='POST')return applicationResponse();
    failures.push('Unexpected request to '+item.url);
    throw Error('Network disabled');
  };
  const {default:production,applicationHandler}=await import('../netlify/functions/job-application.mjs');
  const enabled=applicationHandler({secret:board=>board==='acommerce'?token:null,markers:()=>storage});
  const submit=(data,opts)=>enabled(request('POST',data,opts));
  const off=await expect(production(request()),200);
  assert.equal(off.enabled,false);
  const preview=await expect(enabled(request()),200);
  assert.equal(preview.enabled,true);assert.equal(preview.blocked,false);
  assert.equal(preview.id,String(posting.id));
  const application={confirm:true,owner,job,revision:preview.revision,answers,pdf};
  assert.equal(off.revision,preview.revision);
  await expect(production(request('POST',application)),403,'disabled');
  for(const route of [path+'?dest=other','/jobs/apply/tencent/73122','/jobs/apply/unknown/73122',
    '/jobs/apply/acommerce/0','/jobs/apply/acommerce/9007199254740992',path+'/extra']){
    await expect(enabled(request('GET',undefined,{route})),404,'unknown');
  }
  await expect(enabled(request('PUT')),405,'method');
  assert.equal((await expect(enabled(request('GET',undefined,{origin:'https://preview.example.org'})),200)).enabled,false);
  await expect(submit(application,{origin:'https://preview.example.org'}),403,'disabled');
  await expect(submit(application,{headers:{origin:'https://other.example.org'}}),403,'disabled');
  await expect(submit(application,{headers:{'content-type':'text/plain'}}),403,'disabled');
  await expect(submit(application,{headers:{cookie:''}}),401,'signin');
  await expect(submit(application,{headers:{'content-length':'5000000'}}),413,'size');
  await expect(submit(application,{route:'/jobs/apply/gitlab/73122'}),403,'disabled');
  assert.equal(network.filter(item=>item.url===me).length,0);
  for(const user of [{},{verified:true},{owner,verified:false},{owner,verified:'false'}]){
    identity=()=>Response.json(user);
    await expect(submit(application),403,'verify');
  }
  identity=()=>Response.json({},{status:503});
  await expect(submit(application),503,'session');
  identity=()=>Response.json({...validUser,data:{applications:[{id:job,status:'已申请'}]}});
  await expect(submit(application),409,'recorded');
  identity=()=>Response.json(validUser);
  await expect(submit('{'),400,'invalid');
  await expect(submit(' '.repeat(4050001)),413,'size');
  for(const props of [{owner:'someone-else'},{confirm:false},{confirm:'true'},{job:'other-73122'},
    {pdf:'bad'},{pdf:fakePDF('/JavaScript')},{pdf:fakePDF('/EmbeddedFile')},{pdf:fakePDF('/OpenAction')},
    {pdf:Buffer.from('A'.repeat(150)).toString('base64')}]){
    await expect(submit({...application,...props}),400,'invalid');
  }
  await expect(submit({...application,revision:'outdated'}),409,'changed');
  for(const props of [{first_name:''},{email:'wrong'},{question_10:'2'},{question_11:['10','10']},
    {resume_url:'https://example.org'},{resume_content:'untrusted'},{question_99:'not in form'},
    {data_compliance:{gdpr_consent_given:true}},{applicant_ip:'untrusted'}]){
    await expect(submit({...application,answers:{...answers,...props}}),422,'answers');
  }
  for(const props of [{closed:true},{expired:true},{active:false},{internal_job_id:null},{id:1},
    {application_deadline:'2020-01-01T00:00:00Z'}]){
    formResponse=()=>Response.json({...posting,...props});
    await expect(enabled(request()),410,'closed');
    await expect(submit(application),410,'closed');
  }
  for(const status of [404,410]){
    formResponse=()=>new Response(null,{status});
    await expect(submit(application),410,'closed');
  }
  formResponse=()=>new Response(null,{status:503});
  await expect(submit(application),503,'unavailable');
  for(const props of [{include_ai_disclaimer:true},{compliance:[{type:'eeoc'}]},
    {location_questions:[{}]},{data_compliance:[{type:'gdpr',requires_processing_consent:true}]}]){
    formResponse=()=>Response.json({...posting,...props});
    const restricted=await expect(enabled(request()),200);
    assert.equal(restricted.enabled,false);assert.equal(restricted.blocked,true);
    await expect(submit({...application,revision:restricted.revision}),409,'changed');
  }
  formResponse=()=>Response.json({...posting,content:'Updated since preview'});
  await expect(submit(application),409,'changed');
  formResponse=()=>Response.json(posting);
  const noStore=applicationHandler({secret:()=>token,markers(){throw Error('offline');},
    identify:async()=>({owner,records:[]})});
  await expect(noStore(request('POST',application)),503,'lock');
  assert.equal(records.size,0);assert.equal(requests('POST').length,0);

  // Pause the first HTTP response until a second request has been rejected.
  let start,release;
  const pending=new Promise(resolve=>{start=resolve;});
  const pause=new Promise(resolve=>{release=resolve;});
  applicationResponse=async()=>{start();await pause;return Response.json({success:true},{status:201});};
  identity=()=>Response.json({...validUser,data:{applications:[{id:job,status:'准备投递'}]}});
  const first=submit(application,{headers:{cookie:'other=opaque; '+cookie}});
  await Promise.race([pending,first.then(r=>assert.fail('No upstream request: '+r.status))]);
  const second=await expect(submit(application),409,'unconfirmed');
  assert(!second.prior);
  release();
  const accepted=await expect(first,200);
  assert.equal(accepted.status,'accepted');assert(accepted.time>0);
  const existing=await expect(submit(application),200);
  assert.equal(existing.prior,true);assert.equal(existing.time,accepted.time);
  assert.equal(requests('POST').length,1);
  const sent=requests('POST')[0];
  assert.equal(sent.init.redirect,'error');assert.equal(sent.init.credentials,'omit');
  assert.equal(sent.headers.get('authorization'),'Basic '+Buffer.from(token+':').toString('base64'));
  assert.equal(sent.headers.get('content-type'),'application/json');
  assert.equal(sent.headers.get('cookie'),null);
  assert.deepEqual(JSON.parse(sent.init.body),{
    ...answers,question_10:0,question_11:[20,10],resume_content:pdf,resume_content_filename:'Resume.pdf',
  });
  for(const [k,value] of records){
    assert.match(k,/^(attempt|accepted)\/[a-f0-9]{64}$/);
    if(k.startsWith('accepted/'))assert.deepEqual(value,{time:accepted.time});
    else assert.equal(value,'1');
  }
  const other=applicationHandler({secret:()=>token,identify:async()=>({owner:'other',records:[]}),markers:()=>storage});
  const separate=await expect(other(request('POST',{...application,owner:'other'})),200);
  assert(!separate.prior);assert.equal(requests('POST').length,2);

  // A definitive rejection permits a fresh action. Never retry by itself.
  for(const code of [400,401,403,404,410,422,429]){
    records.clear();
    applicationResponse=()=>Response.json({error:'private upstream failure'},{status:code});
    const count=requests('POST').length;
    await expect(submit(application),422,'rejected');
    assert.equal(requests('POST').length,count+1);assert.equal(records.size,0);
  }
  // Ambiguous results retain the claim but cannot be presented as success.
  for(const reply of [
    ()=>{throw Error('timeout');},()=>Response.json({success:true},{status:500}),
    ()=>Response.json({success:true},{status:202}),()=>Response.json({success:false}),
    ()=>Response.json({error:'private upstream failure',success:true}),
    ()=>Response.json({success:true,status:'rejected'}),
    ()=>Response.json({message:'Thank you for applying but this role has been closed.'}),
    ()=>Response.json({errors:['no']}),()=>Response.json({}),
    ()=>new Response('{"success":true}',{headers:{'content-type':'text/html'}}),
    ()=>new Response('bad json',{headers:{'content-type':'application/json'}}),
  ]){
    records.clear();
    const count=requests('POST').length;
    applicationResponse=reply;
    await expect(submit(application),502,'unconfirmed');
    await expect(submit(application),409,'unconfirmed');
    assert.equal(requests('POST').length,count+1);assert.equal(records.size,1);
  }
  records.clear();
  applicationResponse=()=>Response.json({success:true});
  const cacheLoss=applicationHandler({secret:()=>token,markers:()=>({...storage,async setJSON(){throw Error('offline');}})});
  const count=requests('POST').length;
  assert.equal((await expect(cacheLoss(request('POST',application)),200)).status,'accepted');
  await expect(cacheLoss(request('POST',application)),409,'unconfirmed');
  assert.equal(requests('POST').length,count+1);
  for(const item of network){
    if(item.url===me){
      assert.equal(item.headers.get('cookie'),cookie);
      assert.equal(item.headers.get('authorization'),null);
      assert.deepEqual(JSON.parse(new TextDecoder().decode(item.init.body)),{});
    }else if(item.method==='GET'){
      assert.equal(item.headers.get('cookie'),null);
      assert.equal(item.headers.get('authorization'),null);
      assert.equal(item.init.credentials,'omit');
      assert.equal(item.init.body,undefined);
    }
  }
  assert.deepEqual(failures,[]);
  console.log('Official apply server passed: permission gates, fresh forms, exact payloads, isolated receipts, concurrency and uncertain outcomes (mock only).');
}finally{
  globalThis.fetch=realFetch;
  if(realNetlify===undefined)delete globalThis.Netlify;else globalThis.Netlify=realNetlify;
}

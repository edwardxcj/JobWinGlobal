// A public form preview and a separate, opt-in, employer-authorized POST.
// No application data, raw upstream replies, tokens or cookies are logged.
import {createHash} from 'node:crypto';
import {Buffer} from 'node:buffer';
import {getStore} from '@netlify/blobs';
import {jobBoards} from '../../modules/live.js';
import {greenhouseForm,greenhouseAnswers} from '../../modules/greenhouseForm.js';
import account from './account.mjs';

export const config={
  path:'/jobs/apply/:token/:id',
  rateLimit:{action:'rate_limit',aggregateBy:['ip','domain'],windowLimit:30,windowSize:60},
};
const boards=new Set(jobBoards.filter(b=>b.token!=='tencent').map(b=>b.token));
const hash=s=>createHash('sha256').update(s).digest('hex');
const reply=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const fail=(status,code)=>reply(status,{code});
const production='https://www.jobwinglobal.com';
const limit=4050000;
const apiRoot='https://boards-api.greenhouse.io/v1/boards/';
const authKey=token=>globalThis.Netlify?.env?.get('JOBWIN_GH_'+token.toUpperCase())?.trim();
const openStore=()=>getStore({name:'jobwin-application-markers',consistency:'strong'});
async function session(origin,cookie){
  const result=await account(new Request(origin+'/api/me',{method:'POST',body:'{}',
    headers:{origin,cookie,'Content-Type':'application/json'}}));
  if(!result.ok)throw Error();
  const {owner,verified,data}=await result.json();
  if(typeof owner!=='string'||!owner||verified!==true)return null;
  return {owner,records:Array.isArray(data?.applications)?data.applications:[]};
}
async function readForm(url,id){
  const r=await fetch(url+'?questions=true',{credentials:'omit',redirect:'error',
    headers:{Accept:'application/json'},signal:AbortSignal.timeout(5500)});
  if(r.status===404||r.status===410)return null;
  if(!r.ok||Number(r.headers.get('Content-Length'))>1500000)throw Error();
  const raw=await r.json();
  if(String(raw.id)!==id||!raw.internal_job_id||raw.active===false||raw.closed===true||raw.archived===true||
     raw.published===false||raw.expired===true||(raw.application_deadline!=null&&!(Date.parse(raw.application_deadline)>Date.now())))return null;
  const form=greenhouseForm(raw);
  return {...form,revision:hash(JSON.stringify([form,raw.internal_job_id,raw.updated_at,raw.content]))};
}
function pdf(data){
  if(typeof data!=='string'||data.length>3800000||data.length<128||data.length%4||/[^A-Za-z0-9+/=]/.test(data))return false;
  const bytes=Buffer.from(data,'base64');
  return bytes.toString('base64')===data&&bytes.subarray(0,9).toString()==='%PDF-1.4\n'&&
    bytes.subarray(-6).toString()==='%%EOF\n'&&!/\/(?:JavaScript|JS|Launch|OpenAction|EmbeddedFile|RichMedia|XFA)\b/.test(bytes.toString('latin1'));
}
async function receipt(store,key){
  const accepted=await store.get('accepted/'+key,{type:'json'});
  return accepted?.time?reply(200,{status:'accepted',time:accepted.time,prior:true}):fail(409,'unconfirmed');
}

// Dependency injection is used only by local fixtures. Neither the customer
// nor the caller can provide a destination, credential, or storage key.
export function applicationHandler({secret=authKey,identify=session,markers=openStore}={}){
  return async req=>{
    const {pathname,origin,search}=new URL(req.url);
    const match=/^\/jobs\/apply\/([\w-]+)\/([1-9]\d{0,15})$/.exec(pathname);
    if(!match||search||!boards.has(match[1])||!Number.isSafeInteger(+match[2]))return fail(404,'unknown');
    const [,token,id]=match;
    const target=apiRoot+token+'/jobs/'+id;
    const key=origin===production?secret(token):'';
    if(req.method==='GET'){
      try{
        const form=await readForm(target,id);
        if(!form)return fail(410,'closed');
        return reply(200,{...form,enabled:!!key&&!form.blocked});
      }catch{return fail(503,'unavailable');}
    }
    if(req.method!=='POST')return fail(405,'method');
    if(!key||req.headers.get('origin')!==origin||req.headers.get('content-type')!=='application/json')return fail(403,'disabled');
    if(Number(req.headers.get('content-length'))>limit)return fail(413,'size');
    const cookie=req.headers.get('cookie');
    if(!cookie)return fail(401,'signin');
    let user;
    try{user=await identify(origin,cookie);}catch{return fail(503,'session');}
    if(!user)return fail(403,'verify');
    let data;
    try{
      const raw=await req.arrayBuffer();
      if(raw.byteLength>limit)return fail(413,'size');
      data=JSON.parse(new TextDecoder().decode(raw));
    }catch{return fail(400,'invalid');}
    if(data?.confirm!==true||data.owner!==user.owner||data.job!==token+'-'+id||
       !pdf(data.pdf)||typeof data.revision!=='string')return fail(400,'invalid');
    if(user.records.some(item=>item?.id===data.job&&item.status!=='准备投递'))return fail(409,'recorded');
    let form;
    try{form=await readForm(target,id);}catch{return fail(503,'unavailable');}
    if(!form)return fail(410,'closed');
    if(form.blocked||data.revision!==form.revision)return fail(409,'changed');
    let payload;
    try{payload=greenhouseAnswers(form,data.answers);}catch{return fail(422,'answers');}
    payload.resume_content=data.pdf;
    payload.resume_content_filename='Resume.pdf';
    const marker=hash(JSON.stringify([user.owner,token,id]));
    let store;
    try{
      store=markers();
      const claim=await store.set('attempt/'+marker,'1',{onlyIfNew:true});
      if(!claim.modified)return await receipt(store,marker);
    }catch{return fail(503,'lock');}
    // Never retry a timeout or ambiguous response. Releasing the marker is
    // safe only for a definitive rejection before the application was created.
    try{
      const r=await fetch(target,{method:'POST',redirect:'error',credentials:'omit',
        headers:{Accept:'application/json','Content-Type':'application/json',
          Authorization:'Basic '+Buffer.from(key+':').toString('base64')},
        body:JSON.stringify(payload),signal:AbortSignal.timeout(10500)});
      if([400,401,403,404,410,422,429].includes(r.status)){
        await store.delete('attempt/'+marker);
        return fail(422,'rejected');
      }
      if(![200,201].includes(r.status)||!r.headers.get('content-type')?.includes('application/json'))return fail(502,'unconfirmed');
      const result=await r.json();
      const acknowledged=typeof result?.message==='string'&&
        /^(?:thank you for (?:applying|your application)|(?:your )?application (?:has been |was )?(?:submitted|received)(?: successfully)?)[.!]?$/i.test(result.message.trim());
      if(!result||result.error||result.errors||result.duplicate||result.success===false||
         (result.status!=null&&!['success','accepted','received',200,201].includes(result.status))||
         (result.success!==true&&!acknowledged))
        return fail(502,'unconfirmed');
      const time=Date.now();
      // Losing the receipt cache must not negate the employer's acceptance.
      try{await store.setJSON('accepted/'+marker,{time},{onlyIfNew:true});}catch{}
      return reply(200,{status:'accepted',time});
    }catch{return fail(502,'unconfirmed');}
  };
}
const handle=applicationHandler();
export default async function jobApplication(req){return handle(req);}

import {validApplyWrite} from '../../accounts/applyProfile.mjs';
// Keep the production account store authoritative across both front ends.
const backend='https://jobwin-global.edwardxcj.chatgpt.site';
const paths=new Set(['me','save','login','register','logout','verify','request','reset'].map(x=>'/api/'+x));
const noCache={'Cache-Control':'private, no-store','Content-Type':'application/json; charset=utf-8','X-Content-Type-Options':'nosniff'};
const error=(status,message)=>Response.json({error:message},{status,headers:noCache});
export const config={path:'/api/*'};
export default async function account(req){
 const url=new URL(req.url);
 if(!paths.has(url.pathname))return error(404,'接口不存在');
 if(req.method!=='POST'||req.headers.get('origin')!==url.origin||req.headers.get('content-type')!=='application/json')
   return error(403,'请求来源无效');
 const limit=url.pathname==='/api/save'?2400000:8192;
 if(Number(req.headers.get('content-length'))>limit)return error(413,'提交内容过大');
 const body=await req.arrayBuffer();
 if(body.byteLength>limit)return error(413,'提交内容过大');
 if(url.pathname==='/api/save'){
   let write;
   try{write=JSON.parse(new TextDecoder().decode(body))}
   catch{return error(400,'提交内容无效')}
   if(!write||!validApplyWrite(write))return error(400,'投递资料格式无效');
 }
 const headers={'Content-Type':'application/json',Origin:backend};
 const cookie=req.headers.get('cookie')?.match(/(?:^|;\s*)(__Host-jobwin=[a-f0-9]{64})(?:;|$)/)?.[1];
 if(cookie)headers.Cookie=cookie;
 try{
   const response=await fetch(backend+url.pathname,{method:'POST',body,headers,redirect:'error',signal:AbortSignal.timeout(20000)});
   if(!response.headers.get('content-type')?.includes('application/json'))throw Error();
   const out=new Headers(noCache);
   const cookies=response.headers.getSetCookie?.()||[response.headers.get('set-cookie')||''];
   const session=cookies.find(x=>/^__Host-jobwin=(?:[a-f0-9]{64})?;/.test(x));
   if(session)out.set('Set-Cookie',session);
   if(response.ok&&['/api/register','/api/login','/api/logout'].includes(url.pathname)&&!session)throw Error();
   return new Response(await response.arrayBuffer(),{status:response.status,headers:out});
 }catch{return error(502,'账号服务暂不可用，请稍后重试')}
}

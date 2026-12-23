async function derive(pass,salt){
   const material=await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveBits']);
   return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},material,256));
}
const encoder=new TextEncoder();
const hex=buf=>Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('');
const randomKey=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'private, no-store'}});
export default {async fetch(req,env,ctx){
 const u=new URL(req.url);
 if(u.pathname==='/'&&req.method==='GET')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer'}});
 if(req.method!=='POST'||req.headers.get('origin')!==u.origin||req.headers.get('content-type')!=='application/json')return reply({},403);
 const db=env.DB;
 const query=(sql,...args)=>db.prepare(sql).bind(...args);
 const now=Date.now();
 const token=req.headers.get('cookie')?.match(/(?:^|; *)__Host-jobwin=([a-f0-9]{64})(?:;|$)/)?.[1];
 const key=token&&await hash(token);
 const setCookie=(value,age)=>{
   const res=reply({ok:true});
   res.headers.set('Set-Cookie','__Host-jobwin='+value+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age);
   return res;
 };
 if(u.pathname==='/api/logout'){
   if(key)await query('DELETE FROM jw_sessions WHERE token_hash=?',key).run();
   return setCookie('',0);
 }
 const configured=!!env.RESEND_API_KEY;
 const session=key&&await query('SELECT u.uid,u.login,u.verified_email FROM jw_sessions s JOIN jw_users u ON u.uid=s.uid AND u.generation=s.generation WHERE token_hash=? AND expires>?',key,now).first();
 const owner=session?.uid;
 const emailPath=['/api/request','/api/verify','/api/reset'].includes(u.pathname);
 if(emailPath){
   if(!configured)return reply({error:'邮件服务尚未启用'},503);
   const x=await req.json().catch(()=>null);
   const email=typeof x?.email==='string'?x.email.trim().toLowerCase():'';
   if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email)||email.length>254)return reply({error:'请填写有效邮箱'},400);
   const binding=u.pathname==='/api/verify'||(u.pathname==='/api/request'&&x.bind===true);
   if(binding&&(!owner||session.verified_email))return reply({error:'请登录尚未绑定邮箱的账号'},403);
   const purpose=binding?'bind':'reset';
   const slot=Math.floor(now/600000);
   for(const [scope,max] of [['ip:'+(req.headers.get('cf-connecting-ip')||'unknown'),30],[email,u.pathname==='/api/request'?3:8]]){
     const bucket=await hash(u.pathname+slot+scope);
     const counter=await query('INSERT INTO jw_limits VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',bucket,(slot+1)*600000).first();
     if(counter.hits>max)return reply({error:'操作频繁，请十分钟后再试'},429);
   }
   const invalid=()=>reply({error:'验证码无效或已过期，请重新获取'},400);
   if(u.pathname==='/api/request'){
     const user=binding?await query('SELECT * FROM jw_users WHERE uid=?',owner).first():await query('SELECT * FROM jw_users WHERE verified_email=?',email).first();
     if(binding){
       if(typeof x.password!=='string'||x.password.length>128||await derive(x.password,user.salt)!==user.digest)return reply({error:'当前密码不正确'},403);
     }
     const send=async()=>{
       if(!user)return;
       const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%100000000).padStart(8,'0');
       const proof=await hash(env.RESEND_API_KEY+'|'+purpose+'|'+email+'|'+code);
       await query('DELETE FROM jw_mail_tokens WHERE expires<=?',now).run();
       await query('INSERT OR REPLACE INTO jw_mail_tokens VALUES(?,?,?,?,?,?,5)',email,purpose,user.uid,proof,now+600000,user.generation).run();
       const action=binding?'绑定邮箱':'重设密码';
       const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:'JobWin <noreply@jobwinglobal.com>',to:[email],subject:'JobWin '+action+'验证码',text:'你正在为 JobWin 账号 '+action+'。验证码为 '+code+'，10 分钟内有效。请勿分享。如非本人操作，请忽略本邮件。'})});
       if(!r.ok)throw Error('Mail delivery failed');
     };
     if(!binding&&ctx?.waitUntil)ctx.waitUntil(send().catch(()=>console.error('Reset mail unavailable')));
     else try{await send()}catch{return reply({error:'邮件服务暂不可用，请稍后再试'},503)}
     return reply({ok:true});
   }
   if(!/^\d{8}$/.test(String(x.code)))return invalid();
   const proof=await hash(env.RESEND_API_KEY+'|'+purpose+'|'+email+'|'+x.code);
   const row=await query('UPDATE jw_mail_tokens SET tries=tries-1 WHERE recipient=? AND purpose=? AND expires>? AND tries>0 RETURNING *',email,purpose,now).first();
   if(!row||row.proof!==proof||(binding&&owner!==row.uid))return invalid();
   const used=await query('DELETE FROM jw_mail_tokens WHERE recipient=? AND purpose=? AND proof=? AND uid=?',email,purpose,proof,row.uid).run();
   if(!used.meta.changes)return invalid();
   if(binding){
     const result=await query('UPDATE OR IGNORE jw_users SET verified_email=? WHERE uid=? AND generation=? AND verified_email IS NULL',email,owner,row.generation).run();
     return result.meta.changes?reply({ok:true}):reply({error:'无法绑定此邮箱，请换一个邮箱'},409);
   }
   if(typeof x.password!=='string'||x.password.length<10||x.password.length>128)return reply({error:'密码应为 10 至 128 位'},400);
   const salt=randomKey();
   const result=await query('UPDATE jw_users SET salt=?,digest=?,generation=generation+1 WHERE uid=? AND generation=? AND verified_email=?',salt,await derive(x.password,salt),row.uid,row.generation,email).run();
   return result.meta.changes?reply({ok:true}):invalid();
 }
 if(['/api/register','/api/login'].includes(u.pathname)){

   const signup=u.pathname==='/api/register';
   const input=await req.json().catch(()=>null);
   const name=typeof input?.name==='string'?input.name.normalize('NFKC').trim().toLowerCase():'';
   const pass=input?.password;
   if(!/^[\p{L}\p{N}_.@+-]{3,80}$/u.test(name)||typeof pass!=='string'||pass.length<10||pass.length>128)
     return reply({error:'请输入有效账号和 10 至 128 位密码'},400);
   const slot=Math.floor(now/600000);
   for(const [scope,max] of [['ip:'+ (req.headers.get('cf-connecting-ip')||'unknown'),signup?10:60],['account:'+name,12]]){
     const bucket=await hash(u.pathname+slot+scope);
     const count=await query('INSERT INTO jw_limits VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=hits+1 RETURNING hits',bucket,(slot+1)*600000).first();
     if(count.hits>max)return reply({error:'尝试次数过多，请十分钟后再试'},429);
   }
   const user=signup?null:await query('SELECT * FROM jw_users WHERE login=?',name).first();
   const salt=user?.salt||randomKey();
   const digest=await derive(pass,salt);
   const uid=user?.uid||'jw:'+crypto.randomUUID();
   if(signup){
     const created=await query('INSERT OR IGNORE INTO jw_users(uid,login,salt,digest) VALUES(?,?,?,?)',uid,name,salt,digest).run();
     if(!created.meta.changes)return reply({error:'账号已被使用，请登录或更换账号'},409);
   }else{
     let diff=0;
     const expected=user?.digest||salt;
     for(let i=0;i<64;i++)diff|=expected.charCodeAt(i)^digest.charCodeAt(i);
     if(!user||diff)return reply({error:'账号或密码错误'},401);
   }
   await query('DELETE FROM jw_limits WHERE expires<=?',now).run();
   await query('DELETE FROM jw_sessions WHERE expires<=? OR token_hash=?',now,key||'').run();
   const fresh=randomKey(),age=604800;
   await query('INSERT INTO jw_sessions VALUES(?,?,?,?)',await hash(fresh),uid,now+age*1000,user?.generation||0).run();
   return setCookie(fresh,age);
 }
 if(u.pathname==='/api/me'){
 if(!owner)return reply({data:{},rev:0,configured});
 const row=await env.DB.prepare('SELECT rev,payload FROM profiles WHERE owner=?').bind(owner).first();
 const data=row?JSON.parse(row.payload):{};
 unpackApplyProfile(data);
 return reply({owner,configured,verified:!!session.verified_email,name:session.login,rev:row?.rev||0,data,applyProfileV1:true});
 }
 if(!owner||u.pathname!=='/api/save')return reply({error:'请登录后重试'},401);
 const x=await req.json();
 if(x.owner!==owner||!['savedJobs','applications','recruitingBookmarks','receipts','resumeDraft','applyProfile','notes','lastQuestion','speechVoice','speechRate','vocabulary','learned','favorite'].includes(x.key))return reply({},403);
 if(!validApplyWrite(x))return reply({error:'投递资料格式无效'},400);
 const row=await env.DB.prepare('SELECT rev,payload FROM profiles WHERE owner=?').bind(owner).first();
 const conflict=()=>reply({error:'其他窗口有更新，请刷新页面'},409);
 if((row?.rev||0)!==x.rev)return conflict();
 const data=row?JSON.parse(row.payload):{};
 unpackApplyProfile(data);
 data[x.key]=x.value;
 if(x.key==='notes'&&Object.hasOwn(x.value||{},legacyApplyKey)){
   data.applyProfile=x.value[legacyApplyKey];
   unpackApplyProfile(data);
 }
 const payload=JSON.stringify(data);
 if(new TextEncoder().encode(payload).length>1800000)return reply({error:'账号空间不足，请精简内容'},413);
 const result=await (row?env.DB.prepare('UPDATE profiles SET rev=rev+1,payload=? WHERE owner=? AND rev=?').bind(payload,owner,x.rev):env.DB.prepare('INSERT OR IGNORE INTO profiles(owner,rev,payload) VALUES(?,1,?)').bind(owner,payload)).run();
 return result.meta.changes?reply({rev:x.rev+1}):conflict();
}};

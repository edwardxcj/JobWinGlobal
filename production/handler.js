const encoder=new TextEncoder();
const hex=buf=>Array.from(new Uint8Array(buf),x=>x.toString(16).padStart(2,'0')).join('');
const randomKey=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
const hash=async value=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'private, no-store'}});
export default {async fetch(req,env){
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
   const material=await crypto.subtle.importKey('raw',encoder.encode(pass),'PBKDF2',false,['deriveBits']);
   const digest=hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},material,256));
   const uid=user?.uid||'jw:'+crypto.randomUUID();
   if(signup){
     const created=await query('INSERT OR IGNORE INTO jw_users VALUES(?,?,?,?)',uid,name,salt,digest).run();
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
   await query('INSERT INTO jw_sessions VALUES(?,?,?)',await hash(fresh),uid,now+age*1000).run();
   return setCookie(fresh,age);
 }
 const session=key&&await query('SELECT u.uid,u.login FROM jw_sessions s JOIN jw_users u ON u.uid=s.uid WHERE token_hash=? AND expires>?',key,now).first();
 const owner=session?.uid;
 if(u.pathname==='/api/me'){
 if(!owner)return reply({data:{},rev:0});
 const row=await env.DB.prepare('SELECT rev,payload FROM profiles WHERE owner=?').bind(owner).first();
 return reply({owner,name:session.login,rev:row?.rev||0,data:row?JSON.parse(row.payload):{}});
 }
 if(!owner||u.pathname!=='/api/save')return reply({error:'请登录后重试'},401);
 const x=await req.json();
 if(x.owner!==owner||!['savedJobs','applications','recruitingBookmarks','receipts','resumeDraft','notes','lastQuestion','speechVoice','speechRate','vocabulary','learned','favorite'].includes(x.key))return reply({},403);
 const row=await env.DB.prepare('SELECT rev,payload FROM profiles WHERE owner=?').bind(owner).first();
 const conflict=()=>reply({error:'其他窗口有更新，请重新同步'},409);
 if((row?.rev||0)!==x.rev)return conflict();
 const data=row?JSON.parse(row.payload):{};data[x.key]=x.value;
 const payload=JSON.stringify(data);
 if(new TextEncoder().encode(payload).length>1800000)return reply({error:'账号空间不足，请精简内容'},413);
 const result=await (row?env.DB.prepare('UPDATE profiles SET rev=rev+1,payload=? WHERE owner=? AND rev=?').bind(payload,owner,x.rev):env.DB.prepare('INSERT OR IGNORE INTO profiles(owner,rev,payload) VALUES(?,1,?)').bind(owner,payload)).run();
 return result.meta.changes?reply({rev:x.rev+1}):conflict();
}};

const reply=(obj,status=200)=>Response.json(obj,{status,headers:{'cache-control':'private, no-store'}});
export default {async fetch(req,env){
 const u=new URL(req.url);
 if(u.pathname==='/'&&req.method==='GET')return new Response(page,{headers:{'content-type':'text/html;charset=utf-8','cache-control':'no-store','referrer-policy':'no-referrer'}});
 if(req.method!=='POST'||req.headers.get('origin')!==u.origin||req.headers.get('content-type')!=='application/json')return reply({},403);
 const owner=req.headers.get('oai-authenticated-user-id');
 if(u.pathname==='/api/me'){
 if(!owner)return reply({data:{},rev:0});
 const row=await env.DB.prepare('SELECT rev,payload FROM profiles WHERE owner=?').bind(owner).first();
 return reply({owner,name:req.headers.get('oai-authenticated-user-email')||'已登录',rev:row?.rev||0,data:row?JSON.parse(row.payload):{}});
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

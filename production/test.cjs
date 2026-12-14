const {DatabaseSync}=require('node:sqlite'),fs=require('fs'),assert=require('node:assert/strict');
const db=new DatabaseSync(':memory:');
for(const f of fs.readdirSync(__dirname+'/drizzle').sort())db.exec(fs.readFileSync(__dirname+'/drizzle/'+f,'utf8'));
const DB={prepare(sql){const st=db.prepare(sql);return {bind(...args){return {first:()=>st.get(...args),run:()=>({meta:st.run(...args)})}}}}};
const site=Function(fs.readFileSync(__dirname+'/worker/index.js','utf8').replace('\nexport default {async fetch','\nreturn {async fetch'))();
const url='https://www.jobwinglobal.com';
let cookie='';
async function call(path,obj={},status=200,origin=url){
 const r=await site.fetch(new Request(url+'/api/'+path,{method:'POST',headers:{origin,cookie,'Content-Type':'application/json'},body:JSON.stringify(obj)}),{DB});
 assert.equal(r.status,status,path);
 if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];
 return r.json();
}
(async()=>{
 const a={name:'测试甲',password:'sample-password'},b={...a,name:'second@example.org'};
 await call('register',a,403,'https://example.org');
 await call('register',a);
 const {owner}=await call('me'),old=cookie;
 assert(owner);
 const record={owner,key:'savedJobs',value:['job'],rev:0};
 await call('save',record);await call('save',record,409);
 await call('logout');cookie=old;assert(!(await call('me')).owner);
 await call('register',a,409);
 await call('register',b);assert.deepEqual((await call('me')).data,{});
 await call('save',record,403);await call('logout');
 await call('login',{...a,password:'wrong-password'},401);
 await call('login',a);assert.deepEqual((await call('me')).data.savedJobs,['job']);
 await call('logout');
 console.log('API passed');
 const {JSDOM}=require('jsdom');
 const html=await (await site.fetch(new Request(url),{DB})).text();
 assert(!html.includes('signin-with-chatgpt'));
 const w=new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
 w.fetch=async(route,o)=>Response.json(await call(route.slice(5),JSON.parse(o.body)));
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
 }}).window;
 await new Promise(r=>setTimeout(r,300));
 const q=s=>w.document.querySelector(s);
 q('.account-bar button').click();q('.switch-account').click();
 assert.equal(q('dialog h1').textContent,'创建账号');w.close();console.log('UI passed');
})().catch(e=>{console.error(e);process.exit(1)});

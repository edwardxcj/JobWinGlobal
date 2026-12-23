const {JSDOM}=require('jsdom'),assert=require('node:assert/strict');
const url='http://127.0.0.1:8871';
async function api(path,body,token=''){
 const r=await fetch(url+'/api/'+path,{method:'POST',headers:{Origin:url,Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(body)});
 return {...await r.json(),status:r.status};
}
(async()=>{
 const html=await (await fetch(url)).text();
 const errors=[];
 const {window:w}=new JSDOM(html,{url:url+'/#recruitment',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
 w.fetch=(route,o)=>fetch(url+route,{...o,headers:{...o.headers,Origin:url}});w.AbortSignal=AbortSignal;
 w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};w.confirm=()=>true;w.addEventListener('error',e=>errors.push(e.message));
 }});
 const q=s=>w.document.querySelector(s),delay=n=>new Promise(r=>setTimeout(r,n));
 const wait=async check=>{for(let i=0;i<100;i++){if(check())return;await delay(50)}throw Error(errors.join(' ')+' '+w.document.body.textContent.trim().slice(0,200))};
 await wait(()=>q('.switch-account'));
 q('.switch-account').click();
 const one={name:'测试甲',password:'synthetic-only-1223'},two={...one,name:'测试乙'};
 const inputs=q('form').querySelectorAll('input');inputs[0].value=one.name;inputs[1].value=inputs[2].value=one.password;
 q('form button').click();await wait(()=>q('.live-row'));
 q('.live-row button[aria-pressed]').click();await wait(()=>q('.account-bar span').textContent==='已同步');
 const a=await api('login',one);assert.equal(a.data.savedJobs.length,1);
 const b=await api('register',two);assert.deepEqual(b.data,{});
 assert.equal((await api('login',{...one,password:'wrong123456789'})).status,401);
 assert.equal((await api('register',one)).status,409);
 assert.equal((await api('me',{})).status,401);
 let rev=a.rev;
 for(const key of ['applications','recruitingBookmarks','learned','favorite','vocabulary','notes','lastQuestion','resumeDraft','receipts']){
 let out=await api('save',{key,rev,value:['synthetic'],name:b.name},a.token);assert.equal(out.rev,++rev);
 }
 assert.equal((await api('save',{rev:0,key:'notes'},a.token)).status,409);
 assert.deepEqual((await api('me',{},b.token)).data,{});
 assert.equal(Object.keys((await api('login',one)).data).length,10);
 const profile={city:'上海',mode:'remote',intro:'Sample introduction'};
 for(const value of [[],null,{mode:'all'},{unknown:'x'},{name:1},{email:'e'.repeat(181)}])
   assert.equal((await api('save',{key:'applyProfile',rev,value},a.token)).status,400);
 assert.equal((await api('save',{key:'applyProfile',rev,value:profile},a.token)).rev,++rev);
 assert.deepEqual((await api('me',{},a.token)).data.applyProfile,profile);
 assert.deepEqual((await api('me',{},b.token)).data,{});
 assert.equal((await api('save',{key:'applyProfile',rev,value:{}},a.token)).rev,++rev);
 assert.deepEqual((await api('me',{},a.token)).data.applyProfile,{});
 await api('logout',{},a.token);assert.equal((await api('me',{},a.token)).status,401);
 assert.deepEqual(errors,[]);w.close();console.log('account UI, login, ownership, saves, conflict handling, logout passed');
})().catch(e=>{console.error(e);process.exit(1)});

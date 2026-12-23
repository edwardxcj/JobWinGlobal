// Verify deep links, local-only boards and mixed refresh without submitting applications.
const {JSDOM}=require('jsdom');
const {readFileSync}=require('node:fs');
const assert=require('node:assert/strict');
const {boards}=require('../data/companies.json');
const html=readFileSync(require('node:path').join(__dirname,'../preview.html'),'utf8');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 for(const [slug,name,tokens] of [
   ['huaweicn','华为国内',['hwsocial','hwcampus']],
   ['alibaba','阿里巴巴',['alibaba']],
   ['bytedance','字节跳动',['bytecn','byteglobal','bytecampus','bytebeijing','bytetiktok']]
 ]){
   const selected=boards.filter(b=>tokens.includes(b.token));
   const allowed=new Set(selected.flatMap(b=>b.rows.map(r=>b.template.replace('{id}',r[0]))));
   const calls=[],problems=[];
   const {window:w}=new JSDOM(html,{url:'https://localhost/#recruitment/chinese/'+slug,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
     w.localStorage.setItem('jw-ui-language', 'zh-CN');
     w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
     w.addEventListener('error',e=>problems.push(String(e.error)));
     w.fetch=async url=>{
       calls.push(url);
       const b=selected.find(b=>url==='/jobs/china/'+b.token);
       return {ok:true,json:async()=>({token:b.token,rows:b.rows,asOf:b.asOf})};
     };
   }});
   await wait(90);
   const q=s=>w.document.querySelector(s);
   const links=()=>Array.from(w.document.querySelectorAll('.live-row .jw-tool-actions a'),a=>a.href);
   assert.deepEqual(problems,[]);
   assert.deepEqual(calls,[]);
   assert(q('.live-head h2').textContent.includes(name));
   assert.equal(Number(q('.live-head h2').textContent.replace(/\D/g,'')),allowed.size);
   assert(links().length>0&&links().every(u=>allowed.has(u)));
   if(slug==='huaweicn'){
     assert.match(q('.live-summary').textContent,/官网职位快照/);
     assert.equal(q('.atlas-refresh button').textContent,'查看岗位');
     assert(q('button[aria-label="华为国内 · 查看国内岗位"]'));
   }
   q('.atlas-refresh button').click();
   await wait(80);
   assert.deepEqual(calls.sort(),selected.filter(b=>!b.snapshotOnly).map(b=>'/jobs/china/'+b.token).sort());
   assert.equal(links().length,Math.min(50,allowed.size));
   assert(links().every(u=>allowed.has(u)));
   assert.deepEqual(problems,[]);
   console.log(slug,allowed.size,'postings, refresh calls',calls.length);
   w.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});

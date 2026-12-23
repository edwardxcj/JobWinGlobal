// Exercise the published routes without submitting applications or using real accounts.
const {JSDOM}=require('jsdom');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {boards}=require('../data/companies.json'), batches=require('../data/civil/index.json');
const html=fs.readFileSync('preview.html','utf8');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check){
  for(let i=0;i<120;i++){if(check())return;await wait(60);}
  throw Error('Timed out waiting for '+String(check));
}
(async()=>{
 const calls=[],errors=[];
 const {window:w}=new JSDOM(html,{url:'https://localhost/#recruitment/chinese/state',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
   w.localStorage.setItem('jw-ui-language', 'zh-CN');
   Object.assign(w,{Blob,Response,DecompressionStream});
   w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
   w.addEventListener('error',e=>errors.push(String(e.error)));
   w.fetch=async url=>{
     calls.push(url);
     const board=boards.find(b=>url==='/jobs/china/'+b.token);
     assert.equal(board?.sector,'central');
     return Response.json({token:board.token,rows:board.rows,asOf:board.asOf});
   };
 }});
 try{
   const q=s=>w.document.querySelector(s),all=s=>Array.from(w.document.querySelectorAll(s));
   const fill=(s,val,event='input')=>{const e=q(s);e.value=val;e.dispatchEvent(new w.Event(event,{bubbles:true}));};
   await until(()=>q('.live-row'));
   assert.equal(q('.civil-panel').childElementCount,0);
   assert.deepEqual(calls,[]);
   for(const key of ['state','central','local']){
     const selected=boards.filter(b=>b.sector&&(key==='state'||b.sector===key));
     const urls=new Set(selected.flatMap(b=>b.rows.map(r=>b.template.replace('{id}',r[0]))));
     if(key!=='state')q('[data-sector="'+key+'"]').click();
     assert.equal(q('#jw-jobs-board').value,'sector:'+key);
     assert.equal(Number(q('.live-head h2').textContent.replace(/\D/g,'')),urls.size);
     assert(all('.live-row .jw-tool-actions a').every(a=>urls.has(a.href)));
     assert.equal(all('.atlas-sector-tag').length,50);
     if(key==='state'){
       q('.atlas-refresh button').click();
       await until(()=>!q('.atlas-refresh button').disabled);
       assert.deepEqual(calls.sort(),selected.filter(b=>!b.snapshotOnly).map(b=>'/jobs/china/'+b.token).sort());
       assert(!q('.live-summary').textContent.includes('失败'));
     }
   }
   q('.live-row button').click();
   q('#jw-civil').click();
   await until(()=>q('.civil-card'));
   assert(q('#jw-vacancies').hidden);
   assert.match(q('.civil-flag').textContent,/报名已结束/);
   assert(q('.civil-total').textContent.includes('19,426'));
   const first=q('.civil-codes').textContent;
   q('.civil-panel .live-pagination button:last-child').click();
   assert.notEqual(q('.civil-codes').textContent,first);
   fill('#civil-region','北京','change');
   fill('#civil-study','风景园林');
   fill('#civil-query','002000 100110001001');
   await wait(230);
   assert.equal(all('.civil-card').length,1);
   assert.equal(q('.civil-codes').textContent,first);
   q('.civil-card button').click();
   q('.civil-toolbar button').click();
   q('#civil-saved').click();
   assert.equal(all('.civil-card').length,1);
   assert.equal(JSON.parse(w.localStorage.getItem('jobwin.phase1.savedJobs')).length,2);
   q('.civil-card button').click();
   assert.equal(all('.civil-card').length,0);
   for(const batch of batches.slice(1)){
     q('[data-batch="'+batch.key+'"]').click();
     await until(()=>q('.civil-card'));
     assert(q('.civil-total').textContent.includes(batch.count.toLocaleString('zh-CN')));
     if(batch.listings){
       assert.deepEqual(all('.civil-card a').map(a=>a.href),batch.listings.map(r=>r.announcement));
       assert(!q('.civil-total').textContent.includes('招录'));
       assert.equal(all('.civil-card a').filter(a=>a.textContent.includes('已结束')).length,
         batch.listings.filter(r=>Date.now()>=Date.parse(r.end)).length);
     }else{
       assert.equal(q('.civil-links a').href,batch.notice);
       assert(!q('.civil-card a').textContent.includes('申请'));
     }
   }
   q('#jw-available').click();
   assert(q('.civil-panel').hidden);
   assert.equal(q('.live-row button').getAttribute('aria-pressed'),'true');
   assert.deepEqual(errors,[]);
   console.log('Enterprise categories, mixed refresh, public recruitment tables, filters, pagination and bookmarks passed.');
 }finally{w.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

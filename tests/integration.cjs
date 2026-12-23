process.chdir(require('node:path').join(__dirname, '..'));
const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert').strict
const html=fs.readFileSync('preview.html','utf8'),errors=[];
const banks={chinese:require('../data/chinese.json'),foreign:require('../data/foreign.json')};
for(const [market,prefix] of [['foreign','en'],['chinese','cn']]){
 const next=require('../data/guides/'+prefix+'-next.json');
 banks[market].questions=banks[market].questions.map(q=>q.kind==='quick'?
   {...q,followUpsZh:[next[q.id][market==='foreign'?1:0]]}:q);
}
const workbook=['01','11','21'].flatMap(n=>require('../data/workbook/'+n+'.json'));
assert.equal(workbook.length,45);
banks.foreign.questions.push(...workbook.map(w=>({
  id:'foreign-wb-'+w.number.toLowerCase(), kind:w.number.startsWith('L')?'quick':'full',
  roleFamily:'通用',batch:'positions-20261215',followUpsZh:[w.follow[1]]
})));
const size=items=>items.reduce((n,q)=>n+1+(q.followUpsZh?.length||0),0);
const delay=(n=35)=>new Promise(r=>setTimeout(r,n));
function page(hash,storage={},local=false,voice=false) {
 const dom=new JSDOM(html,{url:(local?'file:///jobwin.html':'https://localhost/index.html')+hash,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  if(!local)w.localStorage.setItem('jw-ui-language', 'zh-CN');
  w.addEventListener('error',e=>{errors.push(e.error);console.error(e.error)});
  w.HTMLElement.prototype.scrollIntoView=()=>{};w.scrollTo=()=>{}; w.TextDecoder=TextDecoder;
  w.HTMLDialogElement.prototype.showModal=function(){this.open=true};w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'))};
  w.confirm=()=>true;
  if(!local)for(const [k,v] of Object.entries(storage))w.localStorage.setItem(k,v);
  if(voice){
    w.SpeechSynthesisUtterance=class extends w.EventTarget{constructor(text){super();this.text=text}};
    w.speechSynthesis={speaking:false,getVoices(){return [{lang:'zh-CN',name:'Chinese'},{lang:'en-US',name:'Test US'},{lang:'en-GB',name:'Test UK'}]},speak(u){this.speaking=true;this.last=u;u.dispatchEvent(new w.Event('start'))},cancel(){this.speaking=false;}};
  }
 }});
 const w=dom.window,doc=w.document;
 const all=(sel)=>Array.from(doc.querySelectorAll(sel)),qs=(sel)=>doc.querySelector(sel);
 const button=(txt)=>all('button').find(b=>b.textContent.trim()===txt);
 const click=(sel)=>{let it=qs(sel)||button(sel);assert.ok(it,"Missing "+sel);it.click()};
 const go=async(hash)=>{w.location.hash=hash;await delay(35);};
 const set=(sel,v)=>{let el=qs(sel);assert.ok(el,sel);el.value=v;assert.equal(el.value,v);el.dispatchEvent(new w.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}))}
 return {w,doc,qs,all,click,go,set,button};
}
(async()=>{
const {w,doc,qs,all,click,go,set,button}=page('#home');
await delay();
assert.equal(all('.path-card').length,2);
for(const [market,{questions}] of Object.entries(banks)){
 const stats=all('.path-card.'+market+' .path-stats span');
 assert.equal(parseInt(stats[0].textContent),questions.length);
 assert.equal(parseInt(stats[1].textContent),size(questions)-questions.length);
 const coverage=qs('.path-card.'+market+' .path-coverage');
 assert.equal(parseInt(coverage.textContent),new Set(questions.map(q=>q.roleFamily)).size);
}
assert(qs('.home-hero img.art'));
assert.equal(all('.path-card img.art').length,2);
assert(all('img').every(i=>i.src.startsWith('data:image/svg+xml')));

click('.start');assert.equal(qs('dialog select[name=role]').children.length,new Set(banks.foreign.questions.map(q=>q.roleFamily)).size+1); set('dialog select[name=kind]','follow');assert(qs('dialog [role=status]').textContent.includes(String(size(banks.foreign.questions)-banks.foreign.questions.length)));
set('dialog select[name=kind]','');
click('input[value=chinese]');
set('dialog select[name=role]','公共服务');
const target='图书馆读者服务岗';
set('dialog select[name=position]',target);
const choices=banks.chinese.questions.filter(item=>item.position===target);
assert(choices.length>=3);
assert(qs('dialog [role=status]').textContent.includes('匹配 '+choices.length+' 题'));
click('dialog button[type=submit]');await delay();
for(const id of w.location.hash.split('/').pop().split(','))assert(choices.some(item=>item.id===id));

assert(w.location.hash.startsWith('#practice/chinese/'));assert.equal(w.location.hash.split(',').length,3);assert(qs('.practice-frame'));
set('.practice-body textarea','我的笔记 <script>测试</script>');assert(!w.localStorage.getItem('jobwin.phase1.notes'));
click('保存草稿');click('收藏');click('标为已学');click('下一题');assert(!qs('.practice-body textarea').value);click('上一题');assert.equal(qs('.practice-body textarea').value,'我的笔记 <script>测试</script>');click('下一题');click('下一题');click('本组回顾');assert.equal(all('.review-row').length,3);
await go('#progress/favorite');assert.equal(all('.favorites a').length,1);
const copy=page('#chinese/notes',{...w.localStorage});await delay();
assert.equal(copy.all('.question').length,1);
copy.click('.question summary'); await delay();assert(copy.qs('.question-body'));copy.click('.question-actions a');await delay();assert.equal(copy.qs('.practice-body textarea').value,'我的笔记 <script>测试</script>');copy.click('删除草稿');assert.equal(copy.qs('.practice-body textarea').value,'');copy.w.close();
await go('#foreign/favorite');assert.equal(all('.question').length,0);
click('查看全部题目');
const countMatches=(items,n)=>assert(qs('.title-count p').textContent.includes(n+' / '+size(items)),qs('.title-count p').textContent);
for(const market of ['foreign','chinese']){
 const {questions,latestBatch,latestSet}=banks[market];
 if(market==='chinese')await go('#chinese');
 click('[name=recent]');countMatches(questions,size(questions.filter(q=>latestSet ? q.batch===latestSet : q.addedOn===latestBatch)));
 click('.filter-actions .text-button');assert.equal(all('.question').length,10);
 if(market==='foreign'){
   set('[name=query]','client');assert(all('.question').length>0);
   set('[name=query]','xxxxxx133444');assert.equal(all('.question').length,0);click('.filter-actions .text-button');
   set('[name=roleFamily]','销售');countMatches(questions,size(questions.filter(q=>q.roleFamily==='销售')));
   set('[name=position]','客户经理');assert(all('.question').length);set('[name=roleFamily]','技术');assert.equal(qs('[name=position]').value,'');click('.filter-actions .text-button');
   set('[name=round]','录用沟通');countMatches(questions,size(questions.filter(q=>q.round==='录用沟通')));click('.filter-actions .text-button');
 }
 const seen=new Set();
 for(const group of ['full','quick','follow']){
   click('[data-kind='+group+']');
   const expected=questions.filter(q=>group==='quick'?q.kind==='quick':q.kind!=='quick');
   countMatches(questions,group==='follow'?size(questions)-questions.length:expected.length);
   do{
     for(const card of all('.question')){
       const id=card.dataset.id;
       assert(!seen.has(id));seen.add(id);card.open=true;
     }
     await delay(15);
     for(const q of all('.question')){
       const detail=q.querySelector('.question-body');assert(detail,q.dataset.id);
       if(group==='follow'){
         assert(detail.querySelector('.case-context a'));
         assert(!detail.textContent.includes('undefined'));
         assert(detail.querySelector('.wb-follow-answer p'));
         if(market==='foreign')assert(detail.querySelector('.wb-follow-answer p[lang=en]'));
       }else{
         assert(detail.querySelector('.answer-block p'));
         if(market==='foreign')assert(detail.querySelector('.answer-block p[lang=en]'));
         assert.equal(detail.querySelectorAll('.wb-guide section:first-of-type .wb-pair').length,3);
         assert(detail.querySelectorAll('.wb-guide .wb-table tbody tr').length===3);
         if(group==='full'){
           assert(detail.querySelector('.answer-extra a'));
           if(q.dataset.id.startsWith('foreign-wb-')){
             assert(detail.querySelectorAll('.wb-guide ol li').length>=3);
             assert.equal(detail.querySelectorAll('.wb-table tbody tr').length,3);
           }else assert(detail.querySelector('.answer-extra li'));
           assert(detail.textContent.includes('常见错误'));
         }
       }
     }
     if(!button('下一页')||button('下一页').disabled)break;
     click('下一页');
   }while(true);
 }
 assert.equal(seen.size,size(questions));
 assert(questions.every(q=>seen.has(q.id)));
 if(market==='foreign'){click('朗读问题');assert(qs('.question-body').textContent.includes('不支持朗读'));}
}
for(const [market,bank] of Object.entries(banks)){
  await go('#'+market+'/latest');
  const recent=bank.questions.filter(q=>q.batch===bank.latestSet);
  assert(qs('[name=recent]').checked);
  countMatches(bank.questions,size(recent));
  assert(qs('.main-filters [name=position]'));
  assert(all('.question').every(card=>recent.some(q=>q.id===card.dataset.id)));
  const sample=recent.find(q=>q.roleFamily==='数据');
  set('[name=roleFamily]',sample.roleFamily);
  set('[name=position]',sample.position);
  const subset=recent.filter(q=>q.roleFamily===sample.roleFamily&&q.position===sample.position);
  countMatches(bank.questions,size(subset));
  assert(subset.length>=2);
  click('.filter-actions .text-button');
  assert(!qs('[name=recent]').checked&&qs('[name=position]').value==='');
}
const oldId='foreign-b-dashboard-stale';
const returning=page('#foreign/notes',{'jobwin.phase1.notes':JSON.stringify({[oldId]:'保留我的旧稿'}),'jobwin.phase1.favorite':JSON.stringify([oldId]),'jobwin.phase1.learned':JSON.stringify([oldId])});
await delay();
assert.equal(returning.qs('.question').dataset.id,oldId);
assert.match(returning.qs('.question .status-tag').textContent,/已收藏.*已学.*有草稿/);
await returning.go('#practice/foreign/'+oldId);
assert.equal(returning.qs('textarea').value,'保留我的旧稿');
returning.w.close();
await go('#chinese/civil');assert.equal(qs('[name=companyType]').value,'公务员');
await go('#chinese/soe');assert.equal(qs('[name=companyType]').value,'国企央企');
await go('#foreign/follow');click('.question summary');await delay();
const child=qs('.question').dataset.id;
click('收藏');click('.question-actions a');await delay();
assert(w.location.hash.endsWith(child));assert(qs('.practice-body .case-context'));
set('.practice-body textarea','独立追问草稿');click('保存草稿');
await go('#foreign/favorite');assert.equal(qs('.question').dataset.id,child);
await go('#chinese/quick');assert.equal(qs('[data-kind=quick]').getAttribute('aria-pressed'),'true');
const jump=qs('[aria-label=题库页码]');jump.value=jump.max;jump.dispatchEvent(new w.Event('change'));
assert(button('下一页').disabled);click('上一页');assert(!button('下一页').disabled);
await go('#foreign/foreign-b-dashboard-stale');assert.equal(qs('.question[open]').dataset.id,'foreign-b-dashboard-stale');assert(qs('.question[open] .answer-content'));
await go('#resume/foreign');assert.equal(qs('#jw-resume-market').value,'foreign');
set('#jw-resume-role','数据');set('#jw-resume-text','目标岗位：Data Analyst\n工作经历：整理客户数据\n项目经验：分析用户数据'); click('应用到编辑器');click('#jw-resume-facts-confirm'); click('生成练习提纲');assert(qs('.jw-tool-practice a').getAttribute('href').startsWith('#foreign/'));assert(!w.localStorage.getItem('jobwin.phase1.resumeDraft'));
await go('#recruitment/chinese');assert.equal(all('.jw-tool-channel').length,require('../data/recruiting.json').channels.filter(c=>c.market==='chinese').length);
await go('#recruitment/foreign');assert.equal(all('.jw-tool-channel').length,7);
await go('#english');assert.equal(all('.phrase-card').length,8);
assert.match(qs('.phrase-card h2').textContent,/tell me a little about yourself/i);
click('.ie-bar button:nth-of-type(2)');assert.equal(all('.phrase-card').length,8);
click('.ie-bar button:nth-of-type(3)');assert.equal(all('.phrase-card').length,8);click('.ie-pages button');assert.equal(all('.phrase-card').length,12);
click('标为掌握');assert.equal(all('.phrase-card [aria-pressed=true]').length,1);
await go('#progress');click('清除学习记录');assert(!w.localStorage.getItem('jobwin.phase1.learned'));assert(w.localStorage.getItem('jobwin.phase1.notes'));click('删除全部练习草稿');assert(!w.localStorage.getItem('jobwin.phase1.notes'));w.close();
const offline=page('#foreign',{},true,true);await delay();
offline.click('#jw-language');await delay();
assert.equal(offline.all('.speech-fields select option').length,2);offline.set('.speech-fields select','Test UK en-GB');offline.click('.question summary');await delay();
offline.click('朗读问题');assert.equal(offline.w.speechSynthesis.last.lang,'en-GB');assert(offline.w.speechSynthesis.speaking);offline.click('停止');assert(!offline.w.speechSynthesis.speaking);
offline.click('收藏');assert(offline.qs('footer').textContent.includes('限制'));offline.click('朗读答案');assert(offline.w.speechSynthesis.speaking);await offline.go('#chinese');assert(!offline.w.speechSynthesis.speaking);offline.w.close();
assert.deepEqual(errors,[]);console.log('All end-to-end DOM scenarios passed');
})().catch(e=>{console.error(e);process.exitCode=1});

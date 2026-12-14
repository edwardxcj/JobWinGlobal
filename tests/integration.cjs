process.chdir(require('node:path').join(__dirname, '..'));
const {JSDOM}=require('jsdom'),fs=require('fs'),assert=require('assert').strict
const html=fs.readFileSync('preview.html','utf8'),errors=[];
const delay=(n=35)=>new Promise(r=>setTimeout(r,n));
function page(hash,storage={},local=false,voice=false) {
 const dom=new JSDOM(html,{url:(local?'file:///jobwin.html':'https://localhost/index.html')+hash,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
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
assert.equal(all('.path-card').length,2);assert(qs('.path-card.foreign').textContent.includes('82'));assert(qs('.path-card.chinese').textContent.includes('40'));
assert(all('img').every(i=>i.src.startsWith('data:image/svg+xml')));

click('.start');assert.equal(qs('dialog select[name=role]').children.length,19); click('input[value=chinese]');set('dialog select[name=role]','公共服务');click('dialog button[type=submit]');await delay();

assert(w.location.hash.startsWith('#practice/chinese/'));assert.equal(w.location.hash.split(',').length,3);assert(qs('.practice-frame'));
set('.practice-body textarea','我的笔记 <script>测试</script>');assert(!w.localStorage.getItem('jobwin.phase1.notes'));
click('保存草稿');click('收藏');click('标为已学');click('下一题');assert(!qs('.practice-body textarea').value);click('上一题');assert.equal(qs('.practice-body textarea').value,'我的笔记 <script>测试</script>');click('下一题');click('下一题');click('本组回顾');assert.equal(all('.review-row').length,3);
await go('#progress/favorite');assert.equal(all('.favorites a').length,1);
const copy=page('#chinese/notes',{...w.localStorage});await delay();
assert.equal(copy.all('.question').length,1);
copy.click('.question summary'); await delay();assert(copy.qs('.question-body'));copy.click('.question-actions a');await delay();assert.equal(copy.qs('.practice-body textarea').value,'我的笔记 <script>测试</script>');copy.click('删除草稿');assert.equal(copy.qs('.practice-body textarea').value,'');copy.w.close();
await go('#foreign/favorite');assert.equal(all('.question').length,0);
click('查看全部题目');
click('[name=recent]');assert(qs('.title-count p').textContent.includes('12 / 82'));
click('.filter-actions .text-button');assert.equal(all('.question').length,10);set('[name=query]','client');assert(all('.question').length>0);
set('[name=query]','xxxxxx133444');assert.equal(all('.question').length,0);click('.filter-actions .text-button');
set('[name=roleFamily]','销售');assert.equal(all('.question').length,4);
set('[name=position]','客户经理');assert(all('.question').length);set('[name=roleFamily]','技术');assert.equal(qs('[name=position]').value,'');click('.filter-actions .text-button');
set('[name=round]','录用沟通');assert.equal(all('.question').length,1);click('.filter-actions .text-button');
while(button('显示更多题目'))click('显示更多题目');
assert.equal(all('.question').length,82);
for(const card of all('.question')) card.open=true;
await delay(180);assert.equal(all('.question-body').length,82);
assert(all('.question').every(q=>q.querySelector('.answer-block p[lang=en]')&&q.querySelector('.answer-extra a')&&q.querySelector('.answer-extra li')));click('朗读问题');assert(qs('.question-body').textContent.includes('不支持朗读'));
await go('#chinese');click('[name=recent]');assert(qs('.title-count p').textContent.includes('28 / 40'));
click('.filter-actions .text-button');while(button('显示更多题目'))click('显示更多题目');
assert.equal(all('.question').length,40);for(const card of all('.question'))card.open=true;
await delay(120);assert.equal(all('.question-body').length,40);
assert(all('.question').every(q=>q.querySelector('.answer-block p')&&q.querySelector('.answer-extra a')&&q.textContent.includes('常见错误')));
await go('#foreign/foreign-b-dashboard-stale');assert.equal(qs('.question[open]').dataset.id,'foreign-b-dashboard-stale');assert(qs('.question[open] .answer-content'));
await go('#resume/foreign');assert.equal(qs('#jw-resume-market').value,'foreign');
set('#jw-resume-role','数据');set('#jw-resume-text','目标岗位：Data Analyst\n工作经历：整理客户数据\n项目经验：分析用户数据'); click('整理简历事实');click('#jw-resume-facts-confirm'); click('生成练习提纲');assert(qs('.jw-tool-practice a').getAttribute('href').startsWith('#foreign/'));assert(!w.localStorage.getItem('jobwin.phase1.resumeDraft'));
await go('#recruitment/chinese');assert.equal(all('.jw-tool-channel').length,require('../data/recruiting.json').channels.filter(c=>c.market==='chinese').length);
await go('#recruitment/foreign');assert.equal(all('.jw-tool-channel').length,7);
await go('#english');assert.equal(all('.phrase-card').length,8);
click('职场词汇');assert.equal(all('.phrase-card').length,12);
click('标为掌握');assert.equal(all('.phrase-card [aria-pressed=true]').length,1);
await go('#progress');click('清除学习记录');assert(!w.localStorage.getItem('jobwin.phase1.learned'));assert(w.localStorage.getItem('jobwin.phase1.notes'));click('删除全部练习草稿');assert(!w.localStorage.getItem('jobwin.phase1.notes'));w.close();
const offline=page('#foreign',{},true,true);await delay();
assert.equal(offline.all('.speech-fields select option').length,2);offline.set('.speech-fields select','Test UK en-GB');offline.click('.question summary');await delay();
offline.click('朗读问题');assert.equal(offline.w.speechSynthesis.last.lang,'en-GB');assert(offline.w.speechSynthesis.speaking);offline.click('停止');assert(!offline.w.speechSynthesis.speaking);
offline.click('收藏');assert(offline.qs('footer').textContent.includes('限制'));offline.click('朗读答案');assert(offline.w.speechSynthesis.speaking);await offline.go('#chinese');assert(!offline.w.speechSynthesis.speaking);offline.w.close();
assert.deepEqual(errors,[]);console.log('All end-to-end DOM scenarios passed');
})().catch(e=>{console.error(e);process.exitCode=1});

// Drive the release HTML with a synthetic account and public posting fixtures.
// No external requests and no real applications or account writes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const storage={},traffic=[],errors=[];
let rev=0;
const {window:w}=new JSDOM(html,{url:'https://www.jobwinglobal.com/#recruitment',runScripts:'dangerously',
  pretendToBeVisual:true,beforeParse(w){
    w.localStorage.setItem('jw-ui-language', 'zh-CN');
    w.confirm=()=>true;
    w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
    w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
    Object.assign(w,{Blob,Response,TextEncoder,TextDecoder,DecompressionStream});
    w.addEventListener('error',e=>errors.push(e.error));
    w.fetch=async(url,opts={})=>{
      if(url==='/api/me')return Response.json({owner:'tester',configured:true,verified:true,rev,data:storage});
      if(url==='/api/save'){
        const {key,value,rev:expected}=JSON.parse(opts.body);
        assert.equal(expected,rev);
        assert(['resumeDraft','applications'].includes(key));
        storage[key]=value;
        return Response.json({rev:++rev});
      }
      traffic.push([url,opts.body]);
      if(url.startsWith('/jobs/description/')){
        const [, , ,token,id]=url.split('/');
        return Response.json({id,token,description:'岗位职责\nSQL、Python 和 Excel 报表核对。'});
      }
      throw Error('Unexpected request '+url);
    };
  }});
const q=s=>w.document.querySelector(s);
const r=k=>q('#jw-resume-'+k);
const click=s=>{const el=q(s);assert(el&&!el.disabled,s);el.click();};
const fill=(field,v)=>{field.value=v;field.dispatchEvent(new w.Event('input',{bubbles:true}));};
const press=label=>{
  const b=Array.from(w.document.querySelectorAll('dialog[open] button')).find(el=>el.textContent===label);
  assert(b&&!b.disabled,label);
  b.click();
};
const wait=async f=>{
  for(let i=0;i<200;i++){
    if(errors.length)throw errors[0];
    if(f())return;
    await new Promise(ok=>setTimeout(ok,30));
  }
  throw Error('Timeout '+f+' '+q('.rc-message')?.textContent);
};
const closed=()=>!q('dialog[open]')&&!q('.rc-center[aria-busy]');
const current=()=>storage.resumeDraft.items[0];
async function run(){
  await wait(()=>q('.live-row .jw-tailor'));
  const job=q('.live-row h3').textContent;
  click('.live-row .jw-tailor');
  await wait(()=>q('.rc-opening strong')&&q('.rc-job-hint').textContent.includes('已带入'));
  assert.equal(q('.rc-opening strong').textContent,job);
  assert.equal(traffic.length,1);
  assert.equal(rev,0);
  assert(r('scan')&&r('file').accept.includes('image/png'));
  fill(r('text'),'林夏\n目标岗位：数据分析师\n工作经历\n青山科技有限公司 · 数据分析师\t2022.01 – 至今\n使用 SQL 生成 15 份月报。\n专业技能\nExcel、SQL');
  click('.ri-submit button');
  assert.equal(r('fact-target').value,'数据分析师');
  click('.rc-tailor');
  assert(q('.rp-jd').value.includes('Python'));
  assert.equal(q('.rp-target').value,job);
  fill(q('.rp-jd'),'SQL、Excel 和 Python。仅在本窗保留 JD-FIXTURE');
  // A title alone is not an improvement. Don't write a clone of this CV.
  assert.match(q('.rp-preview.rp-none').textContent,/没有改动正文/);
  assert(q('.rp-footer .rc-primary').disabled);
  q('.rp-footer .rc-primary').click();
  assert.equal(rev,0);
  press('补充一条真实经历');
  fill(q('.rp-fact'),'• ');
  assert(q('.rp-supplement button').disabled);
  const detail='使用 Excel 核对 12 家门店的销售明细。';
  fill(q('.rp-fact'),detail);
  press('加入本段');
  assert(q('.rp-preview').textContent.includes(detail));
  press('保存为新版本');
  assert.equal(rev,0);
  assert(!q('.rp-footer .ra-agree').hidden);
  click('.rp-footer .ra-agree input');
  press('保存为新版本');
  await wait(()=>closed()&&storage.resumeDraft?.items.length===2);
  const [copy,original]=storage.resumeDraft.items;
  assert.notEqual(original.id,copy.id);
  assert.equal(original.contact.target,'数据分析师');
  assert.equal(original.job,null);
  assert(!original.groups.experience[0].details.includes(detail));
  assert(copy.groups.experience[0].details.includes(detail));
  click('.rc-message .rc-btn');
  assert(q('.rv-pair')&&q('.rv-diff').textContent.includes(detail));
  click('.rv-dialog [aria-label="关闭"]');
  assert.equal(copy.job.title,job);
  assert.equal(copy.contact.target,job);
  assert(!JSON.stringify(storage).includes('JD-FIXTURE'));
  assert(!JSON.stringify(storage).includes('Python'));
  assert(!storage.applications);
  click('#jw-resume-mock');
  press('开始模拟');
  fill(q('.rm-dialog textarea'),'REPLY-FIXTURE');
  press('查看追问');
  assert(q('.rm-more'));
  click('.rm-dialog [aria-label="关闭"]');
  click('#jw-resume-record');
  assert(q('.jw-app-dialog').textContent.includes(copy.title));
  press('保存记录');
  await wait(()=>storage.applications);
  assert.equal(storage.applications.length,1);
  assert.equal(storage.applications[0].resumeId,copy.id);
  assert.equal(storage.applications[0].status,'准备投递');
  click('#jw-resume-style');
  press('适配 1 页');
  press('应用排版');
  click('[data-template="timeline"]');
  for(let i=0;i<7;i++){
    fill(r('city'),'城市'+i);
    click('#jw-resume-save');
    await wait(()=>closed()&&current().contact.city==='城市'+i);
  }
  assert.equal(current().history.length,5);
  assert.equal(current().history[0].contact.city,'城市5');
  assert.equal(current().template,'timeline');
  assert(current().history.every(item=>!('history' in item)&&!('text' in item)));
  click('#jw-resume-versions');
  assert(q('.rv-diff').textContent.includes('城市5'));
  assert(q('.rv-diff').textContent.includes('城市6'));
  press('恢复为独立副本');
  await wait(()=>closed()&&storage.resumeDraft.items.length===3);
  assert.equal(current().contact.city,'城市5');
  assert.deepEqual(current().history,[]);
  assert.equal(storage.resumeDraft.items[1].contact.city,'城市6');
  w.location.hash='#recruitment/applications';
  await wait(()=>q('.jw-app-table .jw-tailor'));
  click('.jw-app-table .jw-tailor');
  await wait(()=>r('city'));
  assert.equal(r('city').value,'城市6');
  click('#jw-resume-record');
  press('保存记录');
  await wait(closed);
  assert.equal(storage.applications.length,1);
  click('#jw-resume-versions');
  press('清空本份历史');
  await wait(closed);
  assert.equal(storage.resumeDraft.items.find(d=>d.id===copy.id).history.length,0);
  assert(!JSON.stringify(storage).includes('REPLY-FIXTURE'));
  assert(traffic.every(([url,body])=>url.startsWith('/jobs/description/')&&!body&&!url.includes('林夏')));
  assert.deepEqual(errors,[]);
  console.log('Jobs → import → tailored copy → practice → application → bounded history → restore and reopen passed.');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>w.close());

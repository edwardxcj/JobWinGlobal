// Synthetic file and mock APIs only. Verify the exact release client.
const fs=require('node:fs'),assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const calls=[],saved=[],errors=[];
const {window:w}=new JSDOM(html,{url:'https://www.jobwinglobal.com/#resume',runScripts:'dangerously',pretendToBeVisual:true,
  beforeParse(w){
    w.localStorage.setItem('jw-ui-language', 'zh-CN');
    w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.confirm=()=>true;
    w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
    w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
    w.addEventListener('error',e=>errors.push(e.error));
    Object.assign(w,{TextDecoder,TextEncoder,Blob,Response,DecompressionStream});
    w.fetch=async(path,init)=>{
      const body=JSON.parse(init.body);
      if(path==='/api/me')return Response.json({owner:'demo',verified:true,rev:0,configured:true,data:{}});
      if(path==='/api/save'){
        assert.equal(body.key,'resumeDraft');saved.push(body.value);
        return Response.json({rev:saved.length});
      }
      assert.equal(path,'/resume-gpt');
      calls.push(body);
      if(body.action==='status')return Response.json({available:true});
      assert.equal(body.action,'polish');
      return Response.json({rewrite:'• 分析 6 次推送结果。',reason:'突出可核实结果。',question:'分析结论用在什么地方？'});
    };
  }});
const q=s=>w.document.querySelector(s),r=k=>q('#jw-resume-'+k);
async function until(condition){
  for(let i=0;i<120;i++){
    if(errors.length)throw errors[0];
    if(condition())return;
    await pause(20);
  }
  throw Error('Timeout '+condition+' '+q('.import-status')?.textContent);
}
function click(s){
  const el=q(s);assert(el&&!el.disabled,s);el.click();
}
function input(el,value){
  el.value=value;
  el.dispatchEvent(new w.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
}
async function run(){
  await until(()=>r('text'));
  const {resumeWord}=await import('../modules/resumeWord.js');
  const {resumeData}=await import('../modules/resumeData.js');
  const model=resumeData.example('classic','zh');
  const bytes=await resumeWord(model);
  assert.equal(q('.rc-work').dataset.tab,'import');
  const upload=r('file');
  Object.defineProperty(upload,'files',{value:[{name:'本机样本.docx',size:bytes.byteLength,
    arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)}]});
  upload.dispatchEvent(new w.Event('change'));
  await until(()=>q('.ri-select small'));
  assert.equal(r('name').value,'');
  assert.match(q('.ri-review').textContent,/工作经历 · 2 段/);
  click('.ri-submit .rc-soft');
  assert.equal(q('.ra-before').textContent,model.sections.find(s=>s.title==='工作经历').items[0].details);
  click('.ra-dialog button[aria-label="关闭"]');
  assert.equal(r('name').value,'林知夏');
  assert.equal(r('fact-experience-1-org').value,'北岸工作室');
  assert.equal(r('fact-experience-position').value,'产品数据分析师');
  assert.equal(r('fact-experience-dates').value,'2023.07 – 2026.06');
  click('.rc-message button');
  assert.equal(q('.rc-work').dataset.tab,'import');
  assert.equal(r('name').value,'');
  assert.equal(saved.length+calls.length,0);
  const sample='林青\n产品运营专员\n广州 | qing@example.org | 13800000000\n工作经历\n明湖科技有限公司  ·  产品运营专员\t2022.09 – 至今\n• 跟进客户问题，负责每周发布简报。\n• 通过 SQL 筛选活跃用户，对比 6 次推送效果。\n远山科技有限公司  ·  运营实习生\t2021.09 – 2022.08\n• 负责产品反馈分析。\n教育经历\n海星大学  ·  新闻学本科\t2017.09 – 2021.06\n专业技能\nExcel、SQL、Tableau\n兴趣爱好：乐器';
  input(r('text'),sample);
  input(q('.ri-remap select'),'summary');
  await until(()=>q('.rc-sheet').textContent.includes('乐器'));
  click('.ri-choices .ri-check:last-child input');
  await until(()=>!q('.rc-sheet').textContent.includes('Tableau'));
  click('.ri-submit button');
  assert.equal(r('fact-summary').value,'兴趣爱好：乐器');
  assert.equal(r('fact-skills').value,'');
  assert.equal(r('fact-experience-1-org').value,'远山科技有限公司');
  assert.equal(r('fact-experience-dates').value,'2022.09 – 至今');
  assert.deepEqual(calls,[]);
  click('#jw-resume-save');
  await until(()=>saved.length===1&&!q('[aria-busy=true]'));
  assert.equal(saved[0].items[0].text,'');
  assert(!JSON.stringify(saved).includes('Tableau'));
  click('[data-section=experience] .rc-polish');
  const area=q('.rt-compare textarea');
  const first=r('fact-experience').value;
  assert.equal(q('.ra-before').textContent,first);
  click('.rt-local summary');
  input(q('.rt-local textarea'),'SQL、Docker');
  assert.match(q('.rt-match').textContent,/SQL/);
  assert.match(q('.rt-match .ra-missing').textContent,/Docker/);
  click('.rt-local button');
  assert.match(area.value.split('\n')[0],/SQL/);
  assert(!area.value.includes('Docker'));
  assert.deepEqual(calls,[]);
  click('.rt-more summary');
  await until(()=>!q('.rt-remote').hidden);
  assert.deepEqual(calls,[{action:'status'}]);
  assert(!/明湖科技|远山科技|林青|13800000000|qing@/.test(q('.rt-box [readonly]').value));
  const consent=q('.rt-remote input'),send=q('.rt-remote button');
  assert(send.disabled);
  consent.click();assert(!send.disabled);
  input(q('.rt-more input[type=text]'),'运营');assert(send.disabled&&!consent.checked);
  consent.click();send.click();
  await until(()=>area.value.includes('分析 6 次推送结果'));
  assert.equal(calls.length,2);assert.equal(calls[1].consent,true);
  assert.equal(calls[1].text,first);
  assert.equal(calls[1].role,'运营');assert.equal(calls[1].jd,'SQL、Docker');
  assert.doesNotMatch(JSON.stringify(calls),/明湖科技|远山科技|林青|13800000000|qing@/);
  assert.equal(r('fact-experience').value,first);
  const apply=q('.ra-row .rc-primary');assert(apply.disabled);
  click('.ra-agree input');apply.click();
  assert.equal(r('fact-experience').value,'• 分析 6 次推送结果。');
  click('.rc-message button');
  assert.equal(r('fact-experience').value,first);
  click('[data-view=import]');
  input(r('text'),'Name: Ava Chen\nTarget role: Designer\nSkills: Figma');
  click('.ri-submit button');
  assert.equal(r('name').value,'Ava Chen');
  assert.equal(r('fact-experience').value,'');
  assert.equal(r('language').value,'en');
  click('#jw-resume-save');
  await until(()=>saved.length===2&&!q('[aria-busy=true]'));
  assert.equal(saved[1].items.length,2);
  assert.deepEqual(saved[1].items[1],saved[0].items[0]);
  assert(!JSON.stringify(saved).includes('Docker'));
  assert.deepEqual(errors,[]);
  console.log('Release client passed DOCX, import review and undo, job matching, explicit GPT consent, fact check and separate saves.');
}
run().catch(err=>{console.error(err);process.exitCode=1;}).finally(()=>w.close());

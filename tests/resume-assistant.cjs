// Run against a built client. All account and optional AI calls stay in this process.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const {createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const sample=/林知夏|岚川科技|Lin Xia|River Studio|lin@example\.com/;
const advice='Describe the process for handling orders. <b>Keep the evidence.</b>';
const storage={},errors=[];
async function open(owner){
  let rev=0;
  const prompts=[],writes=[],calls=[],destroyed=[];
  const {window:w}=new JSDOM(html,{url:'https://www.jobwinglobal.com/#resume',
    runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.confirm=()=>true;
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      // jsdom 16 implements AbortSignal without its modern throwIfAborted method.
      w.AbortSignal.prototype.throwIfAborted??=function(){
        if(this.aborted)throw new w.DOMException('Aborted','AbortError');
      };
      w.addEventListener('error',e=>errors.push(e.error));
      Object.assign(w,{TextEncoder,TextDecoder,Blob,CanvasRenderingContext2D:function(){}});
      w.HTMLCanvasElement.prototype.getContext=function(){return (this.canvas??=createCanvas(this.width,this.height)).getContext('2d');};
      if(owner)w.LanguageModel={
        async availability(){return 'available';},
        async create(){
          return {async prompt(source){prompts.push(source);return advice;},destroy(){destroyed.push(true);}};
        },
      };
      w.fetch=async(url,opts)=>{
        calls.push(url);
        if(url==='/api/me')return Response.json({owner,name:owner,rev,configured:true,data:storage[owner]||{}});
        if(url!=='/api/save'||!owner)throw Error('Unexpected request '+url);
        const body=JSON.parse(opts.body);
        assert.equal(body.owner,owner);
        assert.equal(body.key,'resumeDraft');
        assert.equal(body.rev,rev);
        writes.push(body.value);
        storage[owner]={resumeDraft:body.value};
        return Response.json({rev:++rev});
      };
    }});
  const q=s=>w.document.querySelector(s),r=k=>q('#jw-resume-'+k);
  const button=label=>[...w.document.querySelectorAll('.rc-center button')].find(b=>b.textContent.trim()===label);
  const enter=(el,value)=>{
    assert(el,'Missing field');
    assert(!el.disabled,el.getAttribute('aria-label'));
    el.value=value;
    assert.equal(el.value,value);
    el.dispatchEvent(new w.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
  };
  const set=(key,value)=>enter(r(key),value);
  const field=label=>q('.ra-dialog [aria-label="'+label+'"]');
  function press(label){
    const b=button(label);
    assert(b&&!b.disabled&&!b.hidden,label);
    b.click();
  }
  async function until(test){
    for(let i=0;i<100;i++){
      if(errors.length)throw errors[0];
      if(test())return;
      await new Promise(resolve=>setTimeout(resolve,25));
    }
    throw Error('Timeout '+test+' '+(q('.ra-live')?.textContent||q('.rc-message')?.textContent||''));
  }
  const use=key=>{
    q('[data-assistant="'+key+'"]').click();
    const panel=q('.ra-dialog[open]');
    assert(panel,key);
    assert.doesNotMatch(panel.textContent,sample);
    return panel;
  };
  const close=()=>q('.ra-dialog [aria-label="关闭"]').click();
  function finish(){
    assert.deepEqual(errors,[]);
    assert.deepEqual(calls,['/api/me',...writes.map(()=>'/api/save')]);
    w.close();
  }
  await until(()=>q('.rc-sheet'));
  return {w,q,r,until,button,press,enter,set,field,use,close,finish,prompts,writes,destroyed};
}

async function account(){
  const a=await open('audit');
  const {q,r,until,button,press,enter,set,field,use,close}=a;
  assert.match(q('.rc-sheet').textContent,sample);
  for(const key of ['diagnosis','polish','translate','ats']){
    const panel=use(key);
    assert.match(panel.textContent,/先准备一份简历/);
    assert(!panel.querySelector('.ra-score, .ra-finding, textarea'));
    close();
  }
  const original='I was responsible for processing 24 orders.';
  const polished='Responsible for processing 24 orders.';
  const summary='I am a highly motivated team player';
  set('language','en');
  set('name','Casey Demo');
  set('email','private@example.org');
  set('fact-target','Data Analyst');
  set('fact-experience',original);
  set('fact-projects',summary);
  set('fact-skills','SQL');
  use('diagnosis');
  assert.match(q('.ra-score').textContent,/内容检查通过率/);
  assert(q('.ra-dialog').textContent.includes(summary));
  assert.match(q('.ra-finding').textContent,/用经历说明优势/);
  await until(()=>!button('生成深度建议').hidden);
  assert.equal(a.prompts.length,0);
  press('生成深度建议');
  await until(()=>q('.ra-answer').textContent===advice);
  assert(!q('.ra-answer b'));
  assert.equal(a.prompts.length,1);
  assert(a.prompts[0].includes(original));
  assert.doesNotMatch(a.prompts[0],/Casey Demo|private@example/);
  assert.doesNotMatch(a.prompts[0],sample);
  assert.equal(a.destroyed.length,1);
  close();

  use('ats');
  assert.match(q('.ra-score').textContent,/机器可读性检查通过率/);
  const rate=q('.ra-score b').textContent;
  assert.match(q('.ra-dialog pre').textContent,/processing 24 orders/);
  press('对照岗位关键词');
  assert.match(q('.ra-matches').textContent,/请先粘贴/);
  enter(field('岗位要求（选填）'),'SQL, Docker, SQL');
  press('对照岗位关键词');
  const tags=[...q('.ra-matches').querySelectorAll('.ra-pills')];
  assert.deepEqual(tags.map(t=>t.textContent),['SQL','Docker']);
  assert.match(tags[0].previousElementSibling.textContent,/已提到/);
  assert.match(tags[1].previousElementSibling.textContent,/未在简历中识别/);
  assert.equal(q('.ra-score b').textContent,rate);
  close();
  use('ats');
  assert.equal(field('岗位要求（选填）').value,'');
  close();

  use('polish');
  const suggestion=field('建议稿（可编辑）');
  assert.equal(suggestion.value,polished);
  const consent=q('.ra-agree input');
  enter(suggestion,polished.replace('24','42'));
  assert.match(q('.ra-risk').textContent,/数字/);
  const apply=button('应用到这一段');
  assert(apply.disabled&&!q('.ra-agree').hidden);
  apply.click();
  assert.equal(r('fact-experience').value,original);
  consent.click();
  assert(!apply.disabled);
  enter(suggestion,polished.replace('24','60'));
  assert(apply.disabled&&!consent.checked);
  press('恢复基础建议');
  assert.equal(suggestion.value,polished);
  assert.equal(r('fact-experience').value,original);
  press('应用到这一段');
  assert.equal(r('fact-experience').value,polished);
  assert.equal(r('fact-projects').value,summary);
  press('撤销润色');
  assert.equal(r('fact-experience').value,original);
  assert.equal(a.writes.length,0);

  await translate(a,'zh');
  await until(()=>a.writes.length>0&&!q('.rc-center[aria-busy]'));
  const library=a.writes.at(-1);
  assert.equal(library.items.length,2);
  const source=library.items.find(d=>d.language==='en');
  const copy=library.items.find(d=>d.language==='zh');
  assert.notEqual(source.id,copy.id);
  assert.equal(source.contact.target,'Data Analyst');
  assert.equal(copy.contact.target,'数据分析师');
  for(const item of [source,copy]){
    assert.equal(item.contact.email,'private@example.org');
    assert.equal(item.groups.experience[0].details,original);
    assert.equal(item.groups.projects[0].details,summary);
  }
  assert.doesNotMatch(JSON.stringify(a.writes),sample);
  assert.doesNotMatch(JSON.stringify(a.writes),/Docker|Keep the evidence/);
  a.finish();
  const restored=await open('audit');
  assert.equal(restored.q('.rc-count').textContent,'2');
  assert.equal(restored.r('fact-experience').value,original);
  restored.finish();
}

async function translate(a,target){
  const {field,enter,use,press,until,button,writes}=a;
  const before=writes.length;
  use('translate');
  enter(field('翻译为'),target);
  enter(field('翻译方式'),'terms');
  press('开始翻译');
  await until(()=>button('保存译文副本')&&!button('保存译文副本').disabled);
  assert.equal(writes.length,before);
  const translated=field('求职目标译文');
  assert.equal(translated.value,target==='en'?'Data Analyst':'数据分析师');
  const chosen=translated.closest('.ra-finding').querySelector('input');
  assert(chosen.checked);
  enter(translated,'');
  assert(button('保存译文副本').disabled);
  enter(translated,target==='en'?'Data Analyst':'数据分析师');
  press('保存译文副本');
}

// An edited, previously saved document has three versions after translation.
// The original keeps its ID. The unsaved changes appear in both new versions.
async function dirtyTranslation(){
  const a=await open('existing');
  const before='核对 14 份测试合同',after='核对 21 份测试合同';
  a.set('title','原始版本');
  a.set('language','zh');
  a.set('fact-target','数据分析师');
  a.set('fact-experience',before);
  a.r('save').click();
  await a.until(()=>a.writes.length===1&&!a.q('.rc-center[aria-busy]'));
  const original=a.writes[0].items[0];
  a.set('fact-experience',after);
  assert(a.q('.rc-status.rc-dirty'));
  await translate(a,'en');
  await a.until(()=>a.writes.length===2&&a.q('.rc-count').textContent==='3');
  const {items,activeId}=a.writes[1];
  assert.equal(new Set(items.map(item=>item.id)).size,3);
  assert.deepEqual(items.find(item=>item.id===original.id),original);
  const edited=items.find(item=>item.id!==original.id&&item.language==='zh');
  const translated=items.find(item=>item.id===activeId);
  assert.equal(edited.contact.target,'数据分析师');
  assert.equal(edited.groups.experience[0].details,after);
  assert.equal(translated.language,'en');
  assert.equal(translated.contact.target,'Data Analyst');
  assert.equal(translated.groups.experience[0].details,after);
  a.q('.rc-top .rc-btn').click();
  const list=[...a.w.document.querySelectorAll('.rc-listitem')];
  assert.equal(list.length,3);
  list.find(el=>el.textContent.includes(edited.title)).querySelector('.rc-actions button').click();
  assert.equal(a.r('fact-experience').value,after);
  assert.equal(a.r('language').value,'zh');
  a.finish();
}

async function guest(){
  const g=await open(null);
  assert.equal(g.q('.rc-count').textContent,'0');
  g.set('language','zh');
  g.set('fact-target','数据分析师');
  g.set('fact-experience','我负责日常客户沟通和订单跟进');
  g.use('diagnosis');
  assert(g.q('.ra-finding'));
  await g.until(()=>g.q('.ra-advanced').textContent.includes('不支持'));
  assert(g.button('生成深度建议').hidden);
  g.close();
  g.use('polish');
  g.press('应用到这一段');
  assert.equal(g.r('fact-experience').value,'负责日常客户沟通和订单跟进');
  await translate(g,'en');
  await g.until(()=>g.q('.rc-count').textContent==='2');
  assert.equal(g.writes.length,0);
  assert.deepEqual({...g.w.localStorage},{'jw-ui-language':'zh-CN'});
  assert.equal(g.w.sessionStorage.length,0);
  g.finish();
}

(async()=>{
  await account();
  await dirtyTranslation();
  await guest();
  console.log('Resume assistant passed diagnosis, local model mock, rewrite and undo, ATS, translations and guest isolation.');
})().catch(error=>{console.error(error);process.exit(1);});

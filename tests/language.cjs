// Test the actual Netlify bundle in an isolated browser with a synthetic guest.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const pause=()=>new Promise(resolve=>setTimeout(resolve,20));
async function run(previous){
  const errors=[],requests=[],confirmations=[];
  const {window:w}=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,
    url:'https://www.jobwinglobal.com/#home',beforeParse(w){
      if(previous)w.localStorage.setItem('jw-ui-language',previous);
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      w.addEventListener('error',e=>errors.push(e.error));
      w.confirm=message=>{confirmations.push(message);return false;};
      w.fetch=async path=>{
        requests.push(path);
        assert.equal(path,'/api/me');
        return Response.json({owner:previous?'test':null,rev:0,configured:true,verified:true,data:{}});
      };
    }});
  const q=s=>w.document.querySelector(s);
  const until=async test=>{
    for(let i=0;i<150;i++){
      if(errors.length)throw errors[0];
      if(test())return;
      await pause();
    }
    throw Error('Timed out: '+test);
  };
  const toggle=()=>q('#jw-language').click();
  const go=async(route,selector)=>{
    w.location.hash=route;
    await until(()=>q(selector));
    await pause();
  };
  try{
    await until(()=>q('.home-hero'));
    if(previous){
      assert.equal(w.document.documentElement.lang,previous);
      if(previous==='zh-CN'){
        assert.equal(q('.account-logout').textContent,'退出登录');
        assert.equal(w.document.title,'首页｜JobWin 职得');
        return;
      }
      assert.equal(q('.account-logout').textContent,'Log out');
      q('.account-logout').click();
      assert.match(confirmations[0],/Log out/);
      toggle();
      assert.equal(q('.account-logout').textContent,'退出登录');
      return;
    }
    const hero=q('.home-hero');
    assert.equal(w.document.documentElement.lang,'en');
    assert.equal(w.document.title,'Home | JobWin');
    assert.match(hero.textContent,/Interview with confidence/);
    assert.equal(q('.account-login').textContent,'Log in');
    assert.equal(w.localStorage.getItem('jw-ui-language'),null);
    toggle();
    const before=hero.textContent;
    assert.equal(w.document.documentElement.lang,'zh-CN');
    assert.equal(w.localStorage.getItem('jw-ui-language'),'zh-CN');
    assert.equal(q('.account-login').textContent,'登录');
    toggle();
    assert.equal(q('.home-hero'),hero);
    assert.equal(w.document.documentElement.lang,'en');
    assert.equal(w.localStorage.getItem('jw-ui-language'),'en');
    assert.equal(w.document.title,'Home | JobWin');
    assert.match(hero.textContent,/Interview with confidence/);
    assert.equal(q('.account-login').textContent,'Log in');
    assert.doesNotMatch(q('main').textContent,/[\u3400-\u9fff]/);
    toggle();
    assert.equal(hero.textContent,before);
    assert.equal(w.document.title,'首页｜JobWin 职得');
    toggle();
    q('.account-login').click();
    await until(()=>q('#access-title')?.textContent==='Welcome back');
    assert.equal(q('.access-reveal').getAttribute('aria-label'),'Show password');
    q('.forgot').click();
    await until(()=>q('#access-title').textContent==='Reset password');
    assert.equal(q('.request').textContent,'Send code');
    q('.jw-access .close').click();
    await go('chinese','.bank-head');
    const first=q('.question');
    first.querySelector('summary').click();
    await until(()=>first.querySelector('.wb-guide'));
    await pause();
    const summary=first.querySelector('summary strong'),answer=first.querySelector('.answer-block p');
    assert.match(summary.textContent,/township/i);
    const translated=answer.textContent;
    assert(translated.length>100);
    assert.doesNotMatch(translated,/[一-鿿]/);
    assert(!first.querySelector('[data-jw-translation]'));
    assert.match(first.querySelector('.wb-follow-answer p').textContent,/[A-Za-z]/);
    toggle();
    assert(first.open);
    assert.equal(summary.textContent,'从城市实习到乡镇窗口');
    assert.match(answer.textContent,/我跟社区做过一次便民活动/);
    toggle();
    assert.equal(q('.question'),first);
    assert.equal(answer.textContent,translated);
    await go('foreign','.bank-head.foreign');
    q('.question summary').click();
    await until(()=>q('.question-body .answer-block'));
    assert.match(q('.answer-block p[lang=en]').textContent,/spotting delays early/);
    assert(q('html[lang=en] .answer-block p.study-secondary'));
    toggle();
    assert.match(q('html[lang=zh-CN] .answer-block p.study-secondary').textContent,/这份工作/);
    toggle();
    const option=Array.from(w.document.querySelectorAll('main option')).find(el=>el.value==='数据');
    assert(option);
    const select=option.parentElement;
    select.value='数据';
    assert.equal(option.textContent,'Data');
    toggle();
    assert.equal(option.textContent,'数据');
    toggle();
    assert.equal(select.value,'数据');
    await go('workbook','.wb-row');
    assert.match(q('h1').textContent,/Practice/);
    assert.equal(q('.wb-row strong').textContent,'Tell me about yourself.');
    toggle();
    assert.equal(q('.wb-row strong').textContent,'请介绍一下你自己。');
    toggle();
    await go('recruitment','.atlas-region');
    await until(()=>q('.live-row h3'));
    const title=q('.live-row h3'), label=title.textContent;
    const href=q('.live-row .jw-tool-actions a').href;
    assert.doesNotMatch(label,/[一-鿿]/);
    assert.match(q('.live-row [data-jw-job=location]').textContent,/China/i);
    toggle();
    assert.match(title.textContent,/[一-鿿]/);
    toggle();
    assert.equal(title.textContent,label);
    assert.equal(q('.live-row .jw-tool-actions a').href,href);
    assert.equal(q('.atlas-hero h1').textContent,'Global job map');
    const keyword=q('#jw-jobs-keyword');
    keyword.value='数据分析';
    const board=q('#jw-jobs-board');
    const labels=Array.from(board.options,o=>o.value);
    toggle();toggle();
    assert.equal(keyword.value,'数据分析');
    assert.deepEqual(Array.from(board.options,o=>o.value),labels);
    assert.equal(board,q('#jw-jobs-board'));
    await go('recruitment/map','.nj-title h1');
    assert.equal(q('.nj-title h1').textContent,'Global jobs');
    assert.match(q('.nwm .nwm-en').textContent,/Tokyo/);
    await go('resume','#jw-resume-text');
    await until(()=>q('.rc-sheet'));
    assert.match(q('.rc-sheet').textContent,/Product Analyst/);
    toggle();
    assert.match(q('.rc-sheet').textContent,/产品数据分析师/);
    toggle();
    const input=q('#jw-resume-text');
    const raw='林夏\n目标岗位：数据分析师\n工作经历\n测试有限公司 · 运营专员\t2022.09 – 至今\n处理 35 次客户投诉。';
    input.value=raw;
    input.dispatchEvent(new w.Event('input',{bubbles:true}));
    await until(()=>q('.ri-submit button'));
    toggle();toggle();
    assert.equal(input.value,raw);
    q('.ri-submit button').click();
    await until(()=>q('#jw-resume-fact-experience')?.value.includes('35'));
    const editor=q('#jw-resume-fact-experience');
    editor.value='工作经历';
    editor.dispatchEvent(new w.Event('input',{bubbles:true}));
    await until(()=>q('.rc-sheet')?.textContent.includes('工作经历'));
    const original=q('.rc-sheet').textContent;
    for(let i=0;i<4;i++)toggle();
    assert.equal(q('.rc-sheet').textContent,original);
    assert.equal(editor,q('#jw-resume-fact-experience'));
    assert.equal(editor.value,'工作经历');
    assert.equal(w.document.title,'Resume center | JobWin');
    assert.equal(w.location.hash,'#resume');
    assert.equal(w.localStorage.length,1);
    assert.equal(confirmations.length,0);
    await pause();
  }finally{
    w.close();
    assert.deepEqual(errors,[]);
    assert.deepEqual(requests,['/api/me']);
  }
}
run().then(()=>run('en')).then(()=>run('zh-CN')).then(()=>console.log('Language defaults, toggle, persistence, account controls, filters, practice and unsaved resume passed.'))
  .catch(error=>{console.error(error);process.exitCode=1;});

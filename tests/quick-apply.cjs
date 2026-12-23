// Exercise the actual bundle with synthetic visitors and applications only.
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const html=require('node:fs').readFileSync(process.argv[2]||'dist/index.html','utf8');
const data={resumeDraft:{version:2,activeId:'a',items:[
  {id:'a',title:'Analytics CV',contact:{target:'Data Analyst',name:'Test A',email:'qa@example.org'},
    groups:{experience:[{position:'Data Analyst',details:'SQL and Excel'}],summary:[{details:'I build reports.'}]}},
  {id:'b',title:'Dev CV',contact:{target:'Software Engineer',name:'Test B'},needsReview:true}
]},notes:{preserve:'Existing draft'}};
const saves=[],errors=[],requests=[];
let copied='';
const sleep=()=>new Promise(done=>setTimeout(done,25));
async function run(guest){
  const {window:w}=new JSDOM(html,{url:'https://www.jobwinglobal.com/#recruitment/matches',runScripts:'dangerously',
    pretendToBeVisual:true,beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      Object.assign(w,{Blob,Response,TextEncoder,TextDecoder,DecompressionStream});
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.confirm=()=>true;
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      w.navigator.clipboard={writeText:async text=>{copied=text;}};
      w.addEventListener('error',e=>errors.push(e.error));
      w.fetch=async(path,opts={})=>{
        if(path==='/api/me')return Response.json({owner:guest?null:'test',configured:true,verified:true,rev:0,data:guest?{}:data});
        if(path==='/api/save'){
          assert(!guest);
          const change=JSON.parse(opts.body);
          saves.push(change);
          data[change.key]=change.value;
          return Response.json({rev:saves.length});
        }
        requests.push([path,opts.body]);
        return new Response('',{status:404});
      };
    }});
  const q=s=>w.document.querySelector(s),all=s=>Array.from(w.document.querySelectorAll(s));
  function click(s){const el=q(s);assert(el&&!el.disabled,s);el.click();}
  function fill(s,v){
    const el=q(s);assert(el,s);
    el.value=v;el.dispatchEvent(new w.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
  }
  async function wait(check){
    for(let i=0;i<230;i++){
      if(errors.length)throw errors[0];
      if(check())return;
      await sleep();
    }
    throw Error('Timed out '+check+' '+q('.qa-summary')?.textContent);
  }
  try{
    await wait(()=>q('#jw-match-panel:not([hidden])'));
    if(guest){
      assert(q('.qa-empty a[href="#resume"]'));
      click('#jw-available');await wait(()=>q('.live-row .qa-launch'));
      click('.live-row .qa-launch');assert(!q('.qa-info select'));
      fill('#qa-name','Guest');
      click('.qa-fields .qa-actions button');
      await sleep();click('.qa-close');click('.live-row .qa-launch');
      assert.equal(q('#qa-name').value,'Guest');
      assert(!JSON.stringify(w.localStorage).includes('Guest'));
      assert(!JSON.stringify(w.sessionStorage).includes('Guest'));
      assert(!q('.qa-modal .qa-download'));return;
    }
    await wait(()=>q('.qa-card'));
    assert(q('.qa-card .qa-reasons'));
    assert(all('.qa-card').length<=8);
    fill('.qa-settings [name=city]','NoSuchCity');
    await wait(()=>q('.qa-results .qa-empty'));
    fill('.qa-settings [name=city]','');
    await wait(()=>q('.qa-card'));
    click('#jw-language');
    await wait(()=>q('.qa-card .qa-launch')?.textContent==='Quick apply');
    assert.equal(q('#jw-matches').textContent,'Job matches');
    assert(!/[\u3400-\u9fff]/.test(q('.qa-settings').textContent));
    click('.qa-settings>.qa-btn');
    await wait(()=>saves.length===1);
    const url=q('.qa-card .qa-link').href;
    click('.qa-card .qa-launch');
    assert.equal(q('.qa-out').href,url);
    assert(q('.qa-out').rel.includes('noreferrer'));
    assert.equal(q('#qa-name').value,'Test A');
    assert.equal(q('#qa-intro').value,'I build reports.');
    assert.match(q('.qa-warn').textContent,/phone/i);
    fill('.qa-info select','b');
    assert.equal(q('#qa-name').value,'Test B');
    assert.equal(q('#qa-email').value,'');
    assert(!q('.qa-download'));
    fill('.qa-info select','a');
    assert(q('.qa-download'));
    fill('#qa-phone','12345');
    fill('#qa-salary','To discuss');
    click('.qa-email button');
    assert.equal(copied,'qa@example.org');
    assert.equal(saves.length,1);
    click('.qa-fields .qa-actions button');
    await wait(()=>saves.length===2);
    assert.equal(data.notes.preserve,'Existing draft');
    assert.equal(data.notes['$jobwin.applyProfile.v1'].salary,'To discuss');
    assert.equal(data.resumeDraft.items[0].contact.phone,undefined);
    q('.qa-out').addEventListener('click',e=>e.preventDefault());
    click('.qa-out');await sleep();assert(!data.applications);
    click('.qa-confirm');
    assert.equal(q('#jw-app-status').value,'已申请');
    assert(q('#jw-app-appliedOn').value);
    assert(!data.applications);
    click('.jw-app-dialog button[type=submit]');
    await wait(()=>data.applications?.length===1&&q('.qa-card'));
    assert.equal(data.applications[0].resumeId,'a');
    assert.equal(data.applications[0].url,url);
    assert(!all('.qa-card .qa-link').some(a=>a.href===url));
    click('#jw-available');
    const find=()=>all('.live-row .jw-tool-actions a').find(a=>a.href===url);
    fill('#jw-jobs-keyword',data.applications[0].title);
    await wait(()=>find());
    find().closest('article').querySelector('.qa-launch').click();
    assert(q('.qa-duplicate'));
    assert(!q('.qa-confirm'));
    assert.equal(q('#qa-phone').value,'12345');
    click('.qa-fields .qa-actions .qa-link');
    await wait(()=>!data.notes['$jobwin.applyProfile.v1'].salary);
    click('.qa-close');
    click('#jw-language');click('#jw-matches');
    await wait(()=>q('.qa-card .qa-launch')?.textContent==='快速投递');
    click('.qa-card .qa-launch');
    const specific=q('.qa-out').href;
    click('.qa-info .qa-link');
    await wait(()=>q('.rc-return-apply'));
    click('.rc-return-apply');
    await wait(()=>q('dialog.qa-modal[open]'));
    assert.equal(q('.qa-out').href,specific);
    assert.equal(q('.qa-info select').value,'a');
    click('.qa-close');
    assert(!JSON.stringify(requests).includes('qa@example.org'));
    assert(!w.location.href.includes('Test'));
  }finally{w.close();}
}
(async()=>{await run(false);await run(true);assert.deepEqual(errors,[]);console.log('Passed matches, English/Chinese, CV switching, guest, profile save/clear, manual confirmation and duplicate protection.');})()
.catch(error=>{console.error(error);process.exitCode=1;});

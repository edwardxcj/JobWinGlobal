// Test the deployed client with synthetic, isolated account data. No traffic goes to the site.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const {createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const legacy={text:'目标岗位：采购专员\n技能：Excel\n绝不导出原文',facts:{target:'采购专员',skills:'Excel',experience:'采购合同核对'},
  market:'chinese',role:'采购',language:'zh'};
const users={alice:{resumeDraft:structuredClone(legacy),savedJobs:['example']},bob:{},guest:{}};
const attempts=[],errors=[];
let deny=false;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function until(f){
  for(let i=0;i<75;i++){if(f())return;await wait(25);}
  throw new Error('Timeout '+f+' '+errors);
}
async function open(owner){
  let rev=0,blob,file;
  const {window:w}=new JSDOM(html,{url:'https://www.jobwinglobal.com/#resume',runScripts:'dangerously',pretendToBeVisual:true,
    beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.confirm=()=>true;
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      w.addEventListener('error',e=>errors.push(e.error));
      Object.assign(w,{TextEncoder,TextDecoder,Blob,CanvasRenderingContext2D:function(){}});
      w.HTMLCanvasElement.prototype.getContext=function(){return (this.canvas??=createCanvas(this.width,this.height)).getContext('2d');};
      w.HTMLCanvasElement.prototype.toBlob=function(...args){this.canvas.toBlob(...args);};
      w.URL.createObjectURL=b=>{blob=b;return 'blob:example';};
      w.URL.revokeObjectURL=()=>{};
      w.HTMLAnchorElement.prototype.click=function(){file=this.download;};
      w.fetch=async(url,opts)=>{
        const body=JSON.parse(opts.body);
        if(url==='/api/me')return Response.json({owner,name:owner,rev,configured:true,data:users[owner||'guest']});
        assert.equal(url,'/api/save');
        assert(owner);
        assert.equal(body.key,'resumeDraft');assert.equal(body.owner,owner);assert.equal(body.rev,rev);
        attempts.push(body);
        if(deny)return Response.json({error:'其他窗口有更新，请刷新页面'},{status:409});
        if(body.value)users[owner].resumeDraft=body.value;else delete users[owner].resumeDraft;
        return Response.json({rev:++rev});
      };
    }});
  const q=s=>w.document.querySelector(s),r=k=>q('#jw-resume-'+k);
  const click=s=>{const el=q(s);assert(el,s);el.click();};
  const set=(key,v)=>{
    const el=r(key);assert(el,key);
    el.value=v;el.dispatchEvent(new w.Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));
  };
  const save=async()=>{
    const count=attempts.length;
    r('save').click();
    if(owner)await until(()=>attempts.length>count);
    await until(()=>!q('.rc-center[aria-busy]'));
  };
  const download=async key=>{
    blob=file=null;r(key).click();
    await until(()=>file||q('.rc-message.rc-error'));
    assert(file,q('.rc-message').textContent);
    return [file,Buffer.from(await blob.arrayBuffer())];
  };
  await until(()=>q('.rc-sheet'));
  return {w,q,r,set,click,save,download};
}

(async()=>{
  let a=await open('alice');
  assert.equal(a.r('fact-target').value,'采购专员');
  assert.equal(a.r('fact-experience').value,'采购合同核对');
  assert.equal(a.r('text').value,legacy.text);
  assert.equal(attempts.length,0);
  assert.equal(a.q('.rc-count').textContent,'1');
  a.set('name','林溪');
  a.set('title','采购版');
  a.set('fact-experience-org','测试公司');
  a.click('[data-add=experience]');
  a.set('fact-experience-1-org','第二家公司');
  a.set('fact-experience-1-position','采购主管');
  a.set('fact-experience-1','审查采购申请');
  a.click('[aria-label="上移第 2 条工作经历"]');
  for(const k of ['corporate','formal','global','campus','executive','minimalInk','timeline','editorial','classic']){
    a.click('[data-template='+k+']');
    await wait(110);
    assert.equal(a.q('[data-template='+k+']').getAttribute('aria-pressed'),'true');
    assert.match(a.q('.rc-sheet').textContent,/第二家公司/);
    assert(!a.q('.rc-sheet').textContent.includes('绝不导出原文'));
  }
  const [doc,word]=await a.download('word');
  assert.equal(doc,'采购版.docx');assert.equal(word.toString('ascii',0,2),'PK');
  assert(word.includes('第二家公司'));assert(!word.includes('绝不导出原文'));assert(!word.includes('林知夏'));
  const [pdf,bytes]=await a.download('pdf');
  assert.equal(pdf,'采购版.pdf');assert(bytes.toString('ascii',0,5)==='%PDF-');
  assert.equal(attempts.length,0);
  await a.save();
  assert.equal(users.alice.resumeDraft.items[0].groups.experience[0].org,'第二家公司');
  a.click('.rc-top .rc-btn');a.click('.rc-listitem .rc-actions button:nth-child(2)');
  await until(()=>a.q('.rc-count').textContent==='2');
  a.set('name','周澄');a.set('title','采购专员英文版');a.set('language','en');a.click('[data-template=global]');
  await a.save();
  assert.equal(users.alice.resumeDraft.items[1].contact.name,'林溪');
  a.w.close();
  a=await open('alice');
  assert.equal(a.r('name').value,'周澄');assert.equal(a.r('language').value,'en');
  assert.match(a.q('.rc-sheet').textContent,/Work Experience/i);
  a.click('.rc-top .rc-btn');a.click('.rc-listitem:last-of-type .rc-actions button:first-child');
  assert.equal(a.r('name').value,'林溪');
  a.set('city','杭州');a.w.confirm=()=>false;
  a.click('.rc-top .rc-btn:last-child');assert.equal(a.r('city').value,'杭州');
  a.w.location.hash='#home';await wait(110);
  assert.equal(a.w.location.hash,'#resume');assert.equal(a.r('city').value,'杭州');
  a.w.confirm=()=>true;
  a.click('.rc-top .rc-btn');a.click('.rc-listitem:first-of-type .rc-delete');
  await until(()=>a.q('.rc-count').textContent==='1');
  assert.equal(a.r('name').value,'林溪');assert.equal(a.r('city').value,'杭州');
  assert.deepEqual(users.alice.savedJobs,['example']);
  a.click('.rc-top .rc-btn:last-child');
  assert.equal(a.r('name').value,'');assert(a.r('word').disabled&&a.r('pdf').disabled);
  a.click('[data-view=import]');
  a.set('text','姓名：程溪\n手机：135 0000 0099\n目标岗位：项目经理\n工作经历：项目排期\n技能：Excel\n<svg onload="throw 1">');
  a.click('.ri-submit .rc-primary');
  assert.equal(a.r('name').value,'程溪');assert.equal(a.r('fact-target').value,'项目经理');
  assert.equal(a.r('fact-experience').value,'项目排期');
  assert.equal(a.q('.rc-work').dataset.tab,'edit');
  a.click('[data-view=practice]');a.r('facts-confirm').click();a.click('.rc-coach .rc-primary');
  assert(a.q('.jw-tool-practice'));
  a.click('[data-view=edit]');a.set('fact-experience','内容跨页 '.repeat(1500));
  await until(()=>!a.q('[aria-label="下一页"]').disabled);
  a.click('[aria-label="下一页"]');assert.match(a.q('.rc-pages').textContent,/^2 /);
  a.click('[data-view=preview]');assert.equal(a.q('.rc-work').dataset.tab,'preview');
  a.click('[aria-label="放大预览"]');assert(a.q('.rc-dialog .rc-sheet:nth-child(2)'));a.click('[aria-label="关闭"]');
  deny=true;
  await a.save();
  assert(a.q('.rc-message.rc-error'));assert.equal(users.alice.resumeDraft.items.length,1);
  assert.equal(a.r('name').value,'程溪');
  a.w.close();deny=false;
  const b=await open('bob');
  assert.equal(b.q('.rc-count').textContent,'0');assert(!b.q('.rc-center').textContent.includes('林溪'));
  b.w.close();
  const g=await open(null),old=attempts.length;
  g.set('name','访客测试');await g.save();assert.equal(g.q('.rc-count').textContent,'1');
  assert.equal(attempts.length,old);assert.deepEqual({...g.w.localStorage},{'jw-ui-language':'zh-CN'});
  assert.match(g.q('.rc-message').textContent,/本页/);
  g.w.close();assert.deepEqual(errors,[]);
  console.log('Resume center passed. Legacy draft, nine templates, downloads, multi-version edits, isolation, import, practice, pagination, guest and conflict handling.');
})().catch(e=>{console.error(e);process.exit(1);});

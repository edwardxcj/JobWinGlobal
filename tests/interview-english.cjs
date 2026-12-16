// Smoke-test the built app without an account or external audio requests.
const {JSDOM}=require('jsdom');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const items=require('../data/english.json');
const interviews=items.filter(row=>row.type==='interview');
const errors=[],played=[],details=[];
const {window:w}=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,
  url:'https://www.jobwinglobal.com/#english',beforeParse(w){
    w.localStorage.setItem('jw-ui-language','en');
    w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.addEventListener('error',event=>errors.push(event.error));
    w.HTMLMediaElement.prototype.canPlayType=t=>t==='audio/mpeg'?'probably':'';
    w.HTMLMediaElement.prototype.play=function(){played.push(this);this.onplaying?.();return Promise.resolve();};
    w.HTMLMediaElement.prototype.pause=function(){this.pausedByApp=true;};
    w.HTMLMediaElement.prototype.load=()=>{};
    w.fetch=async (path,opts)=>{
      if(path==='/api/me')return Response.json({rev:0,configured:true,data:{}});
      const [,token,id]=path.match(/^\/jobs\/description\/(\w+)\/([\w-]+)$/)||[];
      if(!id)throw Error('Unexpected request');
      details.push(path);
      assert.equal(opts.credentials,'omit');
      return Response.json({id,token,description:'<p>岗位职责</p><p>任职要求</p><p>本科及以上学历</p><script>alert(false)</script>'});
    };
  }});
const q=s=>w.document.querySelector(s);
const all=s=>[...w.document.querySelectorAll(s)];
const pause=()=>new Promise(r=>setTimeout(r,32));
async function wait(test){
  for(let i=0;i<160;i++){
    await pause();
    if(errors.length)throw errors[0];
    if(test())return;
  }
  throw Error('Timed out: '+test);
}
async function run(){
  await wait(()=>q('.ie-studio'));
  const clips=JSON.parse(q('#data-voices').textContent);
  assert.equal(items.length,140);
  assert.equal(interviews.length,120);
  assert.equal(new Set(interviews.map(e=>e.questionId)).size,120);
  assert.equal(new Set(interviews.map(e=>e.kind)).size,10);
  assert.equal(Object.keys(clips).length,593);
  for(const entry of items){
    for(const text of [entry.expression,entry.example]){
      assert.match(clips[text],/^[a-f0-9]{16}$/);
      assert(fs.statSync('dist/data/voice/'+clips[text]+'.mp3').size>1800);
    }
  }
  assert.equal(played.length,0);
  assert.equal(q('.ie-results select').value,'jobwin-interview-ai');
  assert.equal(q('.ie-score progress').max,140);
  q('.ie-audio').click();
  const a=played[0],stale=a.onended;
  assert(a.src.endsWith(clips[interviews[0].expression]+'.mp3'));
  q('.ie-secondary').click();stale();
  assert(a.pausedByApp);
  assert(a.src.endsWith(clips[interviews[0].example]+'.mp3'));
  assert(q('.ie-example').open);
  assert(q('.ie-secondary.voice-playing'));
  const speed=q('.ie-results input[type=range]');
  speed.value='1.1';speed.dispatchEvent(new w.Event('input'));
  assert.equal(a.playbackRate,1.1);
  q('#jw-language').click();
  assert(!a.hasAttribute('src')&&!q('.voice-playing'));
  q('#jw-language').click();
  q('.ie-audio').click();
  a.onerror();await pause();
  assert.match(q('.phrase-card').textContent,/load the audio/);
  q('.ie-mark').click();await pause();
  assert.equal(q('.ie-score progress').value,1);
  const filter=q('.ie-controls select');
  for(let i=1;i<filter.options.length;i++){
    filter.selectedIndex=i;filter.dispatchEvent(new w.Event('change'));
    q('.ie-pages button').click();
    await pause();
    assert.equal(all('.phrase-card').length,12);
    for(const card of all('.phrase-card')){
      assert(card.querySelector('.ie-more'));
      for(const el of card.querySelectorAll('h2,summary,.ie-listen,.ie-mark,.ie-meta,.ie-more')){
        assert.doesNotMatch(el.textContent,/[\u3400-\u9fff]/);
      }
    }
  }
  q('.ie-audio').click();
  w.location.hash='workbook';await wait(()=>q('.wb-row'));
  assert(!a.hasAttribute('src'));
  q('.wb-row').click();await wait(()=>q('.wb-guide .wb-sound'));
  q('.wb-guide .wb-sound').click();
  assert(played.at(-1).src.includes('/data/voice/'));
  w.location.hash='recruitment';await wait(()=>q('.live-row'));
  const key=q('#jw-jobs-keyword');key.value='腾讯';
  key.dispatchEvent(new w.Event('input',{bubbles:true}));
  await wait(()=>q('.live-row .live-meta')?.textContent.includes('Tencent')&&q('.live-row .jw-posting-detail'));
  assert.equal(details.length,0);
  q('.live-row .jw-posting-detail summary').click();
  await wait(()=>q('.jw-posting-copy p')?.textContent==='Responsibilities');
  assert.equal(details.length,1);
  assert.match(q('.jw-posting-copy p:nth-child(3)').textContent,/Bachelor/);
  assert(!q('.jw-posting-copy script'));
  q('.jw-posting-copy button').click();
  assert(!q('.jw-posting-source').hidden);
  assert.match(q('.jw-posting-source').textContent,/任职要求/);
  q('#jw-language').click();
  assert.equal(q('.jw-posting-copy p').textContent,'岗位职责');
  assert.deepEqual(errors,[]);
  console.log('Interview practice, AI playback, all topics and on-demand bilingual posting details passed.');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>w.close());

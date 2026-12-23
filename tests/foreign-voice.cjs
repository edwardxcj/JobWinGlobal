// Run against a production bundle. A device voice is deliberately available:
// an accidental fallback to speechSynthesis must fail the neural-audio checks.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {JSDOM}=require('jsdom');
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8');
const {execFileSync}=require('node:child_process');
const first=require('../data/foreign.json').questions[0];
const core=require('../data/workbook/01.json')[0];
const errors=[],played=[],spoken=[];
const {window:w}=new JSDOM(html,{url:'https://www.jobwinglobal.com/#foreign',
  runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
    w.localStorage.setItem('jw-ui-language', 'zh-CN');
    w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
    w.addEventListener('error',event=>errors.push(event.error));
    w.fetch=async path=>{
      if(path==='/api/me')return Response.json({configured:true,rev:0,data:{}});
      errors.push(new Error('Unexpected request: '+String(path).slice(0,80)));
      return Response.error();
    };
    w.HTMLMediaElement.prototype.canPlayType=t=>t==='audio/mpeg'?'probably':'';
    w.HTMLMediaElement.prototype.play=function(){
      played.push({player:this,src:this.src});
      this.onplaying?.();
      return Promise.resolve();
    };
    w.HTMLMediaElement.prototype.pause=function(){this.pauseCount=(this.pauseCount||0)+1;};
    w.HTMLMediaElement.prototype.load=()=>{};
    w.SpeechSynthesisUtterance=class extends w.EventTarget{
      constructor(text){super();this.text=text;}
    };
    w.speechSynthesis={
      getVoices:()=>[{voiceURI:'device-en',name:'Device',lang:'en-US',default:true},
        {voiceURI:'device-zh',name:'本机',lang:'zh-CN'}],
      speak(u){spoken.push(u);this.speaking=true;u.dispatchEvent(new w.Event('start'));},
      cancel(){this.speaking=false;}
    };
  }});
const q=selector=>w.document.querySelector(selector);
const wait=async predicate=>{
  for(let n=0;n<100;n++){
    if(errors.length)throw errors[0];
    if(predicate())return;
    await new Promise(resolve=>setTimeout(resolve,25));
  }
  throw Error('Timed out: '+predicate);
};
const go=async(route,selector)=>{
  w.location.hash=route;
  await wait(()=>q(selector));
};
const action=label=>[...w.document.querySelectorAll('.question-actions button')].find(b=>b.textContent.trim()===label);
const voice=()=>q('.speech-fields select');
const ai='jobwin-interview-ai';
const clip=(text,role='af_heart')=>new URL('/data/voice/'+
  createHash('sha256').update(role+'|'+text).digest('hex').slice(0,16)+'.mp3',w.location.href).href;
async function play(button){
  assert(button,'Missing playback button');
  assert.equal(voice().value,ai);
  const count=played.length,deviceCount=spoken.length;
  button.click();
  await wait(()=>played.length>count||spoken.length>deviceCount);
  assert.equal(spoken.length,deviceCount,'AI mode unexpectedly used a device voice');
  const {src}=played.at(-1);
  assert.match(src,/\/data\/voice\/[a-f0-9]+\.mp3$/);
  return src;
}
async function run(){
  await wait(()=>q('.question'));
  // Assert every entry, including the final variants and shorter answers,
  // maps to the exact recorded wording and speaker in this release.
  const rows=JSON.parse(execFileSync(process.execPath,['scripts/foreign-speech.mjs'],{maxBuffer:4*1024*1024}));
  const index=JSON.parse(q('#data-bank-voices').textContent);
  assert.equal(rows.length,7049);
  assert.equal(index.length,16*rows.length);
  rows.forEach(([text,role],i)=>{
    const id=createHash('sha256').update(role+'|'+text).digest('hex').slice(0,16);
    assert.equal(index.slice(i*16,(i+1)*16),id,'Mismatched clip for '+text.slice(0,48));
  });
  assert.equal(q('.speech-settings .ie-ai').hidden,false);
  assert.equal(q('.speech-fields input[type=range]').value,'1');
  assert.equal(q('.question').dataset.id,'foreign-practice-first-project');
  q('.question summary').click();
  await wait(()=>q('.question-body'));
  assert.equal(played.length,0);
  const question=await play(action('朗读问题'));
  assert(action('朗读问题').classList.contains('voice-playing'));
  const interaction=played.at(-1).player;
  const pauses=interaction.pauseCount||0;
  const answer=await play(action('朗读答案'));
  assert.equal(question,clip(first.questionEn));
  assert(!action('朗读问题').classList.contains('voice-playing'));
  assert(action('朗读答案').classList.contains('voice-playing'));
  assert.equal(answer,clip(first.sampleAnswerEn,'am_michael'));
  assert(interaction.pauseCount>pauses,'The previous question kept playing');
  played.at(-1).player.onerror();
  assert.equal(spoken.length,0,'Failed audio must not switch voices automatically');
  q('#jw-language').click();
  await wait(()=>action('Play question'));
  assert.equal(await play(action('Play question')),question);
  const inEnglish=played.at(-1).player;
  q('#jw-language').click();
  assert(!inEnglish.hasAttribute('src'));
  await wait(()=>action('朗读问题'));
  const repeat=await play(action('朗读问题'));
  assert.equal(repeat,question);
  action('停止').click();
  assert(!played.at(-1).player.hasAttribute('src'));
  voice().value='device-en';
  voice().dispatchEvent(new w.Event('change'));
  action('朗读问题').click();
  assert.equal(spoken.at(-1).text,first.questionEn);
  assert(q('.speech-settings .ie-ai').hidden);
  voice().value=ai;
  voice().dispatchEvent(new w.Event('change'));
  assert(!w.speechSynthesis.speaking);

  await go('guide/foreign/'+first.id,'.wb-reader');
  assert.equal(await play(q('.wb-title-en button')),question);
  assert.equal(await play(q('.wb-example .wb-sound')),answer);
  const variations=[question];
  for(const button of w.document.querySelectorAll('.wb-guide section:first-of-type .wb-sound')){
    variations.push(await play(button));
  }
  assert.equal(new Set(variations).size,4);
  q('.wb-example summary').click();
  const answers=[answer];
  for(const button of w.document.querySelectorAll('.wb-example .wb-more .wb-sound')){
    answers.push(await play(button));
  }
  assert.deepEqual(answers,[answer,clip(first.shortAnswerEn,'am_michael'),clip(first.advancedAnswerEn,'am_michael')]);
  const follow=await play(q('.wb-follow-list .wb-sound'));
  q('.wb-follow-list summary').click();
  const response=await play(q('.wb-follow-answer .wb-sound'));
  assert.notEqual(follow,response);
  const last=played.at(-1).player;
  const followId=first.id+'-follow-1';
  await go('foreign/'+followId,'.question[open] .question-body');
  assert(!last.hasAttribute('src'),'Leaving the guide must stop playback');
  assert.equal(await play(action('朗读问题')),follow);
  assert.equal(await play(action('朗读答案')),response);

  // A mixed group must support ordinary questions and workbook follow-ups alike.
  await go('practice/foreign/'+first.id+',foreign-wb-'+core.number+'-follow-1','.practice-body');
  for(const src of variations){
    assert.equal(await play(action('朗读问题')),src);
    q('.guide-practice-options>button').click();
  }
  assert.equal(await play(action('朗读答案')),answer);
  q('.pager .primary').click();
  assert.equal(q('.practice-body h1').textContent,core.follow[0]);
  assert.equal(await play(action('朗读问题')),clip(core.follow[0]));
  assert.equal(await play(action('朗读答案')),clip(core.follow[2],'am_michael'));
  assert.equal(spoken.length,1);

  await go('chinese','.bank-head.chinese');
  q('.question summary').click();
  await wait(()=>q('.question-body.chinese'));
  assert.equal(voice().value,'device-zh');
  action('朗读问题').click();
  assert.equal(spoken.at(-1).lang,'zh-CN');
  assert.match(spoken.at(-1).text,/[\u3400-\u9fff]/);
  assert.deepEqual(errors,[]);
  console.log('Foreign bank AI voices passed for cards, guides, variants, follow-ups, mixed practice and voice controls.');
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>w.close());

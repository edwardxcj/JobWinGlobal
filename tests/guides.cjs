// Run after netlify_build.py. This uses an isolated account and no network.
const { JSDOM } = require("jsdom");
const fs=require("node:fs"), assert=require("node:assert/strict");
const html=fs.readFileSync(process.argv[2]||"dist/index.html","utf8");
const read=name=>JSON.parse(fs.readFileSync(__dirname+"/../data/"+name+".json","utf8"));
const packs=Object.fromEntries(read("guides/index").map(k=>[k,read("guides/"+k)]));
const banks={foreign:read("foreign"),chinese:read("chinese")};
const ids=new Set();
function register(id) {
  assert(!ids.has(id),"Duplicate ID "+id);
  ids.add(id);
}
const nonblank=s=>typeof s==="string"&&s.trim().length>0&&!s.includes("undefined");
async function coverage(){
  const {attachTutorials}=await import("../modules/tutorials.js");
  for(const [market,bank] of Object.entries(banks)){
    const bilingual=market==="foreign";
    const originals=bank.questions;
    const qs=structuredClone(originals);
    attachTutorials(qs,market,packs,new Map(bank.sources.map(s=>[s.id,s])),bank.contentNoticeZh);
    let total=0;
    for(const [i,q] of qs.entries()){
      const w=q.tutorial,old=originals[i];
      register(q.id);
      assert.equal(q.id,old.id);
      assert.equal(w.zh,old.questionZh);
      assert.equal(w.sampleZh,old.sampleAnswerZh);
      assert([w.formula,w.point,w.focus,w.avoid,w.sampleZh].every(nonblank),q.id);
      assert(w.steps.length>=3&&w.steps.every(nonblank),q.id);
      assert(w.intent.length===3&&w.intent.every(nonblank),q.id);
      assert.equal(w.variants.length,3);
      assert.equal(new Set([w.zh,...w.variants.map(v=>v[1])]).size,4);
      assert(w.cues.length>0&&w.cues.flat().every(nonblank));
      assert(w.slots.length===3&&w.slots.every(([label,tip,en,zh])=>
        [label,tip,zh].every(nonblank)&&(!bilingual||nonblank(en))),q.id);
      if(bilingual){
        assert.equal(w.en,old.questionEn);
        assert.equal(w.sampleEn,old.sampleAnswerEn);
        assert(w.variants.flat().every(nonblank));
        assert.equal(new Set([w.en,...w.variants.map(v=>v[0])]).size,4);
        const text=[w.en,...w.variants.map(v=>v[0])].join(" ").toLowerCase();
        assert(w.cues.every(([cue])=>text.includes(cue.toLowerCase())),q.id);
      }
      assert.equal(w.follows.length,old.followUpsZh?.length||1);
      assert(w.followTips.every(nonblank));
      w.follows.forEach(([en,zh,answer,translation],index)=>{
        register(q.id+"-follow-"+(index+1));
        assert(nonblank(zh)&&nonblank(translation),q.id);
        if(bilingual)assert(nonblank(en)&&nonblank(answer),q.id);
        if(old.followUpsZh){
          assert.equal(zh,old.followUpsZh[index]);
          if(bilingual)assert.equal(en,old.followUpsEn[index]);
        }
        total++;
      });
    }
    console.log(market,qs.length,"guides,",new Set(qs.map(q=>q.roleFamily)).size,"role families,",
      new Set(qs.map(q=>q.position)).size,"positions,",total,"follow-ups");
  }
}

const pause=()=>new Promise(r=>setTimeout(r,30));
async function ui(guest=false){
  const errors=[],spoken=[];
  const previous="foreign-b-dashboard-stale", oldNote="保留这道原题的笔记";
  const profile={favorite:[previous],learned:[previous],notes:{[previous]:oldNote}};
  let rev=0;
  const w=new JSDOM(html,{url:"https://www.jobwinglobal.com/#chinese",runScripts:"dangerously",pretendToBeVisual:true,
    beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.addEventListener("error",e=>errors.push(e.error));
      w.fetch=async(url,init)=>{
        if(url==="/api/me")return Response.json({owner:guest?null:"test",rev,data:guest?{}:profile,verified:true,configured:true});
        if(guest){errors.push("Unexpected guest account write");return Response.json({},{status:403})}
        const request=JSON.parse(init.body);
        if(url!=="/api/save"||request.owner!=="test"||request.rev!==rev||
            !["learned","favorite","notes","lastQuestion"].includes(request.key)){
          errors.push("Unexpected account write to "+url);
          return Response.json({},{status:409});
        }
        profile[request.key]=request.value;
        return Response.json({rev:++rev});
      };
      w.SpeechSynthesisUtterance=class extends w.EventTarget{constructor(text){super();this.text=text;}};
      w.speechSynthesis={getVoices:()=>[{name:"Local",lang:"en-AU"}],speaking:false,
        speak(u){spoken.push(u.text);this.speaking=true;u.dispatchEvent(new w.Event("start"));},
        cancel(){this.speaking=false;}};
    }}).window;
  const q=s=>w.document.querySelector(s), all=s=>[...w.document.querySelectorAll(s)];
  const click=s=>{assert(q(s),s);q(s).click()};
  const go=async route=>{w.location.hash="#"+route;await pause()};
  const follow=async s=>{click(s);await pause()};
  const fill=(s,value)=>{const el=q(s);el.value=value;el.dispatchEvent(new w.Event("input",{bubbles:true}))};
  try {
    for(let i=0;i<60&&!q(".guide-start")&&!errors.length;i++)await pause();
    assert.deepEqual(errors,[]);
    if(guest){
      const id="cn-practice-public-township";
      await go("guide/chinese/"+id);
      await follow(".wb-reader header a.primary");
      assert.match(q(".practice-body textarea").placeholder,/访客/);
      fill(".practice-body textarea","当时我注意到");
      all(".practice-body button").find(b=>b.textContent==="保存草稿").click();
      await pause();
      assert(q(".practice-body").textContent.includes("草稿暂存在本页"));
      click(".guide-clock button");
      assert.equal(q(".guide-clock [role=timer]").textContent,"01:30");
      await go("guide/chinese/"+id);
      await follow(".wb-reader header a.primary");
      assert.equal(q(".practice-body textarea").value,"当时我注意到");
      assert.deepEqual(errors,[]);
      console.log("Guest practice and page-only draft passed");
      return;
    }
    for(const [market,id] of [["chinese","cn-quick-89317aa5f64d1c"],["foreign","foreign-quick-017a9358101351"]]){
      const bilingual=market==="foreign",source=banks[market].questions.find(x=>x.id===id);
      const more=packs[bilingual?"en-more":"cn-more"][id];
      if(bilingual)await go(market);
      fill('[name="query"]',more[0]);
      assert(!q(".guide-start").hidden);
      assert.equal(q(".guide-start").hash,"#guide/"+market+"/"+id);
      await follow(".guide-start");
      assert.equal(q(".wb-reader h1").textContent,source.questionZh);
      await follow(".wb-reader .wb-pager .wb-back");
      assert.equal(q('[name="query"]').value,more[0]);
      await follow(".guide-start");
      assert.equal(all(".wb-jump button").length,7);
      assert.equal(all(".wb-table tbody tr").length,3);
      assert.equal(all(".wb-guide section:first-of-type .wb-pair").length,3);
      assert.equal(all(".wb-title-en").length,Number(bilingual));
      assert(!q(".wb-paper").textContent.includes("undefined"));
      const ratings=all(".wb-reader header .button-row button");
      ratings[0].click();ratings[1].click();await pause();
      assert(profile.favorite.includes(id)&&profile.learned.includes("review:"+id));
      assert(!profile.learned.includes(id));
      ratings[2].click();await pause();
      assert(!profile.learned.includes("review:"+id)&&profile.learned.includes(id));
      const next=q(".wb-pager a.secondary");
      if(next)assert.equal(banks[market].questions.find(item=>next.hash.endsWith("/"+item.id)).position,source.position);
      await follow(".wb-reader header a.primary");
      fill(".practice-body textarea","写到一半");
      const prompts=new Set();
      click(".guide-clock button");
      assert.equal(q(".guide-clock [role=timer]").textContent,"01:00");
      for(let i=0;i<4;i++){
        prompts.add(q(".practice-body h1").textContent);
        assert.equal(q(".wb-original").hidden,i===0);
        if(bilingual){
          all(".question-actions button").find(b=>b.textContent.includes("朗读问题")).click();
          assert.equal(spoken.at(-1),q(".practice-body h1").textContent);
        }
        click(".guide-practice-options>button.mini-link");
        assert(!q(".guide-clock [role=timer]"));
        assert.equal(q(".practice-body textarea").value,"写到一半");
      }
      assert.equal(prompts.size,4);
      assert.equal(q(".practice-body h1").textContent,bilingual?source.questionEn:source.questionZh);
      all(".practice-body button").find(b=>b.textContent==="保存草稿").click();await pause();
      assert.equal(profile.notes[id],"写到一半");
      await go("guide/"+market+"/"+id);
      click(".wb-follow-list summary");
      const followAnswer=q(".wb-follow-list .wb-follow-answer p:last-child").textContent;
      await follow(".wb-follow-list a");
      assert(w.location.hash.endsWith(id+"-follow-1"));
      assert(q(".case-context").textContent.includes(source.questionZh));
      assert.equal(q(".practice-body textarea").value,"");
      click(".practice-answer>summary");
      assert.equal(q(".wb-follow-answer p:last-child").textContent,followAnswer);
      await go(market+"/follow");
      assert(q(".guide-start").hidden);
      await go(market+"/"+id);
      // Opening a pinned card queues a native toggle event after navigation.
      // Wait for the actual guide rather than relying on a 30 ms timer.
      const ready=()=>q('.question[open][data-id="'+id+'"] .wb-guide');
      for(let i=0;i<50&&!ready()&&!errors.length;i++)await pause();
      assert.deepEqual(errors,[]);
      assert(ready(),"The pinned question did not open its guide: "+id);
    }
    await go("guide/foreign/"+previous);
    assert(q(".wb-example .wb-more"));
    assert.equal(all(".wb-follow-list>li").length,2);
    await follow(".wb-reader header a.primary");
    assert.equal(q(".practice-body textarea").value,oldNote);
    assert(profile.favorite.includes(previous)&&profile.learned.includes(previous));
    assert.deepEqual(errors,[]);
    console.log("Reader, variant search & speech, follow-up practice, drafts, old records and account sync passed");
  } finally {w.close()}
}
(async()=>{await coverage();await ui();await ui(true)})().catch(e=>{console.error(e);process.exitCode=1});

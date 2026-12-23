// Exercise the built Netlify client against an in-memory, revision-checked account.
// Usage: node tests/workbook.cjs [path/to/published.html]
const { JSDOM }=require("jsdom");
const assert=require("node:assert/strict");
const { readFileSync }=require("node:fs");
const html=readFileSync(process.argv[2]||"dist/index.html","utf8");
const wait=()=>new Promise(r=>setTimeout(r,15));
const lessons=["01","11","21"].flatMap(n=>require("../data/workbook/"+n+".json"));
const core=lessons.filter(q=>!q.number.startsWith("L"));
assert.equal(new Set(core.flatMap(w=>[w.en,...w.variants.map(row=>row[0])])).size,120);
assert.equal(lessons.length,45);
const old="foreign-b-dashboard-stale";
const profile={favorite:[old],learned:[old],notes:{[old]:"原草稿"}};
async function check(account,voice,run){
  const errors=[],calls=[],spoken=[],timers=new Map();
  let rev=0, id=0, now=Date.now();
  const w=new JSDOM(html,{url:"https://www.jobwinglobal.com/#workbook",pretendToBeVisual:true,runScripts:"dangerously",
    beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.addEventListener("error",e=>errors.push(e.error));
      w.Date.now=()=>now;
      const real=w.setInterval.bind(w),clear=w.clearInterval.bind(w);
      w.setInterval=(fn,ms)=>{ if(ms!==250)return real(fn,ms);timers.set(--id,fn);return id; };
      w.clearInterval=i=>{if(!timers.delete(i))clear(i)};
      w.fetch=async(path,init)=>{
        calls.push(path);
        if(path==="/api/me")return Response.json({owner:account?"demo":null,rev,data:account?profile:{},verified:true,configured:true});
        const body=JSON.parse(init.body);
        if(!account||path!=="/api/save"||body.rev!==rev||body.owner!=="demo"||
          !["favorite","learned","lastQuestion","notes"].includes(body.key)){
          errors.push(new Error("Unexpected save: "+path));return Response.json({},{status:409});
        }
        profile[body.key]=body.value;
        return Response.json({rev:++rev});
      };
      if(voice){
        w.SpeechSynthesisUtterance=class extends w.EventTarget {constructor(text){super();this.text=text;}};
        w.speechSynthesis={getVoices:()=>[{name:"Test",lang:"en-AU"}],speaking:false,
          speak(u){spoken.push(u.text);this.speaking=true;u.dispatchEvent(new w.Event("start"));},
          cancel(){this.speaking=false;}};
      }
    }
  }).window;
  const q=s=>w.document.querySelector(s),all=s=>[...w.document.querySelectorAll(s)];
  const click=s=>{const el=q(s);assert.ok(el,"Missing: "+s);el.click()};
  const navigate=async action=>{
    const changed=new Promise(resolve=>w.addEventListener("hashchange",resolve,{once:true}));
    action();
    let timer;
    try {
      await Promise.race([changed,new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(new Error("Navigation failed at "+w.location.hash)),2000);
      })]);
    } finally {clearTimeout(timer);}
    await wait();
  };
  const go=hash=>navigate(()=>{w.location.hash="#"+hash;});
  const follow=s=>navigate(()=>click(s));
  const input=(s,value)=>{const el=q(s);el.value=value;el.dispatchEvent(new w.Event("input",{bubbles:true}))};
  const tick=seconds=>{now+=seconds*1000;for(const f of timers.values())f()};
  try{
    for(let i=0;!q(".wb-dashboard")&&i<60&&!errors.length;i++)await wait();
    assert.deepEqual(errors,[]);
    assert(q(".wb-dashboard"));
    await run({q,all,click,w,go,follow,input,spoken,tick,timers});
    await wait();
    if(!account)assert.deepEqual(calls,["/api/me"]);
    assert.deepEqual(errors,[]);
  }finally{ w.close(); }
}
(async()=>{
  await check(true,true,async({q,all,click,w,go,follow,input,spoken,tick,timers})=>{
    assert.equal(all(".wb-row").length,30);
    click('[data-group="short"]');
    assert.equal(all(".wb-row").length,15);
    input(".wb-directory input","walk me through your resume");
    assert(q('.wb-row[href*="/01/"]'));
    await follow(".wb-row");
    assert.equal(q(".wb-reader h1").textContent,"请介绍一下你自己。");
    assert.equal(all(".wb-guide section:first-of-type .wb-pair").length,3);
    assert.equal(all(".wb-guide .wb-table tbody tr").length,3);
    click(".wb-title-en button");assert.equal(spoken.at(-1),"Tell me about yourself.");
    click(".wb-title-en button");assert(!w.speechSynthesis.speaking);
    click(".wb-guide .wb-pair button");assert.equal(spoken.at(-1),core[0].variants[0][0]);
    click(".wb-reader header button[aria-pressed]");await wait();
    assert(profile.favorite.includes("foreign-wb-01"));
    await follow(".wb-reader header .primary");
    assert(!w.speechSynthesis.speaking);
    input("textarea","自己的练习稿");
    all("button").find(b=>b.textContent==="保存草稿").click();await wait();
    assert.equal(profile.notes["foreign-wb-01"],"自己的练习稿");
    await go("foreign/favorite");assert(q('[data-id="foreign-wb-01"]'));
    await go("practice/foreign/foreign-wb-01-follow-1");
    assert(q(".wb-follow-answer").textContent.includes(core[0].follow[2]));
    await go("workbook/mock");click('[name="size"][value="10"]');click('[value="90"]');click(".wb-setup .primary");
    assert.equal(q('[role="timer"]').textContent,"01:30");
    tick(20);click(".wb-timer button");tick(20);
    assert.equal(q('[role="timer"]').textContent,"01:10");
    click(".wb-timer button");tick(71);
    assert.equal(q('[role="timer"]').textContent,"时间到");
    const seen=new Set();
    for(let i=0;i<10;i++){
      const title=q(".wb-prompt h1").textContent;
      assert(!seen.has(title));seen.add(title);
      assert(!q(".wb-exercise .wb-guide"));assert(q(".wb-zh").hidden);
      assert(!q("main").textContent.includes("false"));
      if(i===0){
        assert.equal(title,core[0].en);
        click(".wb-check button");assert(q(".wb-reveal").textContent.includes(core[0].sampleEn));
        assert(!q(".wb-reveal a"));assert.equal(timers.size,0);
      }
      if(i===9)assert.equal(title,core[29].en);
      click(i===0?".wb-rate .secondary":".wb-rate .primary");
    }
    await wait();
    assert.equal(all(".wb-summary>details").length,10);
    assert.equal(timers.size,0);
    assert(profile.learned.includes("review:foreign-wb-01"));
    click(".wb-summary summary");await wait();
    click(".wb-summary .text-button");assert(q(".wb-summary .wb-guide"));assert(!q(".wb-summary .wb-guide a"));
    click(".wb-summary .wb-end .primary");assert.equal(q(".wb-prompt h1").textContent,core[0].en);
    click(".wb-rate .primary");
    await go("workbook");assert.equal(q('[data-group="done"] strong').textContent,"10");
    assert.equal(q('[data-group="review"] strong').textContent,"0");
    assert(!profile.learned.includes("review:foreign-wb-01"));
    await go("workbook/rapid");click('[name="size"][value="15"]');click(".wb-setup .primary");
    const prompts=new Set();
    for(let i=0;i<15;i++){
      assert.equal(q('[role="timer"]').textContent,"01:00");
      prompts.add(q(".wb-prompt h1").textContent);click(".wb-rate .primary");
    }
    assert.equal(prompts.size,15);
    await go("workbook/listen");click(".wb-setup .primary");
    const words=[];
    for(let i=0;i<4;i++){
      if(i)click(".wb-prompt button:nth-child(2)");
      const last=spoken.at(-1);words.push(last);
      assert(!q(".wb-prompt").textContent.includes(last));
      click(".wb-prompt .text-button");assert.equal(q(".wb-prompt h1").textContent,last);
    }
    assert.equal(new Set(words).size,4);
    assert(core.some(w=>[w.en,...w.variants.map(v=>v[0])].every(x=>words.includes(x))));
    click(".wb-rate .secondary");await go("workbook/review");
    assert(!w.speechSynthesis.speaking);assert.equal(all(".wb-row").length,1);
    await follow(".wb-found .primary");click(".wb-setup .primary");click(".wb-rate .primary");
    assert(q(".wb-summary"));await go("workbook/rapid");click(".wb-setup .primary");
    assert.equal(timers.size,1);await go("home");assert.equal(timers.size,0);
    assert(profile.favorite.includes(old)&&profile.learned.includes(old));
    assert.equal(profile.notes[old],"原草稿");
  });
  await check(false,false,async({q,click,go})=>{
    assert.equal(q('[data-group="done"] strong').textContent,"0");
    await go("workbook/listen");click(".wb-setup .primary");
    assert.match(q(".wb-prompt").textContent,/不支持朗读/);
    click(".wb-prompt .text-button");assert(!q(".wb-zh").hidden);
    click(".wb-rate .secondary");await go("workbook");
    assert.equal(q('[data-group="review"] strong').textContent,"1");
  });
  await check(true,false,async({q,go})=>{
    assert.equal(q('[data-group="favorite"] strong').textContent,"1");
    assert.equal(q('[data-group="review"] strong').textContent,"0");
    await go("practice/foreign/foreign-wb-01");
    assert.equal(q("textarea").value,"自己的练习稿");
  });
  console.log("Workbook passed: 45 lessons, listening variants, 10-question mock, 15 quick prompts, review, timers, account and guest records.");
})().catch(err=>{console.error(err);process.exitCode=1;});

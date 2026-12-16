import { confirmUI } from './language.js';
// The workbook and the existing question bank share one ID per lesson and follow-up.
export function workbookQuestions(lessons) {
  return lessons.slice().sort((a,b)=>a.number.localeCompare(b.number)).map(lesson=>{
    const quick = lesson.number.startsWith("L");
    return {
      id:"foreign-wb-"+lesson.number.toLowerCase(), title:lesson.zh, lesson, access:"free",
      questionZh:lesson.zh, questionEn:lesson.en, kind:quick?"quick":"full",
      companyType:"外企通用", position:"通用面试", roleFamily:"通用", industry:"跨行业",
      format:quick?"口头快答":"英文面试", tier:quick?"快练题":"核心题",
      module:quick?"快问快答":"核心面试精讲", round:"综合面试",
      addedOn:"2026-12-15", batch:"positions-20261215",
      assessesZh:lesson.point, structureZh:lesson.steps,
      sampleAnswerZh:lesson.sampleZh, sampleAnswerEn:lesson.sampleEn,
      commonMistakesZh:[lesson.avoid], followUpsZh:[lesson.follow[1]], followUpsEn:[lesson.follow[0]]
    };
  });
}

function shuffle(items) {
  const copy=items.slice();
  for(let i=copy.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function createWorkbook(items, ui) {
  const {h,root,button,icon,link,storedIds,toggleId,state,makeSpeech,progressBar,updateFooter,storageStatus,statusLine}=ui;
  const core=items.filter(q=>q.kind==="full"), quick=items.filter(q=>q.kind==="quick");
  const groups={core:"核心 30 题",short:"快答 15 题",done:"已练",review:"待复习",favorite:"收藏"};
  const types={mock:"正式模拟",listen:"听题训练",rapid:"快问快答",again:"复习练习"};
  const en=(tag,text,cls="")=>h(tag,{lang:"en",class:cls},text);
  // Authored pairs remain together in Chinese study mode. English mode
  // promotes the English prompt and hides just the redundant second line.
  const secondary={lang:"zh-CN",translate:"no",class:"study-secondary"};
  const titlePair=(w,prefix="")=>({"data-jw-study":true,"data-jw-en":w.en&&prefix+w.en});
  const badge=(glyph)=>h("span",{class:"wb-glyph"},icon(glyph,24));
  const back=(label,route)=>link([icon("chevron",16),label],route,"mini-link wb-back");
  let lastNotice;
  const read=(text,speech,label)=> {
    const notice=h("span",{class:"action-status",role:"status"});
    const b=button(icon("play",18),"wb-sound",()=>{
      if(lastNotice)lastNotice.textContent="";
      lastNotice=notice;
      speech.play(typeof text==="string"?text:text.textContent,notice,b);
    });
    b.dataset.playLabel="朗读"+label;
    b.setAttribute("aria-label","朗读"+label);
    b.title="朗读"+label;
    return h("span",{class:"wb-audio"},b,notice);
  };
  // Each question has one state in the existing account's learned list. A review
  // marker is never counted as mastered and clearing learning history clears both.
  function records() {
    const learned=storedIds("learned"), saved=storedIds("favorite");
    const review=items.filter(q=>learned.has("review:"+q.id));
    return { core, short:quick, done:items.filter(q=>learned.has(q.id)||learned.has("review:"+q.id)),
      review, favorite:items.filter(q=>saved.has(q.id)), learned, saved };
  }
  function assess(q, rating) {
    const ids=storedIds("learned");
    ids.delete(q.id);
    ids.delete("review:"+q.id);
    if (rating) ids.add(rating==="review"?"review:"+q.id:q.id);
    const ok=state.set("learned",[...ids]);
    updateFooter();
    return ok;
  }
  function saveButton(q, status) {
    const b=button("","secondary",()=>{
      const on=toggleId("favorite",q.id);
      paint();
      status.textContent=storedIds("favorite").has(q.id)===on ?
        (on?"已加入收藏。":"已取消收藏。")+storageStatus() : "未能更新收藏，请检查同步状态。";
      updateFooter();
    });
    function paint(){
      const on=storedIds("favorite").has(q.id);
      b.setAttribute("aria-pressed",String(on));
      b.replaceChildren(icon("bookmark",17),on?"已收藏":"收藏");
    }
    paint();
    return b;
  }
  function entry(){
    return link([badge("book"),h("span",{},h("strong",{},"双语面试精练"),h("small",{},"30 道核心题 · 15 道快答题 · 听题与模拟面试")),
      h("span",{},"进入练习",icon("arrow"))],"workbook","wb-entry");
  }
  function progressLink(){
    const n=records().review.length;
    return link(["双语面试精练 · 待复习 "+n+" 题",icon("chevron",16)],n?"workbook/review":"workbook","mini-link wb-progress");
  }
  function dashboard(filter) {
    const sets=records();
    let active=Object.hasOwn(groups,filter)?filter:"core";
    const search=h("input",{type:"search",placeholder:"搜索中英文题目、问法或关键词","aria-label":"搜索全部 45 题",autocomplete:"off"});
    const rows=h("div",{class:"wb-rows"});
    const result=h("div",{class:"wb-found",role:"status"});
    const listTitle=h("h2",{tabindex:-1},"题目目录");
    const controls = Object.entries(groups).map(([id,label],idx)=>{
      const stat=idx>=2;
      const b=button(stat?[h("strong",{},sets[id].length),label]:label,stat?"wb-stat":"wb-tab",()=>{
        search.value="";
        active=id;
        history.replaceState(null,"","#workbook/"+id);
        render();
        if(stat){listTitle.focus({preventScroll:true});listTitle.scrollIntoView({block:"start"});}
      });
      b.dataset.group=id;
      return b;
    });
    const normal=text=>text.normalize("NFKC").toLowerCase().trim().replace(/[’‘]/g,"'");
    const index=items.map(q=>[q,normal([q.lesson.zh,q.lesson.en,...q.lesson.variants.flat(),...q.lesson.cues.flat(),q.lesson.number].join(" "))]);
    function render() {
      const term=normal(search.value);
      const matches=term?index.filter(([,text])=>term.split(/\s+/).every(word=>text.includes(word))).map(([q])=>q):sets[active];
      controls.forEach(b=>b.setAttribute("aria-pressed", String(!term&&active===b.dataset.group)));
      result.replaceChildren();
      if(term||!["core","short"].includes(active)) {
        result.append(h("strong",{},(term?"全部搜索结果":groups[active])+" · "+matches.length+" 题"));
        if(!term&&active==="review"&&matches.length) result.append(link(["开始复习",icon("arrow",16)],"workbook/again","primary"));
        result.append(button("返回目录","text-button",()=>controls[0].click()));
      }
      rows.replaceChildren(...matches.map(q=>{
        const w=q.lesson;
        const flag=sets.learned.has(q.id)?"已学":sets.learned.has("review:"+q.id)?"待复习":"";
        return link([h("span",{class:"wb-no"},w.number),
          h("span",{},h("strong",titlePair(w),w.zh),en("span",w.en,"study-secondary")),
          h("span",{class:"wb-hint"},sets.saved.has(q.id)&&icon("bookmark",16),flag),icon("chevron",17)],
          "workbook/"+w.number+"/"+(term?(q.kind==="full"?"core":"short"):active),"wb-row");
      }));
      if(!matches.length) rows.append(h("p",{class:"empty"},term?"没有匹配的题目，试试更短的关键词。":
        {done:"完成一道题的自评后，就能在这里看到它。",review:"暂无待复习的题目。练习时可以把想再练的题标为「待复习」。",favorite:"打开一道题，点「收藏」即可加到这里。"}[active]));
    }
    search.addEventListener("input",render);
    const side=(id,glyph,title,description)=>link([badge(glyph),
      h("span",{},h("strong",{},title),h("small",{},description)),icon("chevron")],"workbook/"+id,"wb-option");
    root.replaceChildren(h("section",{class:"wb wb-dashboard"},
      h("header",{class:"wb-intro"},h("div",{},en("div","TODAY’S PRACTICE","wb-kicker"),
        h("h1",{},"今天，开口练一轮"),h("p",{},"先听问题，试着用自己的经历回答，再对照示范。")),
        h("div",{class:"wb-stats","aria-label":"精练题学习记录"},controls.slice(2))),
      h("div",{class:"wb-modes"},
        link([h("span",{class:"wb-wave","aria-hidden":"true"},[10,19,39,21,54,77,46,28,62,38,18,31,13].map(px=>h("i",{style:"height:"+px+"%"}))),
          h("span",{class:"wb-eyebrow"},icon("voice",20),"正式模拟"),
          h("strong",{},"完整练一场英文面试"),
          h("span",{class:"wb-description"},"5 或 10 题 · 可选倒计时 · 整轮复盘"),
          h("span",{class:"wb-cta"},"开始正式模拟",icon("arrow",19))],"workbook/mock","wb-feature"),
        side("listen","headphones","听题训练","30 道核心题，每题 4 种问法"),
        side("rapid","bolt","快问快答","15 道短题，每题 60 秒")),
      h("section",{class:"wb-directory"},
        h("div",{class:"wb-dir-head"},listTitle,
          h("div",{class:"wb-tabs",role:"group","aria-label":"题目分组"},controls.slice(0,2)),
          h("label",{class:"search-field"},icon("search"),search)),
        result,rows),
      back("外企求职中心","foreign")));
    render();
  }

  function followAnswer(q,speech,index=0,embedded=false) {
    const [, ,answer,zh]=q.lesson ? q.lesson.follow : q.tutorial.follows[index];
    const local=h("p",answer?secondary:{},zh);
    return h("div",{class:"wb-follow-answer","data-jw-study":true},
      h("div",{class:"wb-section-title"},h("h4",{},embedded?"参考答法":"追问示范回答"),read(answer||local,speech,"追问回答")),
      answer&&en("p",answer),local);
  }
  function guide(q,speech,inRound=false) {
    const w=q.lesson||q.tutorial;
    const follows=w.follows||[w.follow];
    const part=(title, ...content)=>h("section",{},h("h3",{},title),...content);
    const note=(label,text,style="")=>h("p",{class:"wb-note "+style},h("strong",{},label),text);
    const list=(texts,tag="ul")=>h(tag,{},texts.map(t=>h("li",{},t)));
    const bilingual=q.market==="foreign";
    const spoken=(english,chinese,label)=>{
      const local=h("p",english?secondary:{},chinese);
      return h("div",{class:"wb-pair"},h("div",{},english&&en("p",english),local),read(english||local,speech,label));
    };
    const slots=h("table",{class:"wb-table","aria-label":"回答替换清单"},
      h("thead",{},h("tr",{},["替换项","换成你的经历",bilingual?"英文参考与中文释义":"本题参考"].map(t=>h("th",{scope:"col"},t)))),
      h("tbody",{},w.slots.map(([title,tip,example,zh])=>h("tr",{},
        h("th",{scope:"row"},title),h("td",{},tip),h("td",{},bilingual&&en("div",example),h("span",bilingual?secondary:{"data-jw-en":example},zh))))));
    const sample=h("p",bilingual?secondary:{},w.sampleZh);
    const example=h("section",{class:"wb-example"},
      h("div",{class:"wb-section-title"},h("h3",{},"回答示范"),read(w.sampleEn||sample,speech,"示范回答")),
      h("div",{class:"answer-block"},bilingual&&[en("p",w.sampleEn),h("h4",secondary,"中文翻译")],sample),
      bilingual&&q.shortAnswerEn&&h("details",{class:"wb-more"},h("summary",{},"易背版与进阶版"),
        [["易背版",q.shortAnswerEn],["进阶版",q.advancedAnswerEn]].map(([label,text])=>
          h("div",{},h("div",{class:"wb-section-title"},h("h4",{},label),read(text,speech,label)),en("p",text)))));
    const sections=[
      part("3 种常见问法", w.variants.map(([english,zh],i)=>spoken(english,zh,"问法 "+(i+1)))),
      part(bilingual?"听题关键词":"审题关键词",h("dl",{class:"wb-cues"},w.cues.map(([word,meaning])=>
        h("div",{},h("dt",bilingual?{lang:"en"}:{},word),h("dd",{},meaning)))),note("快速判断",w.focus)),
      part("面试官想了解什么",list(w.intent),note("常见错误",w.avoid,"wb-avoid")),
      part("组织回答",h("p",{class:"wb-formula"},w.formula),list(w.steps,"ol")),
      !inRound&&example,
      part("替换清单",h("p",{class:"muted"},q.lesson?"示例中的人物和经历均为虚构。练习时，请换成自己的真实情况。":
        "保留题设的限制条件。以下是"+q.position+"可以选用的素材，示例为虚构情境，请换成自己的真实经历。"),slots),
      h("section",{class:"answer-extra"},h("h3",{},"面试追问"),
        h("ol",{class:"wb-follow-list"},follows.map(([english,zh],i)=>
          h("li",{},spoken(english,zh,"追问 "+(i+1)),
            h("details",{},h("summary",{},"查看追问示范回答"),followAnswer(q,speech,i,true)),
            !inRound&&link(["单独练习这道追问",icon("arrow",15)],"practice/"+q.market+"/"+q.id+"-follow-"+(i+1),"mini-link"))))),
      w.sources?.length>0&&h("details",{class:"answer-extra"},h("summary",{},"公开资料与使用说明"),
        h("p",{class:"muted"},w.notice),list(w.sources.map(source=>[
          h("a",{href:source.url,target:"_blank",rel:"noopener noreferrer"},source.title),
          h("div",{class:"muted"},source.usage," 查阅于 "+source.accessedOn+"。")
        ])))];
    const point=note("回答要点",w.point);
    return h("div",{class:"wb-guide answer-content","data-jw-study":true},point,inRound ? [example,
      h("details",{class:"wb-more"},h("summary",{},"看问法、回答结构、替换清单与追问"),sections)] : sections);
  }
  function detail(q,group,signal,bank) {
    const w=q.lesson||q.tutorial, bilingual=q.market==="foreign", status=statusLine();
    const speech=makeSpeech(signal,!bilingual,!!q.lesson);
    const heading=h("h1",titlePair(w),w.zh);
    const sets=records(), key=Object.hasOwn(groups,group)?group:q.kind==="quick"?"short":"core";
    const series=bank ? bank.primary.filter(item=>!item.lesson&&item.position===q.position) :
      sets[key].includes(q)?sets[key]:q.kind==="quick"?quick:core;
    const index=series.indexOf(q);
    const route=item=>bank?"guide/"+q.market+"/"+item.id:"workbook/"+item.lesson.number+"/"+key;
    const pager=()=>h("nav",{class:"wb-pager","aria-label":"题目导航"},
      bank?back(bank.entry?"返回题库":q.market==="foreign"?"外企题库":"中国企业题库",bank.entry||q.market+"/"+q.id):back("题目目录","workbook/"+key),
      h("span",{},index+1+" / "+series.length),
      index>0&&link("上一题",route(series[index-1]),"secondary"),
      index<series.length-1&&link("下一题",route(series[index+1]),"secondary"));
    const ratings=["review","learned"].map((id,i)=>{
      const b=button(i?"标为已学":"待复习","secondary",()=>{
        const on=b.getAttribute("aria-pressed")==="true";
        const saved=assess(q,on?null:id);
        refresh();
        status.textContent=saved?(on?"已取消标记。":i?"已标为已学。":"已加入待复习。"):storageStatus()||"未能更新进度，请检查同步状态。";
      });
      return b;
    });
    function refresh() {
      const ids=storedIds("learned");
      ratings[0].setAttribute("aria-pressed",String(ids.has("review:"+q.id)));
      ratings[1].setAttribute("aria-pressed",String(ids.has(q.id)));
      ratings[1].textContent=ids.has(q.id)?"已学":"标为已学";
    }
    refresh();
    const content=guide(q,speech);
    const nav=h("nav",{class:"wb-jump","aria-label":"本题内容"},
      ["常见问法","关键词","考察点","回答结构",bilingual?"双语示范":"回答示范","替换清单","追问"].map((label,i)=>
        button(label,"text-button",()=>{
          const target=content.children[i+1].querySelector("h3");
          target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:"start"});
        })));
    const practice=()=>link([icon("note",17),state.get("notes",{})?.[q.id]?"继续写回答":"自己练习"],"practice/"+q.market+"/"+q.id,"primary");
    document.title=(bank?"岗位面试精讲":"双语面试精练")+"｜JobWin 职得";
    root.replaceChildren(h("div",{class:"wb wb-reader "+q.market},pager(),h("article",{class:"wb-paper"},
      h("header",{},h("span",{class:"wb-kicker"},bank?[q.companyType," · ",q.roleFamily," · ",q.position]:
        [(q.kind==="quick"?"快问快答":"核心面试题")," · "+w.number]),
        heading,h("div",{class:bilingual?"wb-title-en":"wb-title-local"},bilingual&&en("p",w.en,"study-secondary"),read(w.en||heading,speech,"原题")),
        h("div",{class:"button-row"},practice(), saveButton(q,status),ratings),status),
      nav,content,h("div",{class:"button-row wb-end"},practice(),speech?.panel)),pager()));
    if (state.resumeScope!=="guest") state.set("lastQuestion",q.id);
  }

  function countdown(seconds) {
    const display=h("strong",{role:"timer"});
    let remaining=seconds*1000, end=Date.now()+remaining, paused=false;
    const pause=button("暂停","text-button",()=>{
      if(!paused) tick();
      if(!remaining)return;
      paused=!paused;
      if(!paused)end=Date.now()+remaining;
      pause.textContent=paused?"继续":"暂停";
    });
    function tick(){
      if(paused)return;
      remaining=Math.max(0,end-Date.now());
      const n=Math.ceil(remaining/1000);
      const label=n?String(Math.floor(n/60)).padStart(2,"0")+":"+String(n%60).padStart(2,"0"):"时间到";
      if(display.textContent!==label)display.textContent=label;
      if(n<=10)display.className="wb-time-low";
      if(!n){pause.hidden=true;stopClock();}
    }
    const id=setInterval(tick,250);
    const stopClock=()=>clearInterval(id);
    tick();
    return {node:h("div",{class:"wb-timer"},display,pause),stop:stopClock};
  }

  function training(mode,signal) {
    const speech=makeSpeech(signal,false,true);
    const listening=mode==="listen", mock=mode==="mock", rapid=mode==="rapid";
    const frame=h("div",{class:"wb wb-train"});
    root.replaceChildren(frame);
    let stopClock=()=>{};
    signal.addEventListener("abort",()=>stopClock(),{once:true});
    function draw(...children) {
      frame.replaceChildren(...children.filter(Boolean));
      const title=frame.querySelector("h1");
      title.tabIndex=-1;
      title.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
    const top=(label)=>h("div",{class:"wb-pager"},back("返回精练","workbook"),h("span",{},label));
    const pair=q=>[q.lesson.en,q.lesson.zh];
    const phrasings=q=>[pair(q),...q.lesson.variants];
    const choices=(name,title,options)=>h("fieldset",{},h("legend",{},title),
      options.map(([value,label],index)=>h("label",{},h("input",{type:"radio",name,value,checked:index===0}),h("span",{},label))));
    // Mock interviews start with an introduction and close with questions for the interviewer.
    function mockSet(n) {
      const pools=[core.slice(1,7),core.slice(7,20),core.slice(20,25),core.slice(25,29)];
      const counts=n===5?[1,1,1,0]:[2,3,2,1];
      return [core[0],...pools.flatMap((pool,i)=>shuffle(pool).slice(0,counts[i])),core[29]];
    }
    function start() {
      const review=records().review;
      if(mode==="again"&&!review.length){
        draw(top(types[mode]),h("h1",{},"已完成复习"),link("回到题目目录","workbook","primary"));
        return;
      }
      const copy={
        mock:"从自我介绍练到反问面试官。先开口回答，按需展开参考答案，整轮结束后逐题复盘。",
        rapid:"随机抽取短题，每题 60 秒。先用一句话表明观点，再用一个细节说明。",
        listen:"从 30 道核心题中随机抽题，每题有 4 种英文问法。先听再看原文，试着说出面试官想了解什么。",
        again:"集中练习你标记的 "+review.length+" 道题。选择「已掌握」后，该题会从待复习列表移除。"
      };
      const form=h("form",{class:"wb-setup wb-paper"},
        badge(listening?"headphones":rapid?"bolt":mock?"voice":"book"),h("h1",{},types[mode]),h("p",{},copy[mode]),
        mode!=="again"&&choices("size","每轮题量",(rapid?[5,10,15]:[5,10]).map(n=>[n,n+" 题"])),
        mock&&choices("seconds","每题倒计时",[[0,"不限时"],[60,"60 秒"],[90,"90 秒"],[120,"120 秒"]]),
        h("p",{class:"muted"},"口头作答后自行评价，不录音。",(rapid||mock)?"时间到后仍可继续作答。":"可随时切换到文字阅读。"),
        h("button",{type:"submit",class:"primary"},"开始"+(mock?"面试":listening?"听题":rapid?"快答":"复习"),icon("arrow")));
      form.addEventListener("submit",e=>{
        e.preventDefault();
        const n=Number(form.querySelector('[name="size"]:checked')?.value);
        const seconds=rapid?60:Number(form.querySelector('[name="seconds"]:checked')?.value||0);
        const qs=mock?mockSet(n):mode==="again"?shuffle(review):shuffle(rapid?quick:core).slice(0,n);
        round(qs,seconds);
      });
      draw(top("双语面试精练"),form,speech.panel);
    }
    function timer(seconds) {
      if(!seconds) return h("span",{class:"wb-untimed"},listening?"听题模式":"不限时");
      const clock=countdown(seconds);
      stopClock=clock.stop;
      return clock.node;
    }
    function round(qs,seconds) {
      const results=[];
      function step(){
        stopClock();
        speech.stop(false);
        const i=results.length, q=qs[i];
        if(!q){summary();return;}
        const w=q.lesson, options=listening?shuffle(phrasings(q)):[pair(q)];
        let index=0;
        const status=statusLine();
        const prompt=h("div",{class:"wb-prompt"});
        const reveal=button("查看参考回答","secondary",()=>{
          const open=answers.hidden;
          answers.hidden=!open;
          reveal.textContent=open?"收起参考回答":"查看参考回答";
          reveal.setAttribute("aria-expanded",String(open));
          if(open){
            speech.stop(false);
            stopClock();
            const clock=frame.querySelector(".wb-timer");
            if(clock)clock.replaceChildren("计时结束");
            if(!answers.childElementCount)answers.append(guide(q,speech,true));
          }else speech.stopWithin(answers);
        });
        reveal.setAttribute("aria-expanded","false");
        const answers=h("div",{hidden:true,class:"wb-reveal"});
        function present(){
          const [english,zh]=options[index];
          const title=h("h1",listening?{}:{lang:"en"},listening?"听一听，面试官在问什么？":english);
          const translation=h("p",{class:"wb-zh",hidden:true,translate:"no",lang:"zh-CN"},zh);
          const transcript=button(listening?"显示原文与中文":"显示中文","text-button",()=>{
            translation.hidden=!translation.hidden;
            if(listening){
              title.textContent=translation.hidden?"听一听，面试官在问什么？":english;
              title.lang=translation.hidden?"zh-CN":"en";
            }
            transcript.textContent=translation.hidden?(listening?"显示原文与中文":"显示中文"):listening?"隐藏原文与中文":"隐藏中文";
            transcript.setAttribute("aria-expanded",String(!translation.hidden));
          });
          transcript.setAttribute("aria-expanded","false");
          const play=button([icon("play"),"播放问题"],"secondary",()=>speech.play(english,status));
          const change=listening&&button([icon("shuffle"),"换个问法"],"secondary",()=>{
            speech.stop(false);
            index=(index+1)%options.length;
            status.textContent="";
            if(!answers.hidden)reveal.click();
            present();
            speech.play(options[index][0],status);
          });
          prompt.replaceChildren(h("div",{class:"wb-label"},listening?"随机问法 "+(index+1)+" / 4":"用英语回答"),title,translation,
            h("div",{class:"button-row"},play,change,speech.stopButton(),transcript),status);
        }
        present();
        function rate(rating) {
          const saved=assess(q,rating);
          results.push({q,rating,asked:options[index],saved});
          step();
        }
        const last=i===qs.length-1;
        const card=h("article",{class:"wb-paper wb-exercise"},
          h("div",{class:"wb-round-line"},h("strong",{},types[mode]),timer(seconds)),
          prompt,h("div",{class:"button-row wb-check"},reveal,saveButton(q,status)),answers,
          h("div",{class:"wb-rate"},h("p",{},last?"自评后查看整轮复盘":"自评后进入下一题"),
            h("div",{class:"button-row"},button("待复习","secondary",()=>rate("review")),
              button(["已掌握",icon("arrow")],"primary",()=>rate("learned")))));
        draw(top("第 "+(i+1)+" 题 / 共 "+qs.length+" 题"),progressBar(i+1,qs.length,"本轮进度"),card,speech.panel,
          i>0&&button("提前结束，复盘已答题目","text-button wb-finish",()=>{
            if(confirmUI("结束本轮并复盘已答的 "+i+" 题？")){stopClock();speech.stop(false);summary();}
          }));
        if(listening)speech.play(options[index][0],status);
      }
      function summary() {
        const retry=results.filter(r=>r.rating==="review").map(r=>r.q);
        draw(top(types[mode]),h("section",{class:"wb-paper wb-summary"},
          h("div",{class:"wb-kicker"},"本轮已完成 "+results.length+" 题"),
          h("h1",{},"整轮复盘"),h("p",{},"已掌握 "+(results.length-retry.length)+" 题，待复习 "+retry.length+" 题。展开题目，对照你刚才的回答。"),
          results.some(r=>!r.saved)&&h("p",{role:"status"},storageStatus()||"有进度未更新，请检查同步状态。"),
          results.map(({q,asked,rating},i)=>{
            const detail=h("details",{},h("summary",{},
              h("span",titlePair(q.lesson,(i+1)+". "),(i+1)+". "+q.lesson.zh),h("span",{class:rating==="review"?"wb-needs":""},rating==="review"?"待复习":"已掌握")));
            detail.addEventListener("toggle",()=>{
              if(!detail.open){speech.stopWithin(detail);return;}
              if(detail.children.length!==1)return;
              const recap=h("div",{},h("p",{class:"wb-note","data-jw-study":true},q.lesson.point),en("p",q.lesson.sampleEn),h("p",secondary,q.lesson.sampleZh));
              const full=h("div",{hidden:true});
              const expand=button("展开完整精讲","text-button",()=>{
                speech.stopWithin(detail);
                if(!full.childElementCount)full.append(guide(q,speech,true));
                full.hidden=!full.hidden;
                recap.hidden=!full.hidden;
                expand.textContent=full.hidden?"展开完整精讲":"收起完整精讲";
                expand.setAttribute("aria-expanded",String(!full.hidden));
              });
              expand.setAttribute("aria-expanded","false");
              detail.append(en("p",asked[0]),h("p",secondary,asked[1]),
                h("div",{class:"button-row"},read(asked[0],speech,"本轮问法"),expand),recap,full);
            });
            return detail;
          }),
          h("div",{class:"button-row wb-end"},retry.length>0&&button("重练待复习的 "+retry.length+" 题","primary",()=>round(retry,seconds)),
            button("再来一轮",retry.length?"secondary":"primary",()=>{speech.stop(false);start();}),
            link("返回精练","workbook","text-button"))),speech.panel);
      }
      step();
    }
    start();
  }
  function show(mode, group, signal){
    signal.addEventListener("abort",()=>{lastNotice=null;},{once:true});
    const q=items.find(q=>q.lesson.number===mode);
    if(q)detail(q,group,signal);
    else if(Object.hasOwn(types,mode))training(mode,signal);
    else {
      dashboard(mode);
      if(Object.hasOwn(groups,mode))requestAnimationFrame(()=>{
        if(!signal.aborted)root.querySelector(".wb-directory h2").scrollIntoView({block:"start"});
      });
    }
  }
  return {entry, progressLink, guide, followAnswer, show, detail, assess, countdown};
}

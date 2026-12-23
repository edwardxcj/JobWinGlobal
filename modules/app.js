import { nightMap } from "./nightMap.js";
import { foreignSpeech } from "./foreignSpeech.js";
import { setTitles } from "./titles.js";
import { publicQuestions } from "./access.js";
import { createWorkbook, workbookQuestions } from "./workbook.js";
import { attachTutorials } from "./tutorials.js";
import { renderRecruitment, renderResume } from "./tools.js";

import { studyEnglish, loadContent } from "./contentLanguage.js";
import { installLanguage, englishLabel, confirmUI } from "./language.js";

const routes = {
  home: "首页",
  interviews: "面试练习",
  practice: "面试练习",
  workbook: "双语面试精练",
  guide: "岗位面试精讲",
  foreign: "外企求职中心",
  chinese: "中国企业求职中心",
  recruitment: "全球职位地图",
  resume: "简历中心",
  english: "面试英语",
  progress: "我的进度",
};

const paths = {
  foreign: {
    english: "Foreign Companies",
    icon: "globe",
  },
  chinese: {
    english: "Chinese Companies",
    icon: "city",
  },
};

let phrases = [];

const root = document.querySelector("main");
installLanguage();
const memory = new Map();
const removed = Symbol();
let persistent = true;
const storagePrefix = "jobwin.phase1.";
const state = {
  get(key, fallback) {
    if (memory.has(key)) {
      const value = memory.get(key);
      return value === removed ? fallback : value;
    }
    if (key === 'applyProfile') return fallback;
    try {
      const value = localStorage.getItem(storagePrefix + key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      persistent = false;
      return fallback;
    }
  },
  async writeApplyProfile(value) { return this.set('applyProfile', value); },
  set(key, value) {
    if (key === 'applyProfile') { memory.set(key, value); return true; }
    try {
      localStorage.setItem(storagePrefix + key, JSON.stringify(value));
      memory.delete(key);
      return true;
    } catch {
      persistent = false;
      memory.set(key, value);
      return false;
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(storagePrefix + key);
      memory.delete(key);
      return true;
    } catch {
      persistent = false;
      memory.set(key, removed);
      return false;
    }
  },
};

function renderNode(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (value === null || value === undefined || value === false) continue;
    node.setAttribute(name, value === true ? "" : String(value));
  }
  for (const child of children.flat(Infinity)) {
    if (child !== null && child !== undefined && child !== false) node.append(child instanceof Node ? child : String(child));
  }
  return node;
}

function link(text, route, className = "secondary") {
  return renderNode("a", { href: "#" + route, class: className }, text);
}

function button(text, className = "secondary", action) {
  const element = renderNode("button", { type: "button", class: className }, text);
  if (action) element.addEventListener("click", action);
  return element;
}

function pageHead(title, description, cssClass = "") {
  return renderNode("header", { class: ("page-head " + cssClass).trim() },
    renderNode("h1", {}, title), description && renderNode("p", {}, description));
}

function storedIds(key) {
  const values = state.get(key, []);
  return new Set(Array.isArray(values) ? values : []);
}

function toggleId(key, id) {
  const values = storedIds(key);
  if (key === "learned") values.delete("review:" + id);
  if (values.has(id)) values.delete(id);
  else values.add(id);
  state.set(key, [...values]);
  return values.has(id);
}

function totalLearned(items) {
  const learned = storedIds("learned");
  return items.filter((question) => learned.has(question.id)).length;
}

function totalSaved(items) {
  const saved = storedIds("favorite");
  return items.filter((question) => saved.has(question.id)).length;
}

function progressBar(value, total, label) {
  return renderNode("progress", { value, max: Math.max(1, total), "aria-label": label });
}

function statusLine() {
  return renderNode("p", { role: "status", class: "action-status" });
}

function storageStatus() {
  return persistent ? "" : " 当前浏览器限制了存储，本次更改仅保留到页面关闭。";
}

function updateFooter() {
  const footer = document.querySelector(".footer-inner span:last-child");
  footer.textContent = persistent
    ? "收藏、进度、申请记录和草稿仅保存在当前浏览器。"
    : "浏览器当前限制了本地存储，记录仅保留到页面关闭。";
}

async function getData(name) {
  const embedded = document.getElementById("data-" + name);
  if (embedded) return JSON.parse(embedded.textContent);
  if (name === "workbook") return (await Promise.all(["01","11","21"].map(n=>getData("workbook/"+n)))).flat();
  if (name === "guides") {
    const files=await getData("guides/index");
    return Object.fromEntries(await Promise.all(files.map(async key=>[key,await getData("guides/"+key)])));
  }
  const response = await fetch(new URL("data/" + name + ".json", document.baseURI));
  if (!response.ok) throw new Error("无法读取 " + name);
  return response.json();
}

const openRoute = { controller: null };
let data, workbook;

// 矢量图标仅用于装饰，操作按钮始终保留可访问名称。
const symbols = {
  review: "M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5m4 0v5l3 2",
  headphones: "M3 15v-3a9 9 0 0 1 18 0v3M3 14a2 2 0 0 1 2-2h2v9H5a2 2 0 0 1-2-2Zm18 0a2 2 0 0 0-2-2h-2v9h2a2 2 0 0 0 2-2Z",
  bolt: "M14 2 4 14h7l-1 8 10-12h-7Z",
  upRight: "M5 19 19 5M6 5h13v13",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2",
  moon: "M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10z",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  chevron: "m9 6 6 6-6 6",
  globe: "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M2 12h20M12 2c-5 4-5 16 0 20 5-4 5-16 0-20Z",
  city: "M3 21h18M5 21V5l10-3v19m0-13 5 2v11M9 8h2m-2 4h2m-2 4h2",
  book: "M12 6C8 4 5 4 2 5v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-3-1-6-1-10 1v14",
  bag: "M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Zm4 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3m-14 5q10 4 20 0m-10 1v3",
  voice: "M3 11v2m4-7v12m5-15v18m5-14v10m4-7v4",
  note: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zm0 0v6h6M8 12h8m-8 4h5",
  compass: "M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0Zm-5-5-3 7-7 3 3-7Z",
  bookmark: "M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5Z",
  check: "m4 12 5 5L20 6",
  close: "M6 6l12 12M6 18 18 6",
  shuffle: "M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3",
  cap: "m2 9 10-5 10 5-10 5Zm4 2v6q6 4 12 0v-6m4-2v7",
  play: "M3 9h4l5-4v14l-5-4H3Zm13-1q4 4 0 8m3-11q6 7 0 14",
  filter: "M3 6h18M6 12h12m-9 6h6",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6"
};
function icon(id, size = 18) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  for (const [key, val] of Object.entries({viewBox: "0 0 24 24", width: size, height: size,
    fill: "none", stroke: "currentColor", "stroke-width": 1.85, "stroke-linecap": "round",
    "stroke-linejoin": "round", "aria-hidden": "true", class: "icon " + id})) svg.setAttribute(key, val);
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", symbols[id]);
  svg.append(path);
  return svg;
}
const h = renderNode;
function duo(c,e,node='span',cls=''){
  return h(node, {'data-jw-zh':c,'data-jw-en':e,class:cls}, c);
}
function themeControls(){
  const html=document.documentElement;
  const tone=document.querySelector('#np-tone');
  function display(t){
    html.dataset.tone=t;
    document.querySelector('meta[name="theme-color"]').content=t==='light'?'#fcfdf9':'#04110e';
    tone.replaceChildren(icon(t==='light'?'moon':'sun',23));
    const name = html.lang==='en' ? (t==='light'?'Use dark mode':'Use light mode'):(t==='light'?'切换到深色':'切换到浅色');
    tone.setAttribute('aria-label',name);
    tone.title=name;
  }
  // Only the appearance preference is device-local. Personal records
  // continue to use the existing signed-in account store.
  const key='jw-ui-tone';
  let pref='dark';
  try { const storage=window.localStorage; if(storage.getItem(key)==='light')pref='light'; } catch {}
  display(pref);
  new MutationObserver(()=>{if(tone.isConnected)display(html.dataset.tone)}).observe(html,{attributes:true,attributeFilter:['lang']});
  tone.onclick=()=>{
    display(html.dataset.tone==='light'?'dark':'light');
    try { const storage=window.localStorage; storage.setItem(key,html.dataset.tone); } catch {}
  };
}
themeControls();
function showHome(route="home") {
  const hub=route==='interviews';
  const start=button([icon('voice',21),duo('模拟面试','Mock interview')],hub?'primary':'np-outline',()=>choosePractice());
  const last=state.get("lastQuestion","");
  const recent=data.questions.find(q=>q.id===last);
  const now=Date.now();
  const totalJobs=hub?0:Object.values(data.positions.groups).reduce((n,rows)=>n+rows.reduce((k,j)=>k+Number(!j[6]||Date.parse(j[6])>now),0),0);
  const count=x=>x.toLocaleString('en-US');
  const totalQs=data.banks.foreign.primary.length+data.banks.chinese.primary.length;
  const intro=hub?h('section',{class:'np-intro'},h('div',{},duo('面试练习','Interview practice','h1'),
      duo('按企业类型和岗位选题，先试答，再读精讲。','Pick a role, try a question, then compare your answer with the walkthrough.','p','muted')),
      h('div',{class:'button-row'},start,link([icon('book'),duo('双语面试精练','Bilingual drills')],'workbook','secondary'),
        recent&&link('查看上次的题',questionRoute(recent),'text-button'))):
    h('section',{class:'np-hero'},
      h('div',{class:'np-world'},nightMap({world:data.world,hero:true,signal:openRoute.controller.signal,
        onCity:name=>{location.hash='recruitment/city/'+encodeURIComponent(name)},
        onCountry:iso=>{location.hash='recruitment/region/'+iso}})),
      h('div',{class:'np-copy'},
        h('h1',{},duo('下一站，','Where will '),duo('你想去哪里？','you go next?')),
        duo('找全球职位，打磨简历，练习中英文面试。','Explore jobs worldwide, tailor your resume and practice interviews in English or Chinese.','p'),
        h('div',{class:'np-launch'},link([duo('探索全球职位','Explore jobs'),icon('upRight',21)],'recruitment','np-cta'),start),
        h('div',{class:'np-stats'},
          link([h('strong',{},count(totalJobs)),duo('个职位','jobs')],'recruitment','np-figure'),
          link([h('strong',{},count(totalQs)),duo('道面试题','questions')],'interviews','np-figure'))));
  const cards=Object.keys(paths).map(market=>{
    const international=market==='foreign';
    const {primary,questions}=data.banks[market];
    const n=totalLearned(questions);
    const roles=sortedValues(primary,'roleFamily').length;
    return h('a',{href:'#'+market,class:'np-path'},
     h('span',{class:'np-art','data-place':international?'伦敦':'上海','aria-hidden':'true'}),
     h('div',{class:'np-path-text'},
      h('h3',{},international?duo('外企求职','Global companies'):duo('中国企业','Chinese companies')),
      duo(count(primary.length)+(international?' 道双语题':' 道中文题')+' · '+roles+' 个岗位方向',count(primary.length)+(international?' bilingual':' Chinese')+' questions · '+roles+' roles','p'),
      h('span',{class:'np-entry'},duo('进入题库','Browse questions'),icon('arrow',19),n>0&&duo('已学 '+n,n+' studied','small'))));
  });
  const items=[
    hub?['review','我的进度','My progress','progress']:['book','双语面试精练','Bilingual drills','workbook'],
    ['voice','面试英语','Interview English','english'],
    ['note','简历中心','Resume center','resume'],
    ['bag','我的申请','My applications','recruitment/applications']
  ];
  root.replaceChildren(intro,
    h('section',{class:'np-section'},
      h('div',{class:'section-title'},hub?duo('选择题库','Question banks','h2'):duo('面试练习','Interview practice','h2'),
      link([icon('bookmark',17),duo('我的收藏','Saved questions')],'progress/favorite','mini-link')),
      h('div',{class:'np-paths'},cards),
      h('div',{class:'np-tools'},items.map(([i,c,e,href])=>link([icon(i,22),duo(c,e),icon('upRight',16)],href,'np-tool'))),
      !hub&&recent&&link([icon('review'),duo('继续上次练习','Resume practice')],questionRoute(recent),'mini-link')));
}

// 按用户选择的题库抽题，优先未学，保留当前组的顺序，刷新也能回到同一组。
function choosePractice(defaultMarket, pool) {
  const dialog = h("dialog", {class: "chooser", "aria-labelledby": "choose-label"});
  const dismiss=()=>dialog.close ? dialog.close() : dialog.remove();
  const close = button(icon("close",22), "icon-button", () => dismiss());
  close.setAttribute("aria-label", "关闭");
  const markets = Object.keys(paths).map((m,i) => {
    const input = h("input", {type: "radio", name: "market", value: m, checked: i===0});
    return h("label", {}, input, h("span", {}, icon(paths[m].icon), m === "foreign" ? "外企" : "中国企业"));
  });
  const [roleField,role] = selectOptions("岗位方向", "role", []);
  const [positionField,position] = selectOptions("具体岗位","position",[]);
  const [typeField,type] = selectOptions("练习类型","kind",["full","quick","follow"],
    key=>({full:"综合题",quick:"快练题",follow:"追问"})[key]);
  type.firstChild.textContent="全部主问题";
  const [sizeField,size] = selectOptions("练习数量", "limit", [3,5,10,1], n=>n+" 题");
  size.firstChild.remove();
  const summary = h("p", {class:"muted",role:"status"});
  const go = h("button",{type:"submit",class:"primary"});
  const form = h("form",{},
    !defaultMarket && h("fieldset", {},h("legend",{}, "求职方向"), h("div",{class:"market-choices"},markets)),
    !pool && roleField, !pool && positionField, !pool && typeField, sizeField, summary, go);
  let choices=[], market=defaultMarket;
  function update() {
    const selected = defaultMarket || form.querySelector("input:checked").value;
    const bank = pool || (type.value ? data.banks[selected].questions.filter(q=>q.kind===type.value) : data.banks[selected].primary);
    if (selected !== market || !role.dataset.ready || role.dataset.kind !== type.value) {
      const previous=role.value;
      role.dataset.kind=type.value;
      market = selected;
      role.replaceChildren(h("option", {value:""}, "不限岗位"), ...sortedValues(bank, "roleFamily").map(t => h("option",{value:t}, t)));
      if(Array.from(role.options).some(option=>option.value===previous))role.value=previous;
      role.dataset.ready = "true";
    }
    choices = bank.filter(q => !role.value || q.roleFamily === role.value);
    if(!pool){
      setPositions(position,choices);
      if(position.value)choices=choices.filter(q=>q.position===position.value);
    }
    const n = Math.min(Number(size.value), choices.length);
    for (const opt of size.options) opt.textContent = Number(opt.value) > choices.length
      ? opt.value + " 题（可练 " + choices.length + " 题）" : opt.value + " 题";
    summary.textContent = "共匹配 " + choices.length + " 题，优先练习未学题目。";
    go.replaceChildren("开始练习 " + n + " 题",icon("arrow"));
    go.disabled = !n;
  }
  dialog.append(h("div",{class:"dialog-title"},h("h2",{id:"choose-label"},pool ? "练习筛选结果" : "选择练习范围"),close), form);
  form.addEventListener("change", update);
  form.addEventListener("submit", e => {
    e.preventDefault();
    if (!choices.length) return;
    const learned=storedIds("learned");
    const ids=choices.map(q=>({id:q.id, order:Number(learned.has(q.id))+Math.random()}))
      .sort((a,b)=>a.order-b.order).slice(0,Number(size.value)).map(q=>q.id);
    dismiss();
    const target = "#practice/"+market+"/"+ids.join(",");
    if(location.hash===target) navigate();
    else location.hash=target;
  });
  root.append(dialog);
  update();
  dialog.addEventListener("close",()=>dialog.remove(),{once:true});
  if (dialog.showModal) dialog.showModal();
  else dialog.setAttribute("open","");
}

// Keep the study locale in the view. The same question, speech source and
// draft IDs survive a language change, including a mid-round switch.
const pairedChinese={translate:"no",lang:"zh-CN",class:"study-secondary"};
function studyTitle(q,tag="span",prefix="",englishPrefix=prefix) {
  const native=(q.title===q.questionZh&&q.questionEn)||studyEnglish(q.title);
  return h(tag,{"data-jw-study":true,"data-jw-en":native&&englishPrefix+native},prefix+q.title);
}

function showPractice(market, raw, signal) {
  const bank = Object.hasOwn(paths,market) && data.banks[market];
  const ids = new Set((raw || "").split(",").slice(0,10));
  const group = bank && Array.from(ids, id=>bank.questions.find(q=>q.id === id)).filter(Boolean);
  if (!group?.length) { root.replaceChildren(pageHead("这组题暂时无法打开","请回到首页重新选择练习范围。"),link("回到首页","home")); return; }
  const bilingual=market==="foreign";
  const speech=makeSpeech(signal,!bilingual,bilingual);
  const frame=h("section",{class:"practice-frame"});
  const drafts = new Map();
  let clock;
  const stopTimer=()=>{clock?.stop();clock=null;};
  signal.addEventListener("abort",stopTimer,{once:true});
  let current = 0;
  function step(index, focus=true) {
    stopTimer();
    speech?.stop(false);
    current = index;
    const q=group[index];
    const finalStep=index===group.length;
    const back=group.length===1?link([icon("book"),"返回本题精讲"],questionRoute(group[0].parent||group[0]),"mini-link"):
      link([icon("book"), "返回"+(market==="foreign"?"外企":"中国企业")+"题库"],openRoute.reading?.market===market?openRoute.reading.entry:market,"mini-link");
    const bar=h("div",{class:"step-head"},back,h("span",{},finalStep?"本组回顾":"第 "+(index+1)+" 题 / 共 "+group.length+" 题"));
    const progress=progressBar(finalStep?index:index+1,group.length,"练习进度");
    if (finalStep) {
      const ratings=storedIds("learned");
      const review=group.filter(item=>ratings.has("review:"+item.id));
      frame.replaceChildren(bar, progress, pageHead("本组练习回顾", "本组共 "+group.length+" 题，已学 "+totalLearned(group)+" 题，待复习 "+review.length+" 题。"),
        h("div",{class:"review-list"},group.map((item,i)=>button([studyTitle(item,"span",(i+1)+". "),h("span",{},
          ratings.has(item.id)?"已学":review.includes(item)?"待复习":"再练习"),icon("chevron")],"review-row",()=>step(i)))),
        h("div",{class:"button-row"},button("再选一组","primary",()=>choosePractice(market)),link("查看我的进度","progress")));
    } else {
      const guest=state.resumeScope==="guest";
      if(!guest)state.set("lastQuestion", q.id);
      const input=h("textarea",{rows:4,maxlength:5000,placeholder:guest?
        "写下你的思路，或直接开口练习。访客草稿仅在本页保留。":"写下你的思路，或直接开口练习。点「保存草稿」留到下次继续。"});
      const key="notes";
      input.value=drafts.get(q.id) ?? state.get(key,{})?.[q.id] ?? "";
      input.addEventListener("input",()=>drafts.set(q.id,input.value));
      const note = statusLine();
      const save=button("保存草稿","secondary",()=>{
        if (!input.value.trim()) { note.textContent="请先写下回答。";return; }
        const ok=state.set(key,{...state.get(key,{}),[q.id]:input.value});
        note.textContent=ok?(guest?"草稿暂存在本页，刷新或关闭后会清除。":"草稿已保存到当前浏览器。"):
          "暂时无法保存草稿，请先复制你的回答。";
        updateFooter();
      });
      const del=button("删除草稿","text-button",()=>{
        if(!confirmUI("确定删除本题的草稿并清空输入框？"))return;
        const notes={...state.get(key,{})}; delete notes[q.id];
        input.value=""; drafts.set(q.id,"");
        note.textContent=state.set(key,notes)?"已删除本题草稿。":"无法更新本地存储，请检查浏览器权限。";
        updateFooter();
      });
      const answer=h("details",{class:"practice-answer"},h("summary",{},q.parent?"查看追问示范回答":"查看精讲与参考回答"),answerContent(q,speech,true));
      const heading=h("h1",bilingual?{lang:"en"}:{"data-jw-study":true},bilingual?q.questionEn:q.questionZh);
      const translation=bilingual&&h("p",pairedChinese,q.questionZh);
      const lesson=q.tutorial||q.lesson;
      const variants=lesson&&[[q.questionEn,q.questionZh],...lesson.variants];
      let phrasing=0;
      const seconds=q.kind==="full"?90:60;
      const clockArea=h("span",{class:"guide-clock"});
      function idle(){
        stopTimer();
        clockArea.replaceChildren(button("计时练习 · "+seconds+" 秒","mini-link",()=>{
          answer.open=false;
          clock=workbook.countdown(seconds);
          clockArea.replaceChildren(clock.node,button("重置","text-button",idle));
        }));
      }
      idle();
      answer.addEventListener("toggle",()=>{
        if(answer.open&&answer.isConnected){idle();speech?.stop(false);}
      });
      const original=variants&&h("details",{class:"wb-more wb-original",hidden:true},
        h("summary",{},"核对原题条件"),bilingual&&h("p",{lang:"en"},q.questionEn),h("p",bilingual?pairedChinese:{"data-jw-study":true},q.questionZh));
      const change=variants&&button([icon("shuffle"),"换个问法"],"mini-link",()=>{
        idle();
        speech?.stop(false);
        phrasing=(phrasing+1)%variants.length;
        const [en,zh]=variants[phrasing];
        heading.textContent=en||zh;
        if(translation)translation.textContent=zh;
        original.hidden=phrasing===0;
        original.open=false;
        change.replaceChildren(icon("shuffle"),"换个问法 · "+(phrasing+1)+" / "+variants.length);
        answer.open=false;
      });
      heading.setAttribute("aria-live","polite");
      const pager=h("div",{class:"button-row pager"},
        index>0 && button("上一题","secondary",()=>step(current-1)),
        button([index===group.length-1?"本组回顾":"下一题",icon("arrow")],"primary",()=>step(current+1)));
      frame.replaceChildren(bar,progress,h("div",{class:"practice-body "+market},
        h("div",{class:"practice-meta"},q.position," / ",q.module),questionContext(q),
        heading,translation,h("div",{class:"guide-practice-options"},change,clockArea),original,
        actionsFor(q,speech,()=>{},false,()=>heading.textContent),
        h("label",{class:"field-label"},"我的回答",input),
        h("div",{class:"button-row"},save,del),note,answer,pager), speech?.panel || "");
    }
    if (focus) {const title=frame.querySelector("h1");title.tabIndex=-1;title.focus({preventScroll:true});window.scrollTo(0,0);}
  }
  root.replaceChildren(frame);
  step(0,false);
}

// English interview drills always play their source audio. In the local
// company bank, match the language of the displayed question and answer.
let voiceIndex;
function loadVoices(){
  if(voiceIndex)return voiceIndex;
  const clips=new Map(Object.entries(JSON.parse(document.getElementById('data-voices')?.textContent||'{}')));
  const ids=JSON.parse(document.getElementById('data-bank-voices')?.textContent||'""');
  if(ids){
    const bank=foreignSpeech(data.banks.foreign.primary);
    if(ids.length!==bank.size*16)throw Error('Inconsistent interview audio index');
    let offset=0;
    for(const text of bank.keys()){
      clips.set(text,ids.slice(offset,offset+16));
      offset+=16;
    }
  }
  return voiceIndex=clips;
}
function makeSpeech(signal, localized=false, recorded=false) {
  const aiId='jobwin-interview-ai';
  const audio=recorded&&window.Audio?new Audio():null;
  const hasAI=!!(audio?.canPlayType?.('audio/mpeg')&&loadVoices().size);
  const canPlayAI=()=>hasAI&&!chinese();
  let useAI=hasAI;
  if(audio)audio.preload='none';
  const chinese=()=>localized&&document.documentElement.lang!=="en";
  const badge=hasAI?h('span',{class:'ie-ai'},'AI 人声'):null;
  const synth = window.speechSynthesis;
  const supportsSpeech = Boolean(synth && window.SpeechSynthesisUtterance);
  const status = statusLine();
  const select = renderNode("select", { "aria-label": localized?"语音":"英语语音" });
  const defaultRate=hasAI?1:0.95;
  const rate = renderNode("input", { type: "range", min: "0.7", max: "1.2", step: "0.05", value: state.get("speechRate", defaultRate) || defaultRate });
  const rateText = renderNode("span", { "aria-live": "off" }, rate.value + " 倍");
  let voices = [], chineseVoice = "";
  let sequence = 0;
  let speaking = null;
  let activeStatus = null;
  let activeControl = null;
  function resetControl() {
    if (!activeControl) return;
    activeControl.classList.remove('voice-playing');
    if(!activeControl.dataset.labelled)activeControl.replaceChildren(icon("play",18));
    activeControl.setAttribute("aria-label",activeControl.dataset.playLabel);
    activeControl.title=activeControl.dataset.playLabel;
    activeControl=null;
  }
  const selectedKey = (voice) => voice.voiceURI || voice.name + " " + voice.lang;

  function stop(announce = true) {
    sequence++;
    if(audio&&speaking===audio){
      audio.onplaying=audio.onended=audio.onerror=null;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    resetControl();
    if (synth?.speaking || synth?.pending) synth.cancel();
    if (speaking && activeStatus && !announce) activeStatus.textContent = "";
    if (!announce && speaking) status.textContent = "";
    if (announce && speaking) {
      status.textContent = "已停止朗读。";
      if (activeStatus) activeStatus.textContent = "已停止朗读。";
    }
    speaking = null;
    activeStatus = null;
  }

  const stopButton = button("停止朗读", "secondary", () => stop());

  function updateVoices() {
    const lang=chinese()?/^zh(?:[-_]|$)/i:/^en(?:[-_]|$)/i;
    voices = supportsSpeech ? synth.getVoices().filter((voice) => lang.test(voice.lang)) : [];
    select.replaceChildren();
    if(canPlayAI())select.append(renderNode('option',{value:aiId},'AI 对话 · 美式英语'));
    if (!voices.length&&!canPlayAI()) {
      select.append(renderNode("option", {}, chinese()?"暂无可用中文语音":"暂无可用英语语音"));
      status.textContent = supportsSpeech
        ? (chinese()?"当前浏览器没有提供可用的中文语音。":"当前浏览器没有提供可用的英语语音。")
        : "当前浏览器不支持朗读。";
    } else {
      select.append(...voices.map((voice) => renderNode("option", { value: selectedKey(voice) },
        voice.name + "（" + voice.lang + "）")));
      const preference = chinese()?chineseVoice:state.get("speechVoice", "");
      const preferred = voices.find((voice) => selectedKey(voice) === preference)
        ?? voices.find(voice=>/natural|neural|premium|enhanced|自然|神经网络/i.test(voice.name))
        ?? (chinese()?voices.find(voice=>/^zh[-_](?:CN|Hans)(?:[-_]|$)/i.test(voice.lang)):undefined)
        ?? voices.find((voice) => voice.default)
        ?? voices[0];
      select.value = canPlayAI()&&(useAI||!preferred)?aiId:selectedKey(preferred);
      if (!speaking) status.textContent = "已找到 " + voices.length + (chinese()?" 个中文语音。":" 个英语语音。");
    }
    if(badge)badge.hidden=select.value!==aiId;
    if(canPlayAI()&&select.value===aiId&&!speaking)status.textContent='面试官和应聘者分别由两种 AI 人声朗读。';
    select.disabled = !voices.length&&!canPlayAI();
    rate.disabled = stopButton.disabled = select.disabled;
  }

  updateVoices();
  document.getElementById("jw-language")?.addEventListener("click",()=>{
    stop(false);
    if(localized)updateVoices();
  },{signal});
  synth?.addEventListener?.("voiceschanged", updateVoices, { signal });
  signal.addEventListener("abort", () => stop(false));
  select.addEventListener("change", () => {
    stop(false);
    if(canPlayAI())useAI=select.value===aiId;
    if(chinese())chineseVoice=select.value;
    else if(select.value!==aiId)state.set("speechVoice",select.value);
    updateVoices();
  });
  rate.addEventListener("input", () => {
    if(audio&&speaking===audio)audio.playbackRate=Number(rate.value);
    rateText.textContent = rate.value + " 倍";
    state.set("speechRate", Number(rate.value));
  });

  function play(text, feedback, control) {
    if (control && control === activeControl) { stop(false); return; }
    stop(false);
    updateVoices();
    const useRecorded=canPlayAI()&&select.value===aiId;
    const clip=useRecorded?voiceIndex.get(text):null;
    if(useRecorded&&!clip){
      feedback.textContent=status.textContent='这段 AI 语音暂不可用，请在朗读设置中选择设备语音。';
      return;
    }
    if(!clip&&!voices.length){
      feedback.textContent = status.textContent + (chinese()?" 可继续阅读中文内容。":" 可继续阅读英文内容。");
      return;
    }
    const token = sequence;
    if(localized&&!chinese()&&/[\u3400-\u9fff]/.test(text)){
      feedback.textContent = "英文译文暂不可用。";
      return;
    }
    if(clip){
      speaking=audio;
      activeStatus=feedback;
      if(control){
        activeControl=control;
        control.classList.add('voice-playing');
        control.setAttribute('aria-label','停止朗读');
        control.title='停止朗读';
        if(!control.dataset.labelled)control.replaceChildren(h('span',{class:'wb-stop','aria-hidden':'true'}));
      }
      feedback.textContent='正在准备朗读。';
      const finish=error=>{
        if(sequence!==token||speaking!==audio)return;
        resetControl();
        speaking=activeStatus=null;
        status.textContent=error?'AI 语音加载失败，请重试或在朗读设置里选择设备语音。':'朗读结束。';
        feedback.textContent=error||!control?status.textContent:'';
      };
      audio.onplaying=()=>{
        if(sequence===token)status.textContent=feedback.textContent='正在朗读。';
      };
      audio.onended=()=>finish(false);
      audio.onerror=()=>finish(true);
      // Only published text may select a static clip. Never send text to a TTS service.
      const host=location.protocol==='file:'?'https://www.jobwinglobal.com':'';
      audio.src=host+'/data/voice/'+clip+'.mp3';
      audio.playbackRate=Number(rate.value);
      audio.preservesPitch=true;
      try{audio.play()?.catch(()=>finish(true));}catch{finish(true);}
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voices.find((voice) => selectedKey(voice) === select.value) ?? voices[0];
    utterance.lang = utterance.voice.lang;
    utterance.rate = Number(rate.value);
    activeStatus = feedback;
    if (control) {
      activeControl=control;
      control.classList.add('voice-playing');
      if(!control.dataset.labelled)control.replaceChildren(h("span",{class:"wb-stop","aria-hidden":"true"}));
      control.setAttribute("aria-label","停止朗读");
      control.title="停止朗读";
    }
    speaking = utterance;
    feedback.textContent = "正在准备朗读。";
    utterance.addEventListener("start", () => {
      if (token === sequence) status.textContent = feedback.textContent = "正在朗读。";
    });
    utterance.addEventListener("end", () => {
      if (token !== sequence) return;
      resetControl();
      speaking = null;
      activeStatus = null;
      status.textContent = "朗读结束。";
      feedback.textContent = control ? "" : status.textContent;
    });
    utterance.addEventListener("error", () => {
      if (token !== sequence) return;
      resetControl();
      speaking = null;
      activeStatus = null;
      status.textContent = feedback.textContent = "这次朗读未能播放，请试用另一语音。";
    });
    try {
      synth.speak(utterance);
    } catch {
      stop(false);
      status.textContent = feedback.textContent = "这次朗读未能播放。";
    }
  }

  const panel = renderNode("details", { class: "speech-settings" },
    renderNode("summary", {}, localized?"朗读设置":"英语朗读设置"),
    renderNode("div", { class: "speech-fields" },
      renderNode("label", { class: "field-label" }, "语音", select),
      renderNode("label", { class: "field-label" }, "语速 ", rateText, rate),
      stopButton),
    status);
  if(badge)panel.querySelector('summary').append(badge);
  panel.addEventListener("toggle", () => { if (panel.open && !speaking) updateVoices(); });
  function stopWithin(area) {
    if (activeStatus && area.contains(activeStatus)) stop(false);
  }
  return { panel, play, stop, stopWithin, hasAI, stopButton: () => button("停止", "secondary", () => stop()) };
}

function selectOptions(label, key, items, getLabel = (entry) => entry) {
  const control = renderNode("select", { name: key },
    renderNode("option", { value: "" }, "全部" + label),
    items.map((item) => renderNode("option", { value: item }, getLabel(item))));
  return [renderNode("label", { class: "field-label" }, label, control), control];
}

function sortedValues(items, key) {
  return [...new Set(items.map((item) => item[key]))].filter(Boolean).sort((a, b) => a.localeCompare(b, "zh-CN"));
}

function setPositions(select,items){
  const selected=select.value;
  const values=sortedValues(items,"position");
  select.replaceChildren(h("option",{value:""},"全部具体岗位"),
    ...values.map(value=>h("option",{value},value)));
  if(values.includes(selected))select.value=selected;
}

function questionRoute(q) {
  return q.lesson ? "workbook/" + q.lesson.number : (q.parent?"":"guide/")+q.market+"/"+q.id;
}

function actionsFor(question, speech, onAction, practiceLink = false, prompt=()=>question.questionEn) {
  const status = statusLine();
  const actionArea = h("div", {class:"button-row"});
  const updates=[];
  for (const [key, label, selectedLabel, glyph] of [
    ["favorite","收藏","已收藏","bookmark"],["learned","标为已学","已学","check"],["review","待复习","待复习","review"]
  ]) {
    const selectedNow=()=>key==="review"?storedIds("learned").has("review:"+question.id):storedIds(key).has(question.id);
    const update = () => {
      const selected = selectedNow();
      action.replaceChildren(icon(glyph, 17),selected?selectedLabel:label);
      action.setAttribute("aria-pressed", String(selected));
    };
    const action = button(label, "secondary", () => {
      const before=selectedNow();
      if(key==="favorite")toggleId(key,question.id);
      else workbook.assess(question,before?null:key);
      updates.forEach(fn=>fn());
      updateFooter();
      status.textContent = before===selectedNow()?"未能更新，请检查同步状态。":
        (key === "favorite" ? "收藏" : "学习") + "状态已更新。" + storageStatus();
      onAction(key);
    });
    update();
    updates.push(update);
    actionArea.append(action);
  }
  if (speech) {
    function appendRead(label, getText){
      const control=button([icon('play',17),label],'secondary',()=>speech.play(getText(),status,control));
      control.dataset.labelled='1';
      control.dataset.playLabel=label;
      actionArea.append(control);
    }
    appendRead('朗读问题',prompt);
    if(question.sampleAnswerEn||question.sampleAnswerZh)appendRead('朗读答案',()=>{
      const selector=question.parent?".wb-follow-answer p":".wb-example .answer-block p";
      const visible=actionArea.closest(".question-body,.practice-body").querySelector(selector)?.textContent;
      return question.sampleAnswerEn||visible||question.sampleAnswerZh;
    });
    actionArea.append(speech.stopButton());
  }
  if (practiceLink) {
    const note = state.get("notes",{})?.[question.id];
    actionArea.append(link(note ? "继续写回答" : "自己练习", "practice/"+question.market+"/"+question.id,"text-button"));
    if(!question.parent)actionArea.append(link([icon("book",16),"精讲阅读模式"],questionRoute(question),"text-button"));
  }
  return h("div",{class:"question-actions"},actionArea,status);
}

function followId(parent,index) {
  return parent.id+"-follow-"+(index+1);
}

function questionContext(q) {
  if(!q.parent)return null;
  const p=q.parent;
  return h("div",{class:"case-context"},p.title===p.questionZh?h("strong",{},"原题背景"):studyTitle(p,"strong","原题背景 · ","Original question · "),
    p.questionEn&&h("p",{lang:"en"},p.questionEn),h("p",p.questionEn?pairedChinese:{"data-jw-study":true},p.questionZh),
    link("查看原题和示范回答",questionRoute(p),"mini-link"));
}

function answerContent(q,speech,inRound=false) {
  if(!q.parent)return workbook.guide(q,speech,inRound);
  if(q.parent.lesson)return workbook.followAnswer(q.parent,speech);
  const w=q.parent.tutorial;
  return h("div",{class:"answer-content wb-guide wb-follow-guide","data-jw-study":true},
    h("p",{class:"wb-note"},h("strong",{},"原题要点"),w.point),
    h("section",{},h("h3",{},"追问怎么答"),h("p",{},w.followTips[q.index]),
      workbook.followAnswer(q.parent,speech,q.index)),
    h("details",{class:"wb-more"},h("summary",{},"回顾原题思路和完整精讲"),
      workbook.guide(q.parent,speech,true)));
}

function questionCard(question, bank, speech, onAction) {
  const bilingual=question.market==="foreign";
  const status = h("span", {class:"status-tag"});
  const refresh = () => {
    const tags=[];
    if (storedIds("favorite").has(question.id)) tags.push("已收藏");
    if (storedIds("learned").has(question.id)) tags.push("已学");
    if (storedIds("learned").has("review:"+question.id)) tags.push("待复习");
    if (state.get("notes",{})?.[question.id]) tags.push("有草稿");
    status.textContent = tags.join(" / ");
  };
  const card = h("details", {class:"question",name:"bank-questions","data-id":question.id},
    h("summary", {}, h("span",{class:"question-summary-copy"},
      question.parent?studyTitle(question.parent,"strong","追问 · ","Follow-up · "):studyTitle(question,"strong"),
      (bilingual||question.kind!=="quick")&&h("span",bilingual?
        {class:"subtle"+(!question.parent&&question.title===question.questionZh?" study-secondary":""),lang:"en"}:
        {class:"subtle","data-jw-study":true},bilingual?question.questionEn:question.questionZh),
      h("span",{class:"question-meta"},h("span",{},question.companyType),h("span",{},question.module), h("span",{},question.position),
        !question.parent&&h("span",{class:"guide-label "+question.market},icon("book",14),"精讲"),status)),
      h("span",{class:"question-chevron"},icon("chevron"))));
  refresh();
  card.addEventListener("toggle", () => {
    if (!card.isConnected) return;
    if (!card.open) { speech?.stopWithin(card); return; }
    if(state.resumeScope!=="guest")state.set("lastQuestion",question.id);
    if (!card.querySelector(".question-body")) card.append(h("div",{class:"question-body "+question.market},
      bilingual && (question.parent||question.title!==question.questionZh) && h("p",pairedChinese,question.questionZh),
      questionContext(question),
      h("div",{class:"muted"},[question.industry,question.format,question.tier,question.round && "建议阶段 · "+question.round].filter(Boolean).join(" / ")),
      actionsFor(question,speech,key=>{refresh(); onAction(key);},true,()=>
        question.questionEn||(card.querySelector(".question-summary-copy>.subtle")||card.querySelector("summary strong")).textContent),
      answerContent(question,speech)));
    if (card.getBoundingClientRect().top < 0) card.scrollIntoView({block:"start"});
  });
  return card;
}

function showBank(market, mode, signal) {
  const entry=location.hash.slice(1);
  const restore=openRoute.reading?.entry===entry?openRoute.reading:null;
  openRoute.reading=null;
  const bank=data.banks[market];
  const items=bank.questions;
  const bilingual=market==="foreign";
  const speech=makeSpeech(signal,!bilingual,bilingual);
  const specific=items.find(q=>q.id===mode);
  const placeholder=bilingual?"搜索中英文问题、岗位或关键词":"搜索问题、岗位或关键词";
  const search=h("input",{type:"search",name:"query",placeholder,autocomplete:"off","aria-label":placeholder});
  const select=(name,key)=>selectOptions(name,key,sortedValues(items,key));
  const [roleField,role]=select("岗位方向","roleFamily");
  const [moduleField,topic]=select("题目模块","module");
  const [typeField,company]=select(market==="chinese"?"单位类型":"企业类型","companyType");
  if(market==="chinese"&&mode==="civil")company.value="公务员";
  if(market==="chinese"&&mode==="soe")company.value="国企央企";
  const [positionField,position]=select("具体岗位","position");
  const [formatField,format]=select("面试形式","format");
  const [industryField,industry]=select("行业","industry");
  const [roundField,round]=select("练习阶段","round");
  const [tierField,tier]=select("题型","tier");
  const modes={all:"全部题目",favorite:"已收藏",learned:"已学",review:"待复习",unlearned:"未学",notes:"有草稿"};
  let active=Object.hasOwn(modes,mode)?mode:"all";
  let pinned=specific, page=0, matches=[];
  const pageSize=10;
  const kinds={all:"全部",full:"综合题",quick:"快练题",follow:"追问"};
  let kind=Object.hasOwn(kinds,mode)?mode:"all";
  const kindButtons=Object.entries(kinds).map(([key,title])=>{
    const b=button([title,h("span",{})],"mode",()=>{kind=key;refresh();});
    b.dataset.kind=key;
    return b;
  });
  const extra=[topic,industry,format,round,tier];
  const filters=[role,position,company,...extra];
  const indicator=h("span");
  const recentOnly=h("input",{type:"checkbox",name:"recent"});
  recentOnly.checked=mode==="latest";
  const isNew = q => bank.latestSet ? q.batch===bank.latestSet : q.addedOn===bank.latestBatch;
  const added=items.filter(isNew).length;
  const moreFilters=h("details",{class:"more-filters"},h("summary",{},icon("filter",16),"更多筛选",indicator),
    h("div",{class:"filter-grid"},moduleField,industryField,formatField,roundField,tierField),

    h("p",{class:"muted"},"练习阶段是选题建议，实际面试轮次以招聘单位通知为准。找不到目标岗位时，可选相近方向或搜索工作内容。"));
  const stats=h("p");
  const heading=h("header",{class:"page-head bank-head "+market},
    h("div",{},h("div",{class:"path-type",lang:"en"},icon(paths[market].icon,19), paths[market].english),
      h("h1",{},routes[market]), stats),
    h("div",{class:"button-row bank-actions"}, bilingual && link([icon("voice"),"面试英语"],"english"),
      link([icon("note"),"简历中心"],"resume/"+market),link([icon("compass"),"全球职位"],"recruitment/"+market)));
  const count=h("p",{role:"status","aria-live":"polite"});
  const listHeading=h("h2",{tabindex:"-1"},market==="foreign"?"外企总题库":"中国企业总题库");
  const results=h("div",{class:"question-list"});
  const moreResults=h("div",{class:"more-results"});
  const normalize=(s)=>s.normalize("NFKC").toLowerCase().trim();
  // Build once per bank. Include both languages to preserve a search
  // across toggles and keep returning from a guide inexpensive.
  const searchIndex = bank.searchIndex ??= items.map(question=>({
    question,
    terms:normalize([...["companyType","roleFamily","position","module","industry","title"].map(k=>englishLabel(question[k])),
      ...(bilingual?[]:[question.questionZh,question.sampleAnswerZh,question.parent?.questionZh,
        ...(question.tutorial?.variants||[]).map(([,zh])=>zh)].map(studyEnglish)),
      question.parent?.title,question.parent?.questionZh,question.parent?.questionEn,
      question.lesson?.variants.flat().join(" "), question.lesson?.cues.flat().join(" "),
      question.tutorial?.variants.flat().join(" "), question.tutorial?.cues.flat().join(" "),
      ...["title","questionZh","questionEn","assessesZh","companyType","roleFamily","position","module",
        "format","industry","round","tier","followUpsEn","followUpsZh","sampleAnswerZh","sampleAnswerEn"].map(k=>question[k])].join(" ")),
  }));
  const reset=button("清除筛选","text-button",resetFilters);
  const practice=button([icon("shuffle"),"抽题练习"],"primary",()=>choosePractice(market,matches));
  const readGuide=link([icon("book",18),"开始精讲"],market,"secondary guide-start "+market);
  const modeButtons=Object.entries(modes).map(([key,title])=> {
    const control=button(title,"mode",()=>{
      active=key; refresh();
    });
    control.dataset.key=key;
    return control;
  });
  const form=h("form",{class:"bank-controls"},
    h("div",{class:"bank-types"},
      h("div",{class:"modes",role:"group","aria-label":"练习类型"},kindButtons),
      added>0 && h("label",{class:"vocabulary-filter"},recentOnly,"只看本次新增 "+added+" 题")),
    h("div",{class:"filter-grid main-filters"}, h("label",{class:"search-field"},icon("search",19),search),
      typeField,roleField,positionField),
    h("div",{class:"filter-row"},h("div",{class:"modes",role:"group","aria-label":"学习状态"},modeButtons),
      h("div",{class:"filter-actions"},moreFilters,reset)));
  function updateStats(){
    stats.textContent=bank.primary.length+" 道主问题均含精讲，配套 "+(items.length-bank.primary.length)+" 道追问。已学 "+totalLearned(items)+" 题，收藏 "+totalSaved(items)+" 题。";
  }
  function populate() {
    const queries = normalize(search.value).split(/\s+/).filter(Boolean);
    const saved=storedIds("favorite"),learned=storedIds("learned"),notes=state.get("notes",{})||{};
    const selected=filters.filter(f=>f.value).map(f=>[f.name,f.value]);
    const recent=recentOnly.checked;
    const eligible=searchIndex.filter(({question:q,terms})=>{
      if (recent && !isNew(q)) return false;
      if (!queries.every(word=>terms.includes(word))) return false;
      if (!selected.every(([field,value])=>q[field]===value)) return false;
      if (active==="favorite") return saved.has(q.id);
      if (active==="learned") return learned.has(q.id);
      if (active==="review") return learned.has("review:"+q.id);
      if (active==="unlearned") return !learned.has(q.id);
      if (active==="notes") return !!notes[q.id];
      return true;
    }).map(entry=>entry.question);
    const counts={all:eligible.length,full:0,quick:0,follow:0};
    for(const q of eligible)counts[q.kind]++;
    matches=kind==="all"?eligible:eligible.filter(q=>q.kind===kind);
    if(pinned && matches.includes(pinned)) matches=[pinned,...matches.filter(q=>q!==pinned)];
    for (const control of modeButtons) {
      control.setAttribute("aria-pressed", String(control.dataset.key===active));
    }
    for(const b of kindButtons){
      b.setAttribute("aria-pressed",String(b.dataset.kind===kind));
      b.querySelector("span").textContent=counts[b.dataset.kind];
    }
    const num=extra.filter(f=>f.value).length;
    indicator.textContent=num?"("+num+")":"";
    reset.hidden=kind==="all"&&!recentOnly.checked&&!filters.some(f=>f.value)&&!search.value&&active==="all";
    updateStats();
    practice.disabled=!matches.length;
    const pages=Math.ceil(matches.length/pageSize);
    page=Math.min(page,Math.max(0,pages-1));
    const first=page*pageSize;
    const visible=matches.slice(first,first+pageSize);
    const firstGuide=visible.find(q=>!q.parent);
    readGuide.hidden=!firstGuide;
    if(firstGuide) {
      readGuide.href="#"+questionRoute(firstGuide);
      readGuide.title="阅读本页第一道主问题的精讲";
    }
    count.textContent=matches.length===items.length?"共 "+items.length+" 题":"匹配 "+matches.length+" / "+items.length+" 题";
    results.replaceChildren();
    moreResults.replaceChildren();
    if (!matches.length) {
      results.append(h("div",{class:"empty"},h("p",{},active==="favorite"&&!totalSaved(items)?"还没有收藏。展开感兴趣的题目，点击「收藏」。":active==="notes"&&!items.some(q=>notes[q.id])?"在练习中保存回答后，可以在这里找到。":"没有找到符合条件的题目，请尝试更短的关键词或减少筛选条件。"),button("查看全部题目","secondary",resetFilters)));
      return;
    }
    const cards=visible.map(q=>questionCard(q,bank,speech,key=>{
      if (key===active || ["learned","review"].includes(key)&&["unlearned","learned","review"].includes(active)) {
        populate(); listHeading.focus();
      } else {
        updateStats();
      }
    }));
    results.append(...cards);
    if (pinned && !page) cards[0].open=true;
    if(pages>1){
      function jump(target){
        if(!Number.isInteger(target)||target<0||target>=pages||target===page)return;
        speech?.stop(false); page=target; populate();
        listHeading.focus({preventScroll:true});
        listHeading.scrollIntoView({block:"start"});
      }
      const prev=button("上一页","secondary",()=>jump(page-1));
      const next=button("下一页","secondary",()=>jump(page+1));
      prev.disabled=page===0;next.disabled=page===pages-1;
      const input=h("input",{type:"number",min:1,max:pages,value:page+1,"aria-label":"题库页码"});
      const change=()=>{jump(input.valueAsNumber-1);input.value=page+1;};
      input.addEventListener("change",change);
      input.addEventListener("keydown",e=>{if(e.key==="Enter")change();});
      moreResults.append(prev,input,h("span",{},"/ "+pages+" 页"),next);
    }
  }
  function updatePositions() {
    setPositions(position,items.filter(q=>(!role.value||q.roleFamily===role.value)&&
      (!company.value||q.companyType===company.value)&&(!recentOnly.checked||isNew(q))));
  }
  function refresh() {pinned=null;page=0;speech?.stop(false);populate();}
  function resetFilters() {
    form.reset(); active="all";kind="all";updatePositions();moreFilters.open=false;refresh();search.focus();
  }
  form.addEventListener("submit",event=>event.preventDefault());
  search.addEventListener("input",refresh);
  form.addEventListener("change",event=>{
    if(event.target===search)return;
    if(event.target===recentOnly&&recentOnly.checked&&!items.some(q=>isNew(q)&&q.kind===kind))kind="all";
    if([role,company,recentOnly].includes(event.target)) updatePositions();
    refresh();
  });

  // Keep a reading session in memory only. Opening a shared guide URL or
  // refreshing it still gives a complete, independent series for that job.
  signal.addEventListener("abort",()=>{
    if(location.hash.startsWith("#guide/"+market+"/")||location.hash.startsWith("#practice/"+market+"/")||location.hash.startsWith("#workbook")) {
      openRoute.reading={entry,market,page,active,kind,search:search.value,
        recent:recentOnly.checked,more:moreFilters.open,pinned,
        filters:Object.fromEntries(filters.map(f=>[f.name,f.value])),
        primary:matches.filter(q=>!q.parent&&!q.lesson)};
    }
  },{once:true});
  if(restore){
    page=restore.page;active=restore.active;kind=restore.kind;pinned=restore.pinned;
    search.value=restore.search;recentOnly.checked=restore.recent;
    moreFilters.open=restore.more;
    for(const f of filters)if(f!==position)f.value=restore.filters[f.name];
  }
  updatePositions();
  if(restore)position.value=restore.filters.position;
  root.replaceChildren(heading,...(bilingual ? [workbook.entry()] : []),form,h("div",{class:"result-head"},
    h("div",{class:"title-count"},listHeading,count),
    h("div",{class:"button-row"},speech?.panel || "",readGuide,practice)),results,moreResults);
  populate();
  if (pinned||restore) requestAnimationFrame(()=>{
    if(!signal.aborted && results.firstElementChild) {
      results.firstElementChild.querySelector("summary")?.focus({preventScroll:true});
      results.firstElementChild.scrollIntoView({block:"start"});
    }
  });
}

function showEnglish(signal) {
  const speech=makeSpeech(signal,false,true);
  const groups=[
    ['interview','面试问答',phrases.filter(p=>p.type==='interview')],
    ...[...new Set(phrases.filter(p=>!p.type).map(p=>p.kind))].map(kind=>[kind,kind,phrases.filter(p=>p.kind===kind)])
  ];
  const topic=h('select',{'aria-label':'面试主题'},h('option',{value:''},'全部主题'),
    [...new Set(groups[0][2].map(p=>p.kind))].map(k=>h('option',{value:k},k)));
  const search=h('input',{type:'search',placeholder:'搜索中英文题目或回答','aria-label':'搜索面试英语',autocomplete:'off'});
  const unlearned=h('input',{type:'checkbox'});
  const grid=h('div',{class:'phrase-grid'});
  const done=h('strong',{}),meter=h('progress',{max:phrases.length,value:0,'aria-label':'面试英语掌握进度'});
  const info=h('div',{class:'ie-score'},h('div',{},h('span',{},'已掌握'),done),meter);
  const count=h('span',{role:'status','aria-live':'polite'}),pages=h('div',{class:'ie-pages'});
  const pageSize=8;
  let group=0,limit=pageSize;
  const firstLine=pageHead('面试英语','先听问题，自己试答，再听示范回答，练习语气和停顿。');
  const tabs=groups.map(([,name,rows],i)=>button([h('span',{},name),h('b',{},rows.length)],'mode',()=>{
    group=i;topic.value='';search.value='';refresh();
  }));
  const bar=h('div',{class:'ie-bar'},
    h('div',{class:'modes',role:'group','aria-label':'内容类型'},tabs),
    h('div',{class:'ie-controls'},search,topic,h('label',{class:'vocabulary-filter'},unlearned,'只看未掌握')));
  function progress() {
    const saved=storedIds('vocabulary');
    meter.value=phrases.reduce((n,p)=>n+Number(saved.has(p.id)),0);
    done.textContent=meter.value+' / '+phrases.length;
    return saved;
  }
  function card(p,saved){
    const interview=p.type==='interview';
    const q=data.banks.foreign.questions.find(q=>q.id===p.questionId);
    const status=statusLine();
    const show=h('details',{class:'ie-example'},h('summary',{},interview?'示范回答':'例句'),
      h('div',{class:'phrase-example'},h('p',{lang:'en'},p.example),h('p',{...pairedChinese,class:'muted study-secondary'},p.translation)));
    function play(text,label,answer=false){
      const b=button([icon('play',18),h('span',{class:'ie-play-label'},label),h('span',{class:'ie-stop-label'},'停止')],answer?'ie-audio ie-secondary':'ie-audio',()=>{
        if(answer)show.open=true;
        speech.play(text,status,b);
      });
      b.dataset.labelled='1';
      b.dataset.playLabel=label;
      b.setAttribute('aria-label',label);
      return b;
    }
    const learn=button('', 'ie-mark',()=>{
      const active=toggleId('vocabulary',p.id);
      mark(active);
      progress();updateFooter();
      status.textContent='学习记录已更新。'+storageStatus();
      if(unlearned.checked){render();unlearned.focus();}
    });
    function mark(on){
      learn.replaceChildren(icon('check',15),on?'已掌握':'标为掌握');
      learn.setAttribute('aria-pressed',String(on));
    }
    mark(saved.has(p.id));
    const item=h('article',{class:'phrase-card','data-phrase':p.id},
      h('div',{class:'ie-meta'},h('span',{},p.kind),learn),
      h('h2',{lang:'en'},p.expression),h('p',pairedChinese,p.meaning),
      h('div',{class:'ie-listen'},play(p.expression,interview?'听问题':'听发音'),play(p.example,interview?'听回答':'朗读例句',true)),
      status,show,
      q&&link([h('span',{},'相关练习'),studyTitle(q),icon('chevron',14)],'foreign/'+q.id,'mini-link ie-more'));
    return item;
  }
  function refresh(){limit=pageSize;render();}
  function render(){
    speech.stop(false);
    const saved=progress(),regular=group===0;
    tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===group)));
    topic.hidden=!regular;
    const words=search.value.normalize('NFKC').trim().toLowerCase().split(/\s+/);
    const all=groups[group][2].filter(p=>{
      if(regular&&topic.value&&p.kind!==topic.value||unlearned.checked&&saved.has(p.id))return false;
      const text=[p.kind,englishLabel(p.kind),p.expression,p.example,p.meaning,p.translation].join(' ').normalize('NFKC').toLowerCase();
      return words.every(w=>text.includes(w));
    });
    count.textContent='匹配 '+all.length+' 条练习';
    grid.replaceChildren(...all.slice(0,limit).map(p=>card(p,saved)));
    pages.replaceChildren();
    function more(){
      const start=limit;
      limit+=pageSize;
      const added=all.slice(start,limit).map(p=>card(p,storedIds('vocabulary')));
      grid.append(...added);
      if(added.length){
        added[0].tabIndex=-1;
        added[0].focus({preventScroll:true});
        added[0].scrollIntoView({block:'start'});
      }
      if(limit>=all.length)pages.replaceChildren();
    }
    if(limit<all.length)pages.append(button('更多练习','secondary',more));
    if(!all.length)grid.append(h('div',{class:'empty'},h('p',{},'没有符合条件的练习。'),button('清除筛选','secondary',()=>{
      unlearned.checked=false;topic.value='';search.value='';refresh();search.focus();
    })));
  }
  topic.addEventListener('change',refresh);
  search.addEventListener('input',refresh);
  unlearned.addEventListener('change',refresh);
  const sound=speech.panel.querySelector('summary');
  sound.prepend(icon('voice',19));
  root.replaceChildren(h('section',{class:'ie-studio'},
    h('div',{class:'ie-top'},firstLine,info),bar,h('div',{class:'ie-results'},count,speech.panel),grid,pages));
  refresh();
}

function showProgress(mode, message = "") {
  const cards=Object.keys(paths).map(market=>{
    const items=data.banks[market].questions;
    const learned=totalLearned(items),saved=totalSaved(items);
    const drafts=state.get("notes",{})||{},savedIds=storedIds("favorite");
    const notes=items.filter(q=>drafts[q.id]);
    const rating=storedIds("learned");
    const favorites=items.filter(q=>savedIds.has(q.id));
    return h("article",{class:"progress-card "+market},
      h("h2",{},routes[market]),h("div",{},"已学 "+learned+" / "+items.length+" 题"),
      progressBar(learned,items.length,routes[market]+"学习进度"),
      h("div",{class:"button-row"},
        link("已收藏 "+saved,market+"/favorite"),link("已学 "+learned,market+"/learned"),link("草稿 "+notes.length,market+"/notes"),
        link("继续练习",market+"/unlearned","primary")),
      link("待复习 "+items.filter(q=>rating.has("review:"+q.id)).length+" 题",market+"/review","mini-link wb-progress"),
      market==="foreign" && workbook.progressLink(),
      mode==="favorite" && (favorites.length?h("div",{class:"favorites"},favorites.map(q=>link([studyTitle(q),icon("chevron",16)],questionRoute(q),"mini-link"))):h("p",{class:"muted"},"这个方向还没有收藏。")));
  });
  const status=statusLine();
  status.textContent=message;
  const clear=h("details",{class:"clear-progress"},h("summary",{},"管理本地记录"),
    h("p",{class:"muted"},"可分别清除题目收藏、学习记录和英语词汇进度，或删除本地练习草稿。简历、申请记录和招聘收藏请在相应页面单独管理。"),
    h("div",{class:"button-row"},[["清除学习记录",["favorite","learned","vocabulary","lastQuestion"]],["删除全部练习草稿",["notes"]]].map(([title,keys])=>
      button(title,"secondary",()=>{
        if (!confirmUI("确定"+title+"？操作无法撤销。")) return;
        const ok=keys.map(key=>state.remove(key)).every(Boolean);
        updateFooter();showProgress(mode,ok?"已"+title+"。":"浏览器限制了本地存储，部分记录可能仍在浏览器中。");
        root.querySelector("h1").tabIndex=-1;root.querySelector("h1").focus();
      }))));
  const favorite=mode==="favorite";
  root.replaceChildren(pageHead(favorite?"我的收藏":"我的进度","两套题库分别统计，记录只保存在当前浏览器，不会自动同步。"),
    status,h("div",{class:"progress-grid"},cards),
    h("div",{class:"progress-tools button-row"},link(favorite?"返回我的进度":"展开我的收藏",favorite?"progress":"progress/favorite"),
      link("我的申请", "recruitment/applications"),
      link("面试英语 · 已掌握 "+phrases.filter(p=>storedIds("vocabulary").has(p.id)).length+" / "+phrases.length,"english")),clear);
}

function selectSection(route) {
  const section=["guide","practice","workbook","english","foreign","chinese"].includes(route) ? "interviews" : route;
  document.documentElement.dataset.view=route;
  for(const tab of document.querySelectorAll("[data-route]")){
    if(tab.dataset.route===section)tab.setAttribute("aria-current","page");
    else tab.removeAttribute("aria-current");
  }
  document.title = routes[route] + "｜JobWin 职得";
}

function navigate(focus = true) {
  const [sectionName, mode, group, city] = location.hash.slice(1).split("/");
  const route = Object.hasOwn(routes, sectionName) ? sectionName : "home";
  if (sectionName === "main" && data && root.querySelector("h1")) return;
  if (sectionName && !Object.hasOwn(routes, sectionName)) history.replaceState(null, "", "#home");
  if (openRoute.leave && !openRoute.leave()) {
    history.replaceState(null, "", openRoute.hash);
    return;
  }
  openRoute.leave = null;
  openRoute.hash = location.hash;
  openRoute.controller?.abort();
  if(!["guide","practice","workbook","chinese","foreign"].includes(route))openRoute.reading=null;
  openRoute.controller = new AbortController();
  selectSection(route);
  if (route === "home" || route === "interviews") showHome(route);
  if (route === "chinese" || route === "foreign") showBank(route, mode, openRoute.controller.signal);
  if (route === "progress") showProgress(mode);
  if (route === "practice") showPractice(mode, group, openRoute.controller.signal);
  if (route === "workbook") workbook.show(mode, group, openRoute.controller.signal);
  if (route === "guide") {
    const bank=Object.hasOwn(paths,mode)&&data.banks[mode];
    const q=bank&&bank.primary.find(item=>item.id===group);
    const selection=openRoute.reading?.primary.includes(q)?openRoute.reading:null;
    if(q)workbook.detail(q,null,openRoute.controller.signal,q.lesson?null:selection||bank);
    else root.replaceChildren(pageHead("没有找到这道题","请回到题库选择题目。"),link("返回题库",bank?mode:"home"));
  }
  if (route === "english") showEnglish(openRoute.controller.signal);
  if (route === "recruitment") renderRecruitment(root, data.channels, state, mode, openRoute.controller.signal, data.world, data.positions, group, city, {h,duo,button,icon});
  if (route === "resume") openRoute.leave = renderResume(root, state, data.questions.filter(q=>!q.parent), Object.hasOwn(paths,mode)?mode:undefined, openRoute.controller.signal);
  openRoute.hash = location.hash;
  if (focus) {
    const title = [...root.querySelectorAll("h1")].find(node=>!node.closest("[hidden]") && node.getClientRects().length);
    if (title) {
      title.setAttribute("tabindex", "-1");
      title.focus({ preventScroll: true });
    }
    window.scrollTo(0, 0);
  }
  updateFooter();
}

async function init() {
  try {
    await loadContent(getData);
    const [chinese, foreign, recruiting, english, world, positions, translations, tencent, companies, regional, lessons, tutorials] = await Promise.all([
      getData("chinese"), getData("foreign"), getData("recruiting"), getData("english"), getData("world"), getData("positions"), getData("titles"), getData("tencent"), getData("companies"), getData("regional"),
      getData("workbook"),getData("guides"),
    ]);
    setTitles(translations);
    setTitles(companies.titles);
    setTitles(regional.titles);
    positions.companies=[...companies.boards,...regional.boards];
    for(const b of positions.companies)positions.groups[b.token]=b.rows;
    if(tencent.length)positions.groups.tencent=tencent;
    phrases = english;
    const withMarket = (bank, market) => {
      const primary=publicQuestions(bank).map(q=>({kind:"full",...q,market}));
      const sources=new Map(bank.sources.map(s=>[s.id,s]));
      attachTutorials(primary,market,tutorials,sources,bank.contentNoticeZh);
      const prompts=primary.flatMap(parent=>(parent.followUpsZh||[]).map((questionZh,index)=>({
        id:followId(parent,index),kind:"follow",market,parent,questionZh,index,
        sampleAnswerEn:parent.tutorial?.follows[index][2]??parent.lesson?.follow[2],
        sampleAnswerZh:parent.tutorial?.follows[index][3]??parent.lesson?.follow[3],
        questionEn:parent.followUpsEn?.[index],title:questionZh,
        roleFamily:parent.roleFamily,position:parent.position,companyType:parent.companyType,
        industry:parent.industry,round:parent.round,module:parent.module,
        addedOn:parent.addedOn,batch:parent.batch,tier:"追问题",format:"延伸追问"
      })));
      return {notice:bank.contentNoticeZh,latestBatch:bank.latestBatch,latestSet:bank.latestSet,primary,
        questions:[...primary,...prompts],sources};
    };
    foreign.questions.push(...workbookQuestions(lessons));
    const banks = { chinese: withMarket(chinese, "chinese"), foreign: withMarket(foreign, "foreign") };
    workbook = createWorkbook(banks.foreign.primary.filter(q=>q.lesson), {
      h, root, button, icon, link, storedIds, toggleId, state, makeSpeech, progressBar, updateFooter, storageStatus, statusLine
    });
    data = { banks, questions: [...banks.chinese.questions, ...banks.foreign.questions], channels: recruiting.channels, world, positions };
    navigate(false);
    window.addEventListener("hashchange", () => navigate());
    document.querySelector(".skip-link").addEventListener("click", (event) => {
      event.preventDefault();
      root.focus();
    });
  } catch (error) {
    console.error(error);
    root.replaceChildren(pageHead("题库暂未载入", "请重新打开 JobWin 职得本地体验版。"));
  }
}

init();

import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resumeMock} from '../modules/resumeMock.js';
import {resumeData} from '../modules/resumeData.js';

const {JSDOM}=createRequire(import.meta.url)('jsdom');
const {window}=new JSDOM('<main></main>',{url:'https://example.org/'});
const {document}=window;
const node=(tag,cls,...children)=>{
  const el=document.createElement(tag);
  el.className=cls||'';
  el.append(...children.flat().filter(v=>v!=null));
  return el;
};
function btn(label,glyph,click){
  const el=node('button','',label);
  el.addEventListener('click',click);
  return el;
}
const modal=(_,cls)=>{
  const body=node('div','body'),el=node('dialog',cls,body);
  document.body.append(el);
  el.open=true;
  const close=()=>{
    el.open=false;
    el.dispatchEvent(new window.Event('close'));
    el.remove();
  };
  return {el,body,close};
};
const raw={language:'en',text:'导入秘密',contact:{name:'Private Person',phone:'13800000000',target:'Analyst'},
  history:[{title:'旧稿秘密'}],groups:{experience:[{org:'River Labs',position:'Analyst',details:'Built a SQL dashboard that reduced wait times by 18%.'}],
    skills:[{details:'SQL, Excel'}]}};
const job={company:'Seaside',title:'Business Analyst',description:'Manage SQL and Python reporting for our clients.'};
const q=s=>document.querySelector(s);
const click=label=>{
  const button=[...document.querySelectorAll('button')].find(el=>el.textContent===label);
  assert(button,label);
  button.click();
};
function edit(el,text){
  el.value=text;
  el.dispatchEvent(new window.Event('input'));
}
const text=()=>{
  const result=document.body.textContent;
  assert(!/Private Person|导入秘密|旧稿秘密|13800000000/.test(result));
  return result;
};

let time=0,id=0;
const intervals=new Map();
const advance=seconds=>{time+=seconds*1000;for(const fn of intervals.values())fn();};
const originals={setInterval,clearInterval,fetch},now=Date.now;
try{
  globalThis.fetch=()=>{throw Error('Unexpected network request');};
  Date.now=()=>time;
  globalThis.setInterval=fn=>{intervals.set(++id,fn);return id;};
  globalThis.clearInterval=id=>intervals.delete(id);
  const doc=resumeData.normalize(raw),original=structuredClone(doc);
  resumeMock({node,btn,modal,doc,job});
  assert.match(text(),/Seaside/);
  assert.equal(q('input').value,job.title);
  click('开始模拟');
  assert.match(text(),/Introduce yourself.*Business Analyst/);
  assert.match(text(),/自我介绍/);
  assert.match(text(),/剩余 90 秒/);
  advance(45);
  assert.match(text(),/剩余 45 秒/);
  advance(45);
  assert.match(text(),/时间到/);
  assert.equal(intervals.size,0);
  edit(q('textarea'),'During my internship I built a tool. <img src=x>');
  click('查看追问');
  assert.match(text(),/help you in this role/);
  edit(q('.rm-more textarea'),'This role needs SQL.');
  click('复盘本题');
  assert.match(text(),/This role needs SQL/);
  assert(!q('img'));
  assert.equal(document.querySelectorAll('.rm-hit').length,3);
  click('再答一次');
  assert.match(q('textarea').value,/internship/);
  assert.equal(intervals.size,1);
  click('复盘本题');
  assert.equal(intervals.size,0);
  for(const expected of [/River Labs/,/18%/,/SQL/,/Python/]){
    click('下一题');
    assert.match(text(),expected);
    assert.equal(intervals.size,1);
    click('复盘本题');
    assert.equal(intervals.size,0);
    assert.match(text(),/未记录文字/);
  }
  click('本轮复盘');
  assert.equal(document.querySelectorAll('details').length,5);
  assert.match(text(),/共 1 题/);
  assert.match(text(),/This role needs SQL/);
  click('清空并再练一轮');
  assert.doesNotMatch(text(),/This role needs SQL/);
  click('开始模拟');
  const input=q('textarea');
  edit(input,'no copy');
  q('dialog').dispatchEvent(new window.Event('close'));
  assert.equal(input.value,'');
  assert.equal(intervals.size,0);
  q('dialog').remove();
  assert.deepEqual(doc,original);
  assert.equal(window.localStorage.length,0);
  assert.equal(window.sessionStorage.length,0);

  resumeMock({node,btn,modal,doc:resumeData.normalize({groups:{skills:[{details:'Python'}]}}),job:null});
  q('[aria-label=每题计时]').value='0';
  click('开始模拟');
  assert.match(text(),/不限时/);
  assert.doesNotMatch(text(),/Introduce yourself/);
  assert.equal(intervals.size,0);
  q('dialog').remove();
  resumeMock({node,btn,modal,doc,job:null});
  click('开始模拟');
  assert.equal(intervals.size,1);
  q('dialog').remove();
  advance(1);
  assert.equal(intervals.size,0);

  resumeMock({node,btn,modal,doc:resumeData.normalize({text:'导入秘密'}),job});
  assert.match(text(),/请先在编辑器中填写/);
  assert(!q('textarea'));
  click('返回编辑');
}finally{
  Date.now=now;
  Object.assign(globalThis,originals);
  window.close();
}
console.log('Local mock interview passed personalized and bilingual prompts, follow-ups, timers, review and answer disposal.');

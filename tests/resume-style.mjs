import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resumeData as data} from '../modules/resumeData.js';
import {resumeLayout} from '../modules/resumeLayout.js';
import {resumeStyle} from '../modules/resumeStyle.js';

const {JSDOM}=createRequire(import.meta.url)('jsdom');
const {window}=new JSDOM();
const measure=(t,size)=>Array.from(t).length*size;
const node=(tag,cls,...children)=>{
  const el=window.document.createElement(tag);
  el.className=cls||'';
  el.append(...children);
  return el;
};
function edit(doc){
  let applied=null,shown,closed=false;
  const body=node('div'),modal=()=>({body,close:()=>{closed=true;}});
  const drawPage=(ops,i,n)=>{shown={ops,i,n};return node('div');};
  const btn=(label,icon,click)=>{
    const el=node('button','',label);
    el.addEventListener('click',click);
    return el;
  };
  resumeStyle({node,btn,modal,doc,measure,drawPage,apply:style=>{applied=style;}});
  const click=label=>[...body.querySelectorAll('button')].find(b=>b.textContent===label).click();
  return {body,click,shown:()=>shown,applied:()=>applied,closed:()=>closed};
}

const source=(template,lines)=>data.normalize({template,contact:{name:'Sam'},
  groups:{experience:[{details:Array.from({length:lines},(_,i)=>'工作项目 '+i).join('\n')}]},
  job:{title:'非导出岗位'},history:[{title:'非导出历史'}]});
const content=pages=>pages.flat().filter(op=>op.type==='text').map(t=>t.text).join('|');
for(const [key] of data.templates){
  for(const [lines,target] of [[46,1],[92,2],[165,2]]){
    const doc=source(key,lines),view=edit(doc);
    const original=resumeLayout(data.model(doc),measure);
    assert(original.length>target);
    view.body.querySelector('[aria-label=预览下一页]').click();
    assert.equal(view.shown().i,2);
    view.click('适配 '+target+' 页');
    const failed=lines===165;
    assert.equal(!!view.body.querySelector('.rs-warning'),failed);
    assert.equal(view.shown().n,failed?original.length:target);
    view.click('应用排版');
    assert(view.closed());
    assert.deepEqual(doc.style,{});
    const saved=data.library({version:2,items:[{...doc,style:view.applied()}]}).items[0];
    assert.deepEqual(saved.style,view.applied());
    assert.deepEqual(saved.history,doc.history);
    assert.deepEqual(saved.job,doc.job);
    const model=data.model(saved);
    assert(!('job' in model)&&!('history' in model));
    const final=resumeLayout(model,measure);
    assert.equal(final.length,view.shown().n);
    assert.equal(content(original),content(final));
    assert(final.flat().every(op=>op.type!=='text'||op.size>=9.5));
    if(failed)assert.deepEqual(view.applied(),doc.style);
  }
}
const corrupt=data.normalize({style:{font:'<tag>',accent:'#22"',size:-5,spacing:99,margin:NaN,secret:'private'}});
assert.deepEqual(corrupt.style,{size:9.5,spacing:1.9});
const sample=edit(data.normalize());
assert([...sample.body.querySelectorAll('.rs-fit button')].every(button=>button.disabled));
sample.click('衬线');
sample.click('取消');
assert.equal(sample.applied(),null);

const doc=source('classic',5),v=edit(doc);
v.click('衬线');
v.body.querySelector('[aria-label=松绿]').click();
for(const [name,value] of Object.entries({margin:48,size:12,spacing:1.6})){
  const input=v.body.querySelector('input[name='+name+']');
  input.value=value;
  input.dispatchEvent(new window.Event('input'));
}
const first=v.shown().ops.find(t=>t.text==='工作项目 0');
assert(first.font.includes('Georgia'));
assert.equal(first.size,12);
assert.equal(first.x,48);
assert.equal(v.shown().ops.find(t=>t.text==='工作经历').color,'#126856');
v.click('恢复默认');
v.click('应用排版');
assert.deepEqual(v.applied(),{});
window.close();
console.log('Style editor passed all templates, one/two-page fit, impossible fits, full content, saved styles, reset and cancellation.');

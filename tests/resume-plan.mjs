import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resumeData} from '../modules/resumeData.js';
import {resumePlan} from '../modules/resumePlan.js';
import {resumeLayout} from '../modules/resumeLayout.js';
const {JSDOM}=createRequire(import.meta.url)('jsdom');
const {window}=new JSDOM('<main></main>');
const {document}=window;
globalThis.fetch=()=>{throw Error('Full résumé review must stay offline');};
function node(tag,cls,...children){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  el.append(...children.flat().filter(c=>c!=null));
  return el;
}
function btn(label,glyph,action,cls=''){
  const el=node('button','rc-btn '+cls,label);
  el.addEventListener('click',action);
  return el;
}
function modal(label,cls){
  const body=node('div','rc-dialogbody');
  const el=node('dialog',cls,body);
  document.body.append(el);
  return {el,body,close:()=>el.remove()};
}
function open(doc,job,result=true){
  const saved=[],focused=[];
  const pages=resumeLayout(resumeData.model(doc),(s,n)=>s.length*n);
  resumePlan({node,btn,modal,doc,pages,job,
    saveCopy:async(copy,role)=>{saved.push({copy,role});return result;},
    focus:(...args)=>focused.push(args)});
  const panel=document.querySelector('.rp-dialog');
  const q=s=>panel.querySelector(s);
  const all=s=>[...panel.querySelectorAll(s)];
  const button=label=>all('button').find(b=>b.textContent===label);
  const enter=(el,value)=>{el.value=value;el.dispatchEvent(new window.Event('input'));};
  return {saved,focused,panel,q,all,button,enter};
}
const doc=resumeData.normalize({text:'RAW IMPORT NEVER USE Python',contact:{name:'林芸',target:'Python 工程师'},
  groups:{
    summary:[{details:'我有出色的执行力和责任感'}],
    experience:[{org:'甲',details:'我负责对客户资料进行整理。\n协助部门管理采购订单'},
      {org:'乙',details:'I prepared a total of 36 monthly reports.'}],
    projects:[{org:'First',details:'Managed supplier accounts'},{},{org:'Second',details:'Built a SQL dashboard for data analysis'}],
    education:[{org:'学院',dates:'2023.7'}],
    achievements:[{details:'报告获奖'}],
    skills:[{details:'Excel'}],
    languages:[{details:'<img src=x onerror=alert(1)>'}],
    certificates:[{details:'CFA'}],
  }});
const job={id:'company-1',title:'Data Analyst',description:'Data analysis, Python, SQL, Excel required',
  company:'甲<script>',location:'上海',url:'https://example.org/'};
const snapshot=JSON.stringify({doc,job});
{
  const {saved,panel,q,all,button,enter}=open(doc,job);
  assert.equal(all('.rp-card').length,10);
  assert.equal(all('.rp-card textarea').length,10);
  assert.match(panel.textContent,/用经历说明优势/);
  assert.match(panel.textContent,/说明个人分工/);
  assert.equal(q('img,script'),null);
  assert.doesNotMatch(panel.textContent,/RAW IMPORT/);
  assert.equal(q('.rp-target').value,'Data Analyst');
  assert.equal(q('.ra-missing').textContent,'Python');
  assert.match(q('.rp-links').textContent,/数据分析 · 项目经历 3/);
  assert.match(q('.rp-links').textContent,/Excel · 专业技能/);
  assert.match(q('.rp-links').textContent,/SQL · 项目经历 3/);
  const english=all('.rp-card textarea')[2];
  assert.equal(english.value,'Prepared 36 monthly reports.');
  assert.equal(all('.rp-card textarea')[1].value,'负责整理客户资料。\n协助部门管理采购订单');
  const issue=all('.rp-card textarea')[0];
  enter(issue,'');
  button('保存为新版本').click();
  assert.equal(saved.length,0);
  assert.match(q('.rp-footer').textContent,/保留原文/);
  enter(issue,'负责人力资源项目，团队共 8 人。');
  button('保存为新版本').click();
  assert.equal(saved.length,0);
  assert.match(q('.rp-footer').textContent,/核对/);
  const approval=q('.rp-footer input');
  approval.click();
  enter(issue,'负责一个人力资源项目。');
  assert(!approval.checked);
  enter(q('.rp-jd'),'SQL Excel Photoshop');
  assert.equal(q('.ra-missing').textContent,'Photoshop');
  assert.equal(issue.value,'负责一个人力资源项目。');
  assert(!q('.rp-panel .ra-agree').hidden);
  q('.rp-panel input[type=checkbox]').click();
  approval.click();
  button('保存为新版本').click();
  button('保存为新版本').click();
  await Promise.resolve();
  assert.equal(saved.length,1);
  assert(!panel.isConnected);
  const [{copy,role}]=saved;
  assert.deepEqual(role,job);
  assert.equal(copy.contact.target,'Data Analyst');
  assert.equal(copy.groups.summary[0].details,issue.value);
  assert.equal(copy.groups.experience[1].details,english.value);
  assert.deepEqual(copy.groups.projects,[doc.groups.projects[2],doc.groups.projects[1],doc.groups.projects[0]]);
  assert.deepEqual(copy.groups.certificates,doc.groups.certificates);
  assert.deepEqual(copy.groups.languages,doc.groups.languages);
  assert.deepEqual(copy.order,doc.order);
  assert.equal(copy.text,doc.text);
  assert.doesNotMatch(JSON.stringify(saved),/Photoshop/);
  assert.equal(snapshot,JSON.stringify({doc,job}));
}
{
  const {panel,button,q,saved}=open(doc,{...job,description:''},false);
  assert.match(panel.textContent,/同类岗位参考词/);
  assert.match(panel.textContent,/仅供参考/);
  button('保存为新版本').click();
  await Promise.resolve();
  assert.equal(saved.length,1);
  assert.deepEqual(saved[0].copy.groups.projects,doc.groups.projects);
  assert(!saved[0].copy.groups.summary[0].details.includes('SQL'));
  assert.match(q('.rp-footer').textContent,/未能保存/);
  assert(!button('保存为新版本').disabled);
  panel.remove();
}
{
  const {q,button,saved,enter}=open(doc,null);
  enter(q('.rp-target'),'项目经理');
  enter(q('.rp-jd'),'SQL, HR, Python');
  q('.rp-card:nth-of-type(2) button').click();
  button('保存为新版本').click();
  await Promise.resolve();
  assert.equal(saved[0].role,null);
  assert.equal(saved[0].copy.contact.target,'项目经理');
  assert.deepEqual(saved[0].copy.groups.experience[0],doc.groups.experience[0]);
  assert.equal(snapshot,JSON.stringify({doc,job}));
}
{
  const skillDoc=resumeData.normalize({groups:{skills:[
    {details:'Python、SQL、Excel、Power BI'},
    {details:'不熟悉 Python、SQL、Excel'},
    {details:'初学 Python，熟练使用 SQL、Excel'},
  ]}});
  const {all,enter,q,button,saved}=open(skillDoc,job);
  const [first,second,third]=all('.rp-card textarea');
  enter(q('.rp-jd'),'SQL · Excel');
  assert.equal(first.value,'SQL、Excel、Python、Power BI');
  assert.equal(second.value,skillDoc.groups.skills[1].details);
  assert.equal(third.value,skillDoc.groups.skills[2].details);
  enter(first,'项目中使用 Excel 和 SQL。');
  enter(q('.rp-jd'),'Power BI');
  assert.equal(first.value,'项目中使用 Excel 和 SQL。');
  button('采用建议').click();
  assert.equal(first.value,'Power BI、Python、SQL、Excel');
  button('保存为新版本').click();
  await Promise.resolve();
  assert.equal(saved[0].copy.groups.skills[0].details,first.value);
  assert.equal(skillDoc.groups.skills[0].details,'Python、SQL、Excel、Power BI');
}
{
  const {panel,button,focused}=open(resumeData.normalize({text:'RAW IMPORT NEVER USE Python'}),job);
  assert(!button('保存为新版本'));
  assert.doesNotMatch(panel.textContent,/RAW IMPORT/);
  button('导入简历').click();
  assert.equal(focused[0][0],'import');
  assert(!panel.isConnected);
}
window.close();
console.log('Local résumé plan passed all-section review, evidence links, safety, ordering, unchanged source and retry checks.');

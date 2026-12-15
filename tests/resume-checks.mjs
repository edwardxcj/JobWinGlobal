import assert from 'node:assert/strict';
import {resumeData as data} from '../modules/resumeData.js';
import {resumeLayout} from '../modules/resumeLayout.js';
import {resumeChecks} from '../modules/resumeChecks.js';

const measure=(s,size)=>[...s].reduce((sum,c)=>sum+(c.charCodeAt(0)<128 ? .56 : 1)*size,0);
const render=doc=>resumeLayout(data.model(doc),measure);
const run=(doc,jd='')=>resumeChecks(doc,render(doc),jd);
const status=(report,label)=>report.checks.find(c=>c.label===label)?.pass;
function shape(result){
  for(const report of [result.ats,result.diagnosis]){
    const {score,checks}=report;
    assert.equal(score,Math.round(100*checks.filter(c=>c.pass).length/checks.length));
    assert(checks.every(c=>typeof c.pass==='boolean'&&c.label&&c.detail&&
      (c.section==='contact'||Object.hasOwn(data.sections,c.section))));
  }
}
globalThis.fetch=()=>{throw Error('These checks must remain offline');};
const empty=data.normalize({text:'This hidden source has Python and SQL'});
const blank=resumeChecks(empty,resumeLayout(data.example('campus','en'),measure),'SQL Python');
shape(blank);
assert.equal(blank.ats.score,0);
assert.equal(blank.diagnosis.score,0);
assert.equal(blank.plainText,'');
assert.deepEqual(blank.matched,[]);

for(const [template] of data.templates){
  const doc=data.normalize({template,text:'绝不应被读取的关键词 Photoshop',groups:{
    experience:[
      {org:'公司一',position:'产品经理',dates:'2023.03 – 2024.10',details:'分析用户反馈，交付供销售团队复用的流程清单。'},
      {org:'公司二',position:'产品助理',dates:'2022 – 2023',details:'梳理下单流程，减少用户重复填写的字段。'},
    ],
    skills:[{details:'JavaScript · SQL · 项目管理 · C++'}],
  },contact:{name:'王川',email:'sample+cv@example.com',target:'Python 开发工程师'}});
  const original=JSON.stringify(doc);
  const checked=run(doc,'SQL，Java 和 JavaScript，C++，C#，Project Management，Photoshop、Python。');
  shape(checked);
  assert.equal(checked.diagnosis.score,100,'可核实的非量化成果也有价值');
  assert.equal(checked.ats.score,100);
  assert(checked.plainText.indexOf('工作经历')<checked.plainText.indexOf('公司二'));
  assert(!checked.plainText.includes('Photoshop'));
  assert.deepEqual(new Set(checked.matched),new Set(['SQL','JavaScript','C++','项目管理']));
  assert.deepEqual(new Set(checked.missing),new Set(['Java','C#','Photoshop','Python']));
  assert.equal(JSON.stringify(doc),original);
  assert.equal(checked.ats.score,run(doc).ats.score,'JD comparison does not change extractability');
  const broken=render(doc);
  broken[0]=broken[0].filter(o=>o.text!=='工作经历');
  const issue=resumeChecks(doc,broken);
  assert.equal(status(issue.ats,'标准栏目'),false);
  assert.equal(status(issue.ats,'文字与顺序'),false);
  const reordered=render(doc);
  reordered[0].reverse();
  assert.equal(status(resumeChecks(doc,reordered).ats,'文字与顺序'),false);
}
const student=data.normalize({template:'campus',language:'en',contact:{
  name:'A. B.',target:'Analyst',phone:'+61 (0) 400 000 000'},
  groups:{projects:[{org:'Weekly research',details:'Analysed 30 records and tested the team dashboard.'}],
    skills:[{details:'PowerBI, PostgreSQL, Tableau, procurement, Node.js'}]}});
const jd='采购，需要 SQL、tableau、Postgres、POWER BI 经验，年龄，性别，未婚。';
const first=run(student,jd);
shape(first);
assert.equal(first.diagnosis.score,100);
assert.equal(first.ats.score,100);
assert.equal(status(first.ats,'时间信息'),undefined);
assert.deepEqual(new Set(first.matched),new Set(['采购','Tableau','PostgreSQL','Power BI']));
assert.deepEqual(first.missing,['SQL']);
assert.equal(run(student,'招聘岗位 web developer').missing.length,0);
assert.deepEqual(run(student,'JavaScript').missing,['JavaScript'],'Node.js should not match a bare JS keyword');
assert.equal(run(student,'not a job posting').ats.score,first.ats.score);
assert.deepEqual(run(student,'年龄不限，不限性别').matched,[]);
assert.deepEqual(run(student,'年龄不限，不限性别').missing,[]);

const row=student.groups.projects[0];
row.dates='2025年11月—2025年3月';
assert.equal(status(run(student).ats,'时间信息'),false);
row.dates='2026.13 – present';
assert.equal(status(run(student).ats,'时间信息'),false);
row.dates='Mar 2021 – present';
assert.equal(status(run(student).ats,'时间信息'),true);
row.details='参与工作';
assert.equal(status(run(student).diagnosis,'结果与交付'),false);
row.details='2022 年完成售后工作';
assert.equal(status(run(student).diagnosis,'结果与交付'),false,'年份不能作为量化成果');
row.details='[可核实结果] \uFFFD';
assert.equal(status(run(student).diagnosis,'占位文字'),false);
assert.equal(status(run(student).ats,'异常字符'),false);
student.contact.email='bad@';
assert.equal(status(run(student).ats,'联系方式'),false);
row.details=('Delivered the year-end presentation to the sales team.\n').repeat(120)+'final line';
const long=run(student);
assert(render(student).length>1);
assert(long.plainText.includes('final line'));
assert.equal(status(long.diagnosis,'重复表述'),false);
assert.equal(status(long.ats,'文字与顺序'),true);
row.details='THE TEAM OWNED PRODUCT DEVELOPMENT AND DELIVERED DOCUMENTATION FOR INTERNAL SUPPORT TEAMS THROUGHOUT THE ENTIRE CALENDAR YEAR.';
assert.equal(status(run(student).diagnosis,'英文大小写'),false);
row.details='设计流程'.repeat(45);
assert.equal(status(run(student).diagnosis,'句段长度'),false);
console.log('Local résumé and ATS checks passed. Bilingual, six templates, no hidden/sample scoring, reading order, dates, JD aliases and evidence.');

import assert from 'node:assert/strict';
import {resumeData as data} from '../modules/resumeData.js';
import {resumeTranslate as t} from '../modules/resumeTranslate.js';

globalThis.fetch=()=>{throw Error('Translation orchestration must stay offline');};
const value=(report,path)=>report.changes.find(c=>c.path.join('.')===path)?.after;
const contents=(report,section,i=0)=>value(report,'groups.'+section+'.'+i+'.details');
const blank=data.normalize({text:'不得翻译原始文档',contact:{name:'甲某',email:'sample@example.com'}});
assert.deepEqual(await t.run(blank,'en',null),{changes:[],skipped:0,skippedLabels:[]});
const doc=data.normalize({title:'保留我的文件名',text:'这是一份导入原稿',contact:{
  name:'林昭',email:'sample@example.com',phone:'+86 12345678901',web:'https://example.test',target:'高级软件工程师',city:'上海市',
},groups:{
  summary:[{details:'熟悉客户访谈。'}],
  experience:[
    {org:'示例公司',position:'产品数据分析师',dates:'2024 – 至今',details:'  • 缩短工时 30%。\r\n  2. 梳理流程。  '},
    {org:'机构甲',position:'数据分析实习生',dates:'2023.05 – 2023.08',details:'整理反馈。'},
  ],
  education:[{org:'示例大学',position:'统计学 · 本科',details:'完成课程设计。'}],
  projects:[{org:'数据可视化',position:'项目负责人',details:'使用 Python 分析销售数据。'}],
  skills:[{details:'SQL、Python、Tableau、用户分群、A/B 测试、未知术语'}],
  achievements:[{details:'一等奖学金'}],certificates:[{details:'英语六级'}],languages:[{details:'普通话（母语）\n英语 · 流利'}],
}});
const original=structuredClone(doc);
const progress=[];
const partial=await t.run(doc,'en',null,undefined,(n,m)=>progress.push([n,m]));
assert.equal(value(partial,'contact.target'),'Senior Software Engineer');
assert.equal(value(partial,'contact.city'),'Shanghai');
assert.equal(value(partial,'groups.experience.1.position'),'Data Analysis Intern');
assert.equal(value(partial,'groups.education.0.position'),"Statistics · Bachelor's Degree");
assert.equal(value(partial,'groups.projects.0.org'),'Data Visualization');
assert.equal(value(partial,'groups.projects.0.position'),'Project Lead');
assert.equal(contents(partial,'achievements'),'First-Class Scholarship');
assert.equal(contents(partial,'certificates'),'CET-6');
assert.equal(contents(partial,'languages'),'Mandarin（Native）\nEnglish · Fluent');
assert.equal(contents(partial,'summary'),undefined);
assert.equal(contents(partial,'skills'),'SQL、Python、Tableau、User Segmentation、A/B Testing、未知术语');
assert(partial.changes.find(c=>c.path[1]==='skills').warning);
assert.equal(partial.skipped,6);
assert.deepEqual(partial.skippedLabels,['个人简介','工作经历 1 · 描述','工作经历 2 · 描述','项目经历 · 描述','教育经历 · 描述','专业技能']);
assert.deepEqual(progress,progress.map((_,i)=>[i,progress.length-1]));
for(const change of partial.changes){
  assert(change.label);
  assert.equal(change.path.reduce((item,k)=>item[k],doc),change.before);
  assert.notEqual(change.before,change.after);
}
const phrases=new Map([
  ['熟悉客户访谈。','Experienced in customer interviews.'],['缩短工时 30%。','Reduced hours by 30%.'],
  ['梳理流程。','Mapped the process.'],['整理反馈。','Organized feedback.'],['完成课程设计。','Completed coursework.'],
  ['使用 Python 分析销售数据。','Analyzed sales data using Python.'],['未知术语','Unknown term'],
]);
const mock={async translate(text){
  assert(phrases.has(text),'Unexpected input: '+text);
  return phrases.get(text);
}};
const result=await t.run(doc,'en',mock);
assert.equal(result.skipped,0);
assert.deepEqual(result.skippedLabels,[]);
assert.equal(contents(result,'experience'),'  • Reduced hours by 30%.\r\n  2. Mapped the process.  ');
assert.equal(contents(result,'experience',1),'Organized feedback.');
assert.equal(contents(result,'projects'),'Analyzed sales data using Python.');
assert.equal(contents(result,'education'),'Completed coursework.');
assert.equal(result.changes.length,progress.length-1);
assert.deepEqual(original,doc);

const english=data.normalize({contact:{city:'Sydney',target:'Senior Software Engineer'},groups:{
  summary:[{details:'Already fluent in Chinese.'}],education:[{org:'College',position:'BSc in Statistics'}],
  skills:[{details:'Python, Power BI, SQL, C++, .NET, Data Visualization, Agile Development, 机器学习'}],
  languages:[{details:'English (Native)'}],
}});
const zh=await t.run(english,'zh',{async translate(text){
  assert.equal(text,'Already fluent in Chinese.');
  return '能够流利使用中文。';
}});
assert.equal(value(zh,'contact.target'),'高级软件工程师');
assert.equal(value(zh,'contact.city'),'悉尼');
assert.equal(value(zh,'groups.education.0.position'),'统计学 · 理学学士');
assert.equal(contents(zh,'skills'),'Python, Power BI, SQL, C++, .NET, 数据可视化, 敏捷开发, 机器学习');
assert.equal(contents(zh,'languages'),'英语 (母语)');
assert.equal(zh.skipped,0);
assert.equal((await t.run(data.normalize({contact:{city:'Suzhou'}}),'zh',mock)).skipped,1);

const named=data.normalize({contact:doc.contact,groups:{
  experience:[{org:'示例公司',details:'林昭 2023.06 在示例公司开展访谈。 sample@example.com\n见 https://example.test/demo?id=3'}],
}});
const protectedResult=await t.run(named,'en',{async translate(text){
  assert(!/(林昭|示例公司|2023|example)/.test(text));
  return ({'在':'at','开展访谈。':'conducted interviews.','见':'See'})[text];
}});
const protectedText=contents(protectedResult,'experience');
for(const item of ['林昭','示例公司','2023.06','sample@example.com','https://example.test/demo?id=3'])assert(protectedText.includes(item));
assert(protectedText.includes('at 示例公司 conducted interviews.'));
assert.equal(protectedResult.skipped,0);

const withSummary=details=>data.normalize({groups:{summary:[{details}]}});
const bilingual='整理反馈。 Already fluent in Chinese.';
const toEnglish=await t.run(withSummary(bilingual),'en',mock);
assert.equal(contents(toEnglish,'summary'),'Organized feedback. Already fluent in Chinese.');
const toChinese=await t.run(withSummary(bilingual),'zh',{async translate(s){
  assert.equal(s,'Already fluent in Chinese.');return '已能流利使用中文。';
}});
assert.equal(contents(toChinese,'summary'),'整理反馈。 已能流利使用中文。');
const suspect=await t.run(withSummary('节省 10% 工时。\n使用 Python。\n整理反馈。'),'en',{async translate(text){
  if(text.includes('10'))return 'Saved 100% of work time.';
  if(text.includes('Python'))return 'Used Ruby.';
  return 'Organized feedback.';
}});
assert.equal(contents(suspect,'summary'),'节省 10% 工时。\n使用 Python。\nOrganized feedback.');
assert.equal(suspect.skipped,1);
assert(suspect.changes[0].warning);
for(const text of ['',' \n','译文没有变化','A fabricated 10% claim.','One.\nTwo.']){
  const blocked=await t.run(withSummary('原文。'),'en',{translate:async()=>text});
  assert.deepEqual(blocked,{changes:[],skipped:1,skippedLabels:['个人简介']});
}

for(const [target,text,max,out] of [['en','中文短句。'.repeat(100),85,'A sentence.'],['zh','An English sentence. '.repeat(40),250,'句子。']]){
  let size=0;
  const long=await t.run(withSummary(text),target,{async translate(s){
    assert(s.length<=max);
    size=Math.max(size,s.length);
    return out;
  }});
  assert(size&&contents(long,'summary').length>out.length);
  assert.equal(long.skipped,0);
}
const cancelled=new AbortController();
await assert.rejects(t.run(withSummary('原文。'),'en',{async translate(){
  cancelled.abort();return 'Original.';
}},cancelled.signal),{name:'AbortError'});
await assert.rejects(t.run(doc,'en',null,cancelled.signal),{name:'AbortError'});
await assert.rejects(t.run(doc,'en',{translate:async()=>{throw Error('Model error');}}),/Model error/);

assert.equal(await t.availability('zh','en'),'unavailable');
const ctrl=new AbortController(),events=[];
let destroyed=0;
globalThis.Translator={
  async availability({sourceLanguage,targetLanguage}){
    assert.equal(sourceLanguage,'zh');assert.equal(targetLanguage,'en');
    return 'downloadable';
  },
  async create({sourceLanguage,targetLanguage,signal,monitor}){
    assert.equal(sourceLanguage,'zh');assert.equal(targetLanguage,'en');
    assert.equal(signal,ctrl.signal);
    monitor({addEventListener(name,f){assert.equal(name,'downloadprogress');f({loaded:.5});f({loaded:1});}});
    return {translate:async(s,options)=>{
      assert.equal(options.signal,ctrl.signal);return mock.translate(s);
    },destroy(){destroyed++;}};
  },
};
assert.equal(await t.availability('zh','en'),'downloadable');
const session=await t.native('zh','en',ctrl.signal,p=>events.push(p));
assert.deepEqual(events,[.5,1]);
assert.equal(await session.translate('整理反馈。'),'Organized feedback.');
ctrl.abort();session.destroy();
assert.equal(destroyed,1);
await assert.rejects(session.translate('整理反馈。'),{name:'AbortError'});
globalThis.Translator.availability=async()=>{throw Error('Not allowed');};
assert.equal(await t.availability('en','zh'),'unavailable');
delete globalThis.Translator;
console.log('Resume translation passed: exact glossary, bilingual fields, safe previews, chunking, native adapter and cancellation');

import assert from 'node:assert/strict';
import {resumeTailor} from '../modules/resumeTailor.js';

function plan(source,title='数据分析师',description='',summary='',section='experience'){
  const doc={groups:{summary:[{details:summary}]}};
  const row={position:/[\u3400-\u9fff]/.test(source)?'运营助理':'Operations Assistant',details:source};
  const items=[{source,row,section}];
  const before=JSON.stringify({doc,items});
  const {suggestions,profile}=resumeTailor(doc,items,title,description);
  assert.equal(JSON.stringify({doc,items}),before);
  return {...suggestions[0],profile};
}
for(const [source,analysis,support] of [
  ['负责数据分析、客户沟通和日常报表制作。',
   '负责分析数据、制作日常报表并与客户沟通。',
   '负责与客户沟通、分析数据并制作日常报表。'],
  ['Responsible for data analysis, customer communication, and daily report generation.',
   'Responsible for analyzing data, generating daily reports, and communicating with customers.',
   'Responsible for communicating with customers, analyzing data, and generating daily reports.'],
]){
  const a=plan(source),b=plan(source,'Customer Support');
  assert.equal(a.text,analysis);
  assert.equal(b.text,support);
  assert(a.rewrite&&b.move&&b.rewrite);
  assert.equal(plan(analysis).text,analysis);
  assert.equal(plan(support,'客服专员').text,support);
  assert.equal(plan(analysis,'客服专员').text,support);
}
const en='• Handled 35 customer complaints.\n• I used SQL to prepare 15 monthly reports.';
const reports=plan(en,'Operations Assistant','SQL, reports and Python').text;
assert.equal(reports,'• Prepared 15 monthly reports using SQL.\n• Handled 35 customer complaints.');
assert.equal(plan(reports,'客服','complaints').text,'• Handled 35 customer complaints.\n• Prepared 15 monthly reports using SQL.');
const history='处理客户投诉。使用 SQL 进行销售数据分析，核对 18 份销售报表。';
const changed=plan(history,'数据分析师','SQL 数据分析 Python 销售报表');
assert(changed.rewrite&&changed.move);
assert.equal(changed.text,'• 使用 SQL 分析销售数据，核对 18 份销售报表。\n• 处理客户投诉。');
assert.match(changed.profile.text,/运营助理/);
assert.doesNotMatch(changed.profile.text,/数据分析师|Python|擅长|精通|主导/);
assert.equal(plan(history,'数据分析师','','已经填写的个人简介。').profile,null);
assert.equal(plan(history,'数据分析师','','','education').text,undefined);
assert.equal(plan(history,'数据分析师','','','projects').profile,null);
assert.equal(plan(history+'未使用 Excel。').profile,null);
const concise='使用 SQL 生成 15 份月报。';
assert.equal(plan(concise,'项目工程师','SQL Excel Python').text,concise);
assert.equal(plan(concise).profile,null);
for(const original of [
  '处理客户投诉。\n随后使用 SQL 记录处理结果。',
  '处理客户投诉。\n尚未掌握 SQL 和 Python。',
  '协调 3 人分工。\n2022.01 – 2024.03\n分析销售数据。',
  'Resolved customer complaints.\nAs a result, monthly reports changed.',
  'Prepared notes.\nReviewed https://example.com/SQL.',
  '处理客户投诉。\n处理退款申请。',
]){
  const value=plan(original);
  assert.equal(value.text,original);
  assert(!value.move&&!value.rewrite&&!value.profile);
}
assert.equal(plan('Processed refunds.\nHandled 25 guest reservations.','Hotel Receptionist').text.split('\n')[0],'Handled 25 guest reservations.');
console.log('Bilingual tailored statements, safe ordering, profile evidence, no-op and repeat runs passed.');

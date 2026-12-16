import assert from 'node:assert/strict';
import {resumePhrasing} from '../modules/resumePhrasing.js';
import {reviewRewrite} from '../modules/resumePolish.js';

globalThis.fetch=()=>{throw Error('Phrasing must run locally');};
const pairs=[
  ['我负责日常客户沟通和订单跟进。','负责与客户日常沟通并跟进订单。'],
  ['我平时的工作主要是负责客户沟通、订单跟进、处理客户投诉。','负责与客户沟通、跟进订单并处理客户投诉。'],
  ['负责客户关系维护及客户投诉处理、订单跟进','负责维护客户关系、处理客户投诉并跟进订单'],
  ['负责销售数据的收集、整理与分析。','负责收集、整理并分析销售数据。'],
  ['我负责对客户资料进行整理。','负责整理客户资料。'],
  ['本人负责合同审核、发票处理及档案管理。','负责审核合同、处理发票并管理档案。'],
  ['负责日常报表制作','负责制作日常报表'],
  ['负责产品设计与开发。','负责设计并开发产品。'],
  ['协助团队进行用户数据的收集和整理。','协助团队收集并整理用户数据。'],
  ['我参与了系统测试工作，协助完成客户回访。','参与系统测试，协助完成客户回访。'],
  ['使用 SQL 对销售数据进行分析。','使用 SQL 分析销售数据。'],
  ['使用 Python 和 Excel 进行数据分析和清洗。','使用 Python 和 Excel 分析并清洗数据。'],
  ['通过优化流程，使订单处理时间缩短了 30%。','优化流程，将订单处理时间缩短 30%。'],
  ['通过编写 Python 脚本，使人工作业时间缩短了 2 小时。','编写 Python 脚本，将人工作业时间缩短 2 小时。'],
  ['I was responsible for the preparation and distribution of 12 weekly reports.','Responsible for preparing and distributing 12 weekly reports.'],
  ['Responsible for data analysis, customer communication, and daily report generation.','Responsible for analyzing data, communicating with customers, and generating daily reports.'],
  ['I was responsible for report preparation and daily data entry.','Responsible for preparing reports and entering data daily.'],
  ['I was in charge of the design and implementation of a testing procedure.','In charge of designing and implementing a testing procedure.'],
  ['I used SQL to prepare 15 monthly reports.','Prepared 15 monthly reports using SQL.'],
  ['I utilized Excel to analyze 300 customer records.','Analyzed 300 customer records using Excel.'],
  ['I used SQL to track active users, reducing turnaround time by 15%.','Tracked active users using SQL, reducing turnaround time by 15%.'],
  ['Assisted the sales team with the preparation of marketing reports.','Assisted the sales team in preparing marketing reports.'],
  ['I have helped with data entry and report preparation.','Helped enter data and prepare reports.'],
  ['I worked on the development of data products.','Worked on developing data products.'],
  ['I prepared a total of 36 monthly reports.','Prepared 36 monthly reports.'],
];
const nouns=['数据分析','日常报表制作','客户沟通'];
const actions=['分析数据','制作日常报表','与客户沟通'];
for(const [a,b,c] of [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){
  pairs.push(['负责'+nouns[a]+'、'+nouns[b]+'和'+nouns[c]+'。','负责'+actions[a]+'、'+actions[b]+'并'+actions[c]+'。']);
}
for(const [source,expected] of pairs){
  const output=resumePhrasing(source);
  assert.equal(output,expected,source);
  assert.deepEqual(reviewRewrite(source,output),[],source);
  assert.equal(resumePhrasing(output),output,'Repeated edit: '+source);
}
for(const raw of [
  '',null,undefined,'负责','负责合同审核和未完成订单跟踪','我没有参与项目。','我负责数据分析，但未能按期交付。',
  '通过优化流程，预计将使成本降低 20%。','我不负责项目管理，协助处理风险。','我负责《软件设计》课程。',
  '查看 https://example.org/used-Excel','联系 Customer@example.com','“我负责客户沟通”','我负责分析数据\n协助收集反馈',
  '参与数据整理','协助部门管理采购订单','使用 SQL 生成 15 份月报。','我负责数据分析'.repeat(5000),
  'I did not lead the project.',"I couldn't deliver the project.",'I helped plan a proposed product launch.',
  'Used Excel to review orders, generate monthly reports, and present findings.',
  'Used Python to analyze sales and run simulations.','Managed supplier accounts','Built a SQL dashboard for data analysis',
  'Responsible for software engineer recruitment','I was responsible for “Sales Cloud”.',
  'https://example.com/a?x=22','<a href="mailto:me@example.com">I used SQL to analyze data.</a>'
])assert.equal(resumePhrasing(raw),raw??'',String(raw).slice(0,80));

console.log('Bilingual CV edits passed',pairs.length,'rewrites, six task orders, scope, results, literal protection and idempotence.');

import assert from 'node:assert/strict';
import {resumePolish,reviewRewrite} from '../modules/resumePolish.js';

const checks = [
  ['我主要负责数据分析工作，使用 Excel 进行数据整理。','主要负责数据分析，使用 Excel 整理数据。'],
  ['本人负责对客户数据进行了整理工作。','负责整理客户数据。'],
  ['我主要是负责跟客户进行沟通，参与了12个项目。','主要负责与客户沟通，参与12个项目。'],
  ['我参与了系统测试工作，协助团队去完成客户回访。','参与系统测试，协助团队完成客户回访。'],
  ['我曾经负责接待新员工。','曾负责接待新员工。'],
  ['在日常工作中，协助整理相关的报表。','协助整理报表。','concise'],
  ['I was responsible for preparing reports. I worked together with the team on a weekly basis.',
   'Responsible for preparing reports. Worked with the team weekly.','concise'],
  ['I have 5 years of experience in analytics. I assisted in the preparation of monthly forecasts.',
   '5 years of experience in analytics. Assisted in preparing monthly forecasts.'],
  ['I provided assistance to clients in order to resolve a total of 33 issues.',
   'Assisted clients to resolve 33 issues.','concise'],
  ['I helped to resolve a ticket. I used Git at ACA Ltd. in May 2025.',
   '• Helped resolve a ticket.\n• Used Git at ACA Ltd. in May 2025.','bullets'],
  ['• 本人参与了用户访谈。协助进行需求调研。\n\n  - 使用 Python 进行数据分析。',
   '• 参与用户访谈。\n• 协助需求调研。\n\n  - 使用 Python 分析数据。','bullets'],
  ['1. 我负责产品设计。\n2. I helped to prepare reports.',
   '1. 负责产品设计。\n2. Helped prepare reports.','bullets'],
  ['我负责《进行数据分析工作》项目。I helped to test “I worked together with.”',
   '• 负责《进行数据分析工作》项目。\n• Helped test “I worked together with.”','bullets'],
];
for(const [source,wanted,mode] of checks){
  const {text,notes}=resumePolish(source,mode);
  assert.equal(text,wanted,source);
  assert(notes.length);
  assert.deepEqual(reviewRewrite(source,text),[],source);
  assert.equal(resumePolish(text,mode).text,text,'Repeated edit: '+source);
}
for(const sample of ['针对客户进行调研。','•','主要职责包括：','📑 项目名称「我负责合同」',
  'C++ / C# / Vue.js / .NET / Azure / DataDog / JavaScript',
  'https://example.com/projects?success=30.5&name=Utilized;email=x@y.de',
  'email.name+test@example.co.uk | +86 186 0000 0000 | Sydney',
  '2024.01 – 2025.06  明湖供应链有限公司 · 采购助理',
  'I did not lead the project.', '', null]){
  assert.equal(resumePolish(sample).text,sample??'');
}
for(const [source,suggestion] of [
  ['销售增长 30%','销售下降 30%'],['Reduced costs by 20%','Increased costs by 20%'],
  ['协助开发上线。','主导开发上线。'],['参与季度报告','独立负责季度报告'],
  ['I contributed to QA.','I led QA.'],['I helped launch the website.','Launched the website.'],
  ['已完成测试','未完成测试'],['未通过验证','通过验证'],['计划上线','已上线'],
  ['预计提升 10%','提升了 10%'],['下降 3%','下降 30%'],['参与三个项目','参与七个项目'],
  ['获批 20 万元','获批 20 元'],['提升效率','提升效率 30%'],['2021–2024','2022–2024'],
  ['May 2024','July 2024'],['+86 138 0000 0000','+86 138 0000 0099'],
  ['https://a.example/job','https://b.example/job'],['name@example.com','user@example.com'],
  ['Python and SQL','SQL and Rust'],['C++','C#'],['开发系统','开发系统并引入 CRM'],
  ['负责客户支持',''],['','新内容'],
])assert(reviewRewrite(source,suggestion).length,source+' -> '+suggestion);
assert.deepEqual(reviewRewrite('HTML 50％','HTML 50%'),[]);
assert.equal(resumePolish('x'.repeat(30000)).text.length,30000);
console.log('Bilingual copy edits, concise mode, list structure, protected text and rewrite warnings passed.');

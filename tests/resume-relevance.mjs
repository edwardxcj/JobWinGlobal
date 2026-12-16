import assert from 'node:assert/strict';
import { resumeRelevance } from '../modules/resumeRelevance.js';

const none={score:0,reasons:[]};
const analyse='用 SQL 分析数据并制作库存看板，覆盖 12 家门店。';
const negotiate='与供应商谈判交期，核对采购订单。';
const admin='整理会议纪要，为各部门安排会议。';
const support='Resolved customer complaints and processed refunds.';
const bullets=[analyse,negotiate,admin,support];
for(const [title,line] of [
  ['Senior Data Analyst',analyse],['采购专员',negotiate],
  ['Administrative Assistant',admin],['客户服务主管',support],
]){
  const rank=resumeRelevance(title,'');
  const best=bullets.slice().sort((a,b)=>rank(b).score-rank(a).score)[0];
  assert.equal(best,line,title);
  assert(rank(best).score>0);
  assert(rank(best).reasons.every(phrase=>line.includes(phrase)));
  assert.deepEqual(rank('Responsible for daily work in a professional team.'),none);
  assert.deepEqual(rank('认真负责，积极配合同事完成日常工作。'),none);
}
// A specific requirement beats a more general title hint, even for the
// same advertised title. Related work can be expressed in either language.
const stock=resumeRelevance('运营专员','Inventory management, SQL and dashboards');
const clients=resumeRelevance('运营专员','Handle customer complaints and refunds');
assert(stock(analyse).score>stock(support).score);
assert(clients(support).score>clients(analyse).score);
assert(stock(analyse).reasons.includes('库存'));
assert(stock(analyse).reasons.includes('看板'));
assert(clients('处理客户投诉和退款').reasons.includes('投诉'));
const technical=resumeRelevance('行政助理','熟练使用 PostgreSQL');
assert(technical('Maintained PostgreSQL databases').score>technical(admin).score);
assert.deepEqual(technical('Used PostgreSQL and PostgreSQL').score,technical('PostgreSQL').score);
assert.deepEqual(technical('MySQL, Excel'),none);

for(const [title,line,description] of [
  ['Project Manager','跟踪项目进度并协调资源。'],['财务会计','Prepared financial statements and reconciled accounts.'],
  ['Recruiter','筛选简历并安排候选人面试。'],['前端工程师','Developed React components with TypeScript.'],
  ['Product Manager','组织用户调研，收集用户反馈。'],['Software Engineer','使用 Java 开发微服务。'],
  ['销售经理','Negotiated new contracts with new clients.'],['物流专员','Handled inbound inventory and customs clearance.'],
  ['机械设计工程师','Created engineering drawings with SolidWorks.'],['市场营销','Managed social media campaigns and SEO.'],
  ['风险管理','Performed due diligence and risk assessment.'],['设计师','负责用户调研与访谈。','User research'],
  ['项目工程师','绘制工程图。','专业要求 · 机械类'],
]){
  const rank=resumeRelevance(title,description);
  assert(rank(line).score>0,title);
  assert(rank(line).reasons.every(p=>line.includes(p)));
}
const sales=resumeRelevance('客户经理'),data=resumeRelevance('数据分析师');
for(const crm of ['负责客户维护和订单跟进。','维护客户，跟进订单。','与客户沟通需求。']){
  for(const report of ['使用 SQL 编制销售报表。','负责分析销售数据。']){
    assert(sales(crm).score>sales(report).score);
    assert(data(crm).score<data(report).score);
  }
}
assert.deepEqual(resumeRelevance('设计师','The ideal candidate knows Figma. 招聘岗位、面试流程')('联系候选人面试。'),none);
assert.deepEqual(resumeRelevance()('SQL'),none);
assert.deepEqual(resumeRelevance('Coordinator','Join our team. 具备出色的沟通能力。')('良好的沟通能力'),none);
const sql=resumeRelevance('','SQL');
for(const test of ['NoSQL','MySQL','不熟悉 SQL','No experience with SQL','https://example.com/sql','sql@example.com'])assert.deepEqual(sql(test),none,test);
assert.deepEqual(sql('熟练使用 SQL').reasons,['SQL']);
assert.deepEqual(resumeRelevance('','Java')('JavaScript'),none);
assert.deepEqual(resumeRelevance('','C++')('C#'),none);
assert.deepEqual(resumeRelevance('','C++')('C++').reasons,['C++']);
assert.deepEqual(resumeRelevance('','Python')('a'.repeat(20000)+'Python'),none);
console.log('Role relevance passed Chinese / English ranking, changed JD, title fallback, evidence-only reasons and noise checks.');

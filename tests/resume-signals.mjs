import assert from 'node:assert/strict';
import {resumeSignals} from '../modules/resumeSignals.js';

const checkLine=details=>resumeSignals({groups:{experience:[{details}]}});

// Synthetic examples held out from the on-device training set.
for(const [expected,lines] of [
  ['用经历说明优势',['我有出色的执行力和责任感','工作认真负责，注重沟通和协作','I am a highly motivated team player']],
  ['补充工作产出',['负责日常客户沟通和订单跟进','Responsible for collecting and organizing data','Handled sales inquiries and orders']],
  ['说明个人分工',['协助部门管理采购订单','Assisted with customer support and record management']],
  ['核对成果依据',['将每周工时从8小时缩短到2小时','客户体验流程方案通过客户验收','Reduced customer response time by 22%','Created a new manual adopted by three departments','23.6% fewer requests after we reduced response time']],
]){
  for(const line of lines){
    const [result]=checkLine('• '+line);
    assert.equal(result?.label,expected,line);
    assert.equal(result.excerpt,line);
    assert.equal(result.section,'experience');
    assert.deepEqual(Object.keys(result).sort(),['detail','excerpt','label','section']);
    assert.doesNotMatch(result.detail,/\d|得分|评分|分数/);
  }
}

const doc={
  groups:{
    summary:[{details:'我有出色的执行力和责任感。I am a highly motivated team player'}],
    experience:[{details:'1. 负责日常客户沟通和订单跟进；协助部门管理采购订单'},{details:'Handled sales inquiries and orders'}],
    projects:[{details:'Reduced customer response time by 22%\nReduced customer response time by 22%'}],
  },
};
const snapshot=JSON.stringify(doc);
const results=resumeSignals(doc);
assert.deepEqual(results.map(r=>r.section),['summary','experience','experience','projects']);
assert.equal(new Set(results.map(r=>r.label)).size,4);
assert.deepEqual(results,resumeSignals(doc));
assert.equal(snapshot,JSON.stringify(doc));

for(const line of [
  '','SQL, Java, Python','2022 - 2025','I am a software engineer at ACME',
  '负责日常客户沟通和订单跟进 me@example.org','https://example.org 我有出色的执行力和责任感',
  '工作认真负责，注重沟通和协作 18800000000','负责客户服务'.repeat(30),
]){
  assert.deepEqual(checkLine(line),[],line);
}
const description='负责日常客户沟通和订单跟进';
assert.deepEqual(resumeSignals({groups:{
  experience:[{org:description,position:description},null],skills:[{details:description}],projects:{details:description},
},contact:{target:description}}),[]);
assert.deepEqual(resumeSignals(),[]);
console.log('Resume signals passed bilingual examples, abstention and section checks.');

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import handler from '../netlify/functions/companies.mjs';
import {catalog,prepare,snapshotCompanies} from '../feeds/catalog.mjs';
import {setTitles,titleZh} from '../modules/titles.js';

const {boards,titles}=JSON.parse(readFileSync(new URL('../data/companies.json',import.meta.url)));
setTitles(titles);
assert.deepEqual(new Set(boards.map(b=>b.token)),new Set([...catalog.keys(),...snapshotCompanies.keys()]));
for(const b of boards){
  assert.deepEqual({...prepare(b),asOf:b.asOf},b);
  for(const [,title] of b.rows){
    if(/[a-z]/i.test(title)&&!/[一-龥]/.test(title))assert(titleZh(title),title);
  }
}
const campaign=boards.find(b=>b.sector==='central');
assert.throws(()=>prepare({...campaign,template:'https://other.zhaopin.com/job/{id}'}));
assert.throws(()=>prepare({...campaign,url:'https://other.zhaopin.com/jobs/'}));
assert.throws(()=>prepare({...boards.find(b=>b.sector==='local'),template:campaign.template}));
assert.throws(()=>prepare({...campaign,rows:[campaign.rows[0].slice(0,6).concat('invalid')]}));
const call=(token,method='GET')=>handler(new Request('https://example.com/jobs/china/'+token,{method}),{params:{token}});
const original=global.fetch;
try{
  const forwarded=[];
  global.fetch=async(url,init)=>{
    forwarded.push(url);
    assert(!JSON.stringify(init).includes('user-query'));
    return Response.json({data:{list:[
      {positionId:5678,recruitStatus:'in_recruitment',positionName:' 产品经理 ',workplace:'上海市'},
      {positionId:5678,recruitStatus:'in_recruitment',positionName:'产品经理',workplace:'上海市'},
      {positionId:9012,recruitStatus:'in_recruitment',positionName:'测试职位勿投',workplace:'上海市'},
      {positionId:5432,recruitStatus:'expired',positionName:'运营',workplace:'北京市'}
    ],total:4}});
  };
  for(const token of snapshotCompanies.keys())assert.equal((await call(token)).status,404);
  assert.equal((await call('user-query')).status,404);
  assert.equal((await call('xhssocial','POST')).status,404);
  assert.equal(forwarded.length,0);
  const result=await call('xhssocial');
  assert.equal(result.status,200);
  const data=await result.json();
  assert.equal(data.token,'xhssocial');
  assert.deepEqual(data.rows,[['5678','产品经理','上海市，中国大陆','','','']]);
  assert.equal(new URL(forwarded[0]).origin,'https://job.xiaohongshu.com');
  global.fetch=async()=>Response.json({error:true},{status:503});
  assert.equal((await call('xhssocial')).status,503);
}finally{global.fetch=original;}
console.log('Company snapshots, titles, allowlist, deduplication, filtering and unavailable feeds passed.');

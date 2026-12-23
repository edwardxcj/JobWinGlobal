import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { makeQuickMatcher } from '../modules/quickMatch.js';
import { resumeData } from '../modules/resumeData.js';

const doc = resumeData.normalize({
  contact:{target:'数据分析师',city:'杭州',name:'Test Name',email:'test@example.com'},
  groups:{
    experience:[{position:'Business Analyst',details:'Prepared recurring reports with SQL and Power BI.'}],
    skills:[{details:'Python, Tableau, Excel, 数据可视化'}],
  },
});
const posting = {title:'Senior Data Analyst',location:'Shanghai, China',mode:'hybrid'};
const detailed = {...posting,description:'<p>3+ years of experience. SQL, Python, data visualization. Familiarity with Spark is a plus.</p>'};
const before = JSON.stringify({doc, detailed});
const rank = makeQuickMatcher(doc);
const title = rank(posting);
const full = rank(detailed);
assert.equal(title.eligible,true); // the current address isn't a preference
assert.equal(title.titleOnly,true);
assert.match(title.gaps.join(' '),/官网/);
assert.doesNotMatch(title.reasons.join(' '),/SQL|Python/);
assert.equal(rank({...posting,description:'<p>Senior Data Analyst</p>'}).titleOnly,true);
assert.equal(full.titleOnly,false);
assert.equal(full.eligible,true);
assert(full.score > title.score && full.score <= 100);
assert.match(full.reasons.join(' '),/SQL.*Python.*数据可视化/);
assert.match(full.gaps.join(' '),/Spark.*年限/);
assert.doesNotMatch(full.gaps.join(' '),/必须|不符合|不具备/); // The preferred tool isn't a disqualifier.
assert.deepEqual(rank(posting),title); // no stale details on the title-only record
assert.equal(JSON.stringify({doc, detailed}),before);
assert.equal(rank({title:'财务分析师'}).eligible,false);
assert.equal(rank({title:'Business Analyst'}).eligible,true);
const adjacent = rank({title:'Operations specialist',description:'Use SQL and Python to maintain reports.'});
assert(adjacent.eligible && adjacent.score < title.score);
assert.equal(rank({title:'Recruiter',description:'Mentor data analysts.'}).eligible,false);
assert.equal(rank({title:'Account Executive',company:'Data Analyst Inc.'}).eligible,false);

const restricted = makeQuickMatcher(doc,{role:'数据分析', city:'上海市',mode:'hybrid'});
assert.equal(restricted(posting).eligible,true);
for (const patch of [{location:'杭州'}, {location:''}, {mode:'remote'}, {mode:''}, {title:'Business Analyst'},
  {title:'Product Manager',description:'Proficiency in Python, SQL and Power BI.'}]) {
  const blocked=restricted({...posting,...patch});
  assert.equal(blocked.eligible,false);
  assert.equal(blocked.score,0);
  assert(blocked.gaps.length);
}
const changed = makeQuickMatcher(doc,{role:'Product Manager',city:'Shanghai',mode:'onsite'});
assert.equal(changed({title:'产品经理',location:'上海市，中国大陆',mode:'onsite'}).eligible,true);
assert.equal(changed({...posting,mode:'onsite'}).eligible,false);
assert.equal(changed({title:'项目经理',location:'上海市',mode:'onsite'}).eligible,false);
assert.equal(makeQuickMatcher(doc,{city:'伦敦'})({...posting,location:'London, UK'}).eligible,true);
assert.equal(makeQuickMatcher(doc,{mode:'remote'})({...posting,location:'Remote', mode:''}).eligible,false);
assert.equal(makeQuickMatcher(doc,{mode:'remote'})({...posting,location:'', mode:'remote'}).eligible,true);
assert.equal(makeQuickMatcher(doc,{role:'Java后端工程师'})({title:'JavaScript Backend Engineer'}).eligible,false);
assert.equal(makeQuickMatcher(doc,{role:'Java后端工程师'})({title:'Backend Engineer',description:'Java required'}).eligible,true);
assert.equal(makeQuickMatcher(doc,{role:'C++ Developer'})({title:'C++开发工程师'}).eligible,true);
assert.equal(makeQuickMatcher(doc,{role:'QA (mobile) [R&D]'})({title:'QA (mobile) [R&D]'}).eligible,true);

const english = makeQuickMatcher(doc, {role:'Data Analyst'}, true);
const bilingual = english({title:'数据分析师',description:'熟悉 SQL、数据可视化、数据清洗。3 年以上工作经验。'});
assert.equal(bilingual.eligible,true);
assert.match(bilingual.reasons.join(' '),/SQL.*data visualization/i);
assert.match(bilingual.gaps.join(' '),/data cleaning.*years/i);
assert.doesNotMatch(JSON.stringify(bilingual),/[\u3400-\u9fff]/);
assert.match(english(posting).gaps.join(' '),/title/);

const original = resumeData.normalize({
  text:'Data Analyst, SQL and Python',title:'SQL, Python',role:'数据',
  contact:{name:'Data Analyst',email:'python@example.com',city:'Shanghai'},
  groups:{experience:[{org:'SQL,Python'}],education:[{position:'Data Analyst',details:'SQL & Python'}]},
});
assert.equal(makeQuickMatcher(original,{city:'上海',mode:'hybrid'})(detailed).eligible,false);
assert.equal(makeQuickMatcher(null)(posting).eligible,false);
assert.equal(rank({}).eligible,false);
const skillsOnly = details => makeQuickMatcher({groups:{skills:[{details}]}});
assert.equal(skillsOnly('SQL and Python')(posting).eligible,true);
assert.match(skillsOnly('SQL and Python')(posting).reasons.join(' '),/常用技能/);
assert.equal(skillsOnly('沟通能力、团队管理、Excel')({title:'Clerk',description:'Excel, communication skills and team management.'}).eligible,false);
assert.equal(skillsOnly('不熟悉 Python、SQL')(detailed).eligible,false);
assert.equal(skillsOnly('JavaScript、NoSQL')({title:'Engineer',description:'Java, SQL'}).eligible,false);
assert.equal(skillsOnly('SQL,Python')({title:'Clerk',description:'No prior experience with SQL or Python required.'}).eligible,false);
console.log('quick-match: bilingual roles, preferences, resume evidence, uncertainty and exclusions passed');

// Optional real catalog benchmark. No network or writes. No timing assertion
// because CI environments differ. Run node tests/quick-match.mjs --bench.
if (process.argv.includes('--bench')) {
  const rows = ['positions','companies','regional','tencent'].flatMap(key => {
    const data = JSON.parse(readFileSync(new URL('../data/' + key + '.json',import.meta.url),'utf8'));
    if (data.groups) return Object.values(data.groups).flat();
    if (data.boards) return data.boards.flatMap(board => board.rows);
    return data;
  });
  const catalog = rows.map(([,title,location,,mode]) => ({title,location,mode}));
  for (const prefs of [{},{role:'软件工程师'},{city:'上海'}]) {
    const start = performance.now();
    const match = makeQuickMatcher(doc,prefs);
    const top = catalog.map(match).filter(x => x.eligible).sort((a,b) => b.score-a.score);
    console.log(prefs, top.length, 'matches out of',catalog.length,'in',Math.round(performance.now()-start),'ms');
  }
}

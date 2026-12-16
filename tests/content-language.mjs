// Run from the repository root. Exercise full public datasets without a network,
// a user account, or the optional model worker.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {loadContent,postingEnglish,postingChinese,studyEnglish} from '../modules/contentLanguage.js';
import {setTitles} from '../modules/titles.js';
import {jobBoards} from '../modules/live.js';
import {attachTutorials} from '../modules/tutorials.js';
const read=name=>JSON.parse(fs.readFileSync('data/'+name+'.json','utf8'));
globalThis.document={getElementById:()=>null};
await loadContent(read);
assert.equal(postingEnglish('2.至少1年以上Linux/Unix后台开发工作经验，熟悉后台开发流程；','description'),
  '2. At least 1 year of Linux/Unix backend development experience and familiarity with backend development workflows.');
assert.equal(postingEnglish('3.本科及以上学历，计算机相关专业毕业；','description'),
  '3. Bachelor’s degree or higher in computer science or a related field.');
assert.match(postingEnglish('3年以上相关工作经验者优先','description'),/3 years of relevant experience preferred/);
assert(!postingEnglish('3年以上相关工作经验，不接受实习经历','description').endsWith('relevant experience.'));
const han=/[\u3400-\u9fff]/;
let questions=0, followups=0, roles=0, civil=0;
const guides=Object.fromEntries(read('guides/index').map(k=>[k,read('guides/'+k)]));
function study(text){
  if(!text||!han.test(text))return;
  const en=studyEnglish(text);
  assert(en&&!han.test(en),'Missing English version of '+text);
}
function lesson(w){
  questions++;
  if(!w.en)study(w.zh);
  if(!w.sampleEn)study(w.sampleZh);
  for(const [en,zh] of w.variants)if(!en)study(zh);
  for(const [en,zh,response,answer] of w.follows||[w.follow]){
    if(!en)study(zh);
    if(!response)study(answer);
    followups++;
  }
  for(const text of [w.point,w.intent,w.avoid,w.focus,w.formula,w.steps,w.cues,w.followTips].flat(3))study(text);
}
for(const market of ['foreign','chinese']){
  const data=read(market);
  attachTutorials(data.questions,market,guides,new Map(data.sources.map(s=>[s.id,s])),data.contentNoticeZh);
  for(const q of data.questions){
    if(q.title!==q.questionZh)study(q.title);
    lesson(q.tutorial);
  }
}
for(const part of ['01','11','21'])read('workbook/'+part).forEach(lesson);
const companies=read('companies'),regional=read('regional');
for(const pair of [read('titles'),companies.titles,regional.titles])setTitles(pair);
function english(text,kind){
  if(!text||!han.test(text))return;
  const result=postingEnglish(text,kind);
  assert(result&&!han.test(result),'Missing '+kind+' translation for '+text);
  if(kind==='body'){
    for(const id of text.match(/\d{2,}/g)||[])assert(result.includes(id),'Lost code '+id+' in '+result);
  }
}
const groups={...read('positions').groups,tencent:read('tencent')};
for(const b of [...jobBoards,...companies.boards,...regional.boards]){
  for(const [,title,place,,,company,end] of b.rows||groups[b.token]||[]){
    if((b.regional||b.sector)&&end&&Date.parse(end)<=Date.now())continue;
    roles++;
    if(han.test(title))english(title,'title');
    else assert(han.test(postingChinese(title,'title')),'Missing Chinese label for '+title);
    english(company||b.name,'company');
    english(place,'location');
    if(place&&place!=='Deliveroo'&&!han.test(place))assert(han.test(postingChinese(place,'location')),place);
  }
}
for(const batch of read('civil/index')){
  const data=batch.listings?null:JSON.parse(gunzipSync(Buffer.from(fs.readFileSync('data/civil/'+batch.key+'.b64','ascii'),'base64')));
  const jobs=batch.listings||data.rows.map(row=>Object.fromEntries(data.fields.map((k,i)=>[k,row[i]])));
  for(const job of jobs){
    civil++;
    english(job.name,'title');
    for(const field of ['department','unit'])english(job[field],'company');
    for(const field of ['location','residence'])english(job[field],'location');
    for(const field of ['education','kind','major','degree','description','party','years','service','exam','remarks'])english(job[field],'body');
  }
}
console.log('Bilingual content coverage passed.',{questions,followups,roles,civil});

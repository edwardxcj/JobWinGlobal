import {resumeData} from '../modules/resumeData.js';
import assert from 'node:assert/strict';
import {resumeLayout} from '../modules/resumeLayout.js';

// Distinct advances exercise bilingual wrapping without platform font dependencies.
const measure=(value,size,bold)=>Array.from(value).reduce((sum,c)=>
  sum+size*(bold?1.06:1)*(/[\p{Mark}\u200d]/u.test(c)?0:/[^\x00-\x7f]/u.test(c)?1:.53),0);
const noSpaces=s=>s.replace(/\s/g,'');
const content=pages=>pages.flat().filter(o=>o.type==='text').map(t=>t.text).join('');
const source=m=>[m.name,m.target,...m.contacts,...m.sections.flatMap(s=>
  [s.title,...s.items.flatMap(i=>[i.heading,i.meta,i.details])])].join('');
const templates=resumeData.templates.map(([key])=>key);
const model={
  name:'王雅  Evelyn Wang',target:'数据产品经理  ·  Data Product Manager',
  contacts:['南京','evelyn@example.com','+86 123 4567 8901'],
  sections:[
    {title:'个人简介',items:[{details:'管理产品里程碑，与跨职能团队进行数据分析。'}]},
    {title:'工作经历',items:[
      {heading:'增长产品经理  /  示例科技工作室',meta:'2023 – 2026',
       details:'• 优化产品的开户流程，减少客户填写的必要字段。\n• Designed a user research programme.'},
      {heading:'Product Operations Associate',meta:'2021 – 2023',details:'Built a shared project dashboard.'},
    ]},
    {title:'教育经历',items:[{heading:'University of Sydney',meta:'2018 – 2021'}]},
  ]
};
const longModel={
  ...model,
  contacts:[...model.contacts,'https://example.com/'+ 'q'.repeat(650)],
  sections:[
    {title:'专业经历 Experience',items:[
      {heading:'交付与产品'.repeat(26),meta:'2020 – 2026',details:'- A description.\n\n• Analysis, strategy and reporting. '.repeat(30)},
      {heading:'Key strengths',meta:'Global Operations and Product Management across Asia-Pacific'.repeat(6),
       details:'https://example.com/'+('Hello👩‍💻 '.repeat(150))+'\n'+'• 分析与跟进'.repeat(90)},
    ]},
    ...Array.from({length:20},(_,i)=>({title:'Section '+i,items:[{heading:'Role '+i,meta:'Dates',details:'Served clients across multiple teams.'}]})),
  ]
};
const distinct=new Set();
assert.deepEqual(resumeLayout({sections:[{title:'未填写',items:[]}]},measure),[[]]);
for(const template of templates){
  for(const [index,m] of [model,longModel].entries()){
    const pages=resumeLayout({...m,template},measure);
    if(index===0){assert.equal(pages.length,1);distinct.add(JSON.stringify(pages));}
    else assert(pages.length>=3);
    assert.equal(noSpaces(content(pages)),noSpaces(source(m)),template);
    for(const page of pages){
      const text=page.filter(o=>o.type==='text');
      assert(text.length>0);
      assert(!/^Section |^Role /.test(text.at(-1).text),'stranded heading');
      for(const op of page){
        assert(/^#[0-9a-f]{6}$/i.test(op.color));
        assert(op.x>=0&&op.y>=0);
        if(op.type==='rect'){
          assert(op.w>0&&op.h>0&&op.x+op.w<=595.01&&op.y+op.h<=842);
        }else{
          assert.equal(op.type,'text');
          assert.equal(op.width,measure(op.text,op.size,op.bold,op.font));
          assert(op.x+op.width<=595-38,op.text);
          assert(op.y-op.size>0&&op.y+op.size*.3<842-34);
          assert(!/^\u200d|\u200d$/u.test(op.text));
          assert.equal((op.text.match(/👩‍💻/gu)||[]).length,(op.text.match(/👩/gu)||[]).length);
        }
      }
      for(let i=1;i<text.length;i++){
        const a=text[i-1],b=text[i];
        if(a.y===b.y)assert(a.x+a.width+10<=b.x);
        else assert(b.y-b.size*.82>a.y+a.size*.22);
      }
    }
  }
}
assert.equal(distinct.size,templates.length);
console.log(templates.length+' résumé layouts passed bilingual, long URL, grapheme, content, pagination and boundary checks.');

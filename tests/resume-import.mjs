// Run with the existing jsdom and @napi-rs/canvas test dependencies.
// All input is generated here. The test fails if an external request is made.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {parseResume} from '../modules/resumeImport.js';
import {resumeData} from '../modules/resumeData.js';
import {resumeLayout} from '../modules/resumeLayout.js';
import {resumeWord} from '../modules/resumeWord.js';
import {resumePdf} from '../modules/resumePdf.js';
import {parseDocx} from '../modules/docx.js';
import {parsePdf} from '../modules/pdf.js';

const zh=parseResume([
  '个人简历',
  '姓名\t唐一帆\t现居地\t杭州',
  '电话：１３８ ００００ １２３４ 邮箱：fan@example.com',
  '【目标岗位】产品经理',
  '教 育 背 景 / EDUCATION',
  '2020年7月-2022年6月\t北湖大学\t统计学本科',
  '工 作 经 历',
  '2022.09 至今',
  '甲科技有限公司',
  '产品经理',
  '• 跟进注册流程，',
  '将页面数量从 7 个减至 4 个。',
  '• 搭建看板。',
  '乙集团 产品助理 2020/03-2022/06',
  '负责核对计划。',
  '项目经历：会员系统 · 项目负责人\t2023.01 - 2024.05',
  '支持上线。',
  '【主要成果】按期交付',
  '技能\tExcel、SQL',
  '语言能力：普通话',
  '证书：示例证书',
  '兴趣爱好：绘画',
].join('\r\n'));
assert.equal(zh.language,'zh');
assert.deepEqual(zh.contact,{name:'唐一帆',city:'杭州',phone:'138 0000 1234',email:'fan@example.com',target:'产品经理',web:''});
assert.deepEqual(zh.groups.education,[{org:'北湖大学',position:'统计学本科',dates:'2020年7月-2022年6月',details:''}]);
assert.deepEqual(zh.groups.experience,[
  {org:'甲科技有限公司',position:'产品经理',dates:'2022.09 至今',details:'• 跟进注册流程，将页面数量从 7 个减至 4 个。\n• 搭建看板。'},
  {org:'乙集团',position:'产品助理',dates:'2020/03-2022/06',details:'负责核对计划。'},
]);
assert.deepEqual(zh.groups.projects,[{org:'会员系统',position:'项目负责人',dates:'2023.01 - 2024.05',details:'支持上线。'}]);
assert.equal(zh.groups.achievements[0].details,'按期交付');
assert.equal(zh.groups.skills[0].details,'Excel、SQL');
assert.equal(zh.groups.languages[0].details,'普通话');
assert.equal(zh.groups.certificates[0].details,'示例证书');
assert.deepEqual(zh.unassigned,['兴趣爱好：绘画']);
assert(zh.warnings.length);

const en=parseResume([
  'Alex T. Chen','Data Analyst',
  'Sydney, NSW | +61 400 000 000 | alex@example.org | https://example.org',
  'S U M M A R Y','Data analyst with product experience.',
  'PROFESSIONAL EXPERIENCE',
  'Senior Data Analyst, Example Corp\tJun 2020 - Present',
  '• Designed datasets to support campaigns for','clients in two countries.',
  'TechCo','Senior Developer','Sep 2018 – Feb 2020',
  '• Improved deployment reliability.',
  'EDUCATION AND TRAINING',
  'Example University','2012–2016','BSc in Statistics',
  'Technical Skills: SQL','Skills: Excel',
].join('\n'));
assert.equal(en.language,'en');
assert.deepEqual(en.contact,{name:'Alex T. Chen',target:'Data Analyst',city:'Sydney, NSW',phone:'+61 400 000 000',email:'alex@example.org',web:'https://example.org'});
assert.deepEqual(en.groups.experience,[
  {org:'Example Corp',position:'Senior Data Analyst',dates:'Jun 2020 - Present',details:'• Designed datasets to support campaigns for clients in two countries.'},
  {org:'TechCo',position:'Senior Developer',dates:'Sep 2018 – Feb 2020',details:'• Improved deployment reliability.'}
]);
assert.deepEqual(en.groups.education,[{org:'Example University',position:'BSc in Statistics',dates:'2012–2016',details:''}]);
assert.equal(en.groups.summary[0].details,'Data analyst with product experience.');
assert.equal(en.groups.skills[0].details,'SQL\nExcel');
assert.deepEqual(en.unassigned,[]);

const table=parseResume('工作经历\n公司\t海源集团\t职位\t产品经理\t时间\t2021.01至今\n工作职责：负责产品。\n教育背景\n毕业院校：南山大学 学历：本科 专业：统计学');
assert.deepEqual(table.groups.experience,[{org:'海源集团',position:'产品经理',dates:'2021.01至今',details:'工作职责：负责产品。'}]);
assert.deepEqual(table.groups.education,[{org:'南山大学',position:'本科 · 统计学',dates:'',details:''}]);
const plain=parseResume('姓名：程溪\n手机：135 0000 0099\n目标岗位：项目经理\n工作经历：项目排期\n技能：Excel\n<svg onload="throw 1">');
assert.equal(plain.groups.experience[0].details,'项目排期');
assert.equal(plain.groups.skills[0].details,'Excel\n<svg onload="throw 1">');
assert.equal(plain.contact.target,'项目经理');
assert.equal(plain.contact.name,'程溪');
const implicit=parseResume('姓名：赵小秋 性别：女 年龄：25 手机：13800000000\n2020-2024  东城大学  统计学本科\n2024-至今  北湖科技  产品经理\n• 设计运营方案');
assert.equal(implicit.contact.name,'赵小秋');
assert.deepEqual(implicit.unassigned,['性别：女','年龄：25']);
assert.equal(implicit.groups.education[0].org,'东城大学');
assert.equal(implicit.groups.experience[0].position,'产品经理');
assert(implicit.warnings.some(s=>s.includes('小标题')));
const labeled=parseResume('Alex Smith\nTarget Role: Designer\nCity: London\nExperience\nCompany: Example Inc.\nJob title: Product Designer\nLocation: New York\nDate: 2020 to Present\n• Designed a web app.');
assert.equal(labeled.contact.city,'London');
assert.equal(labeled.contact.target,'Designer');
assert.deepEqual(labeled.groups.experience,[{org:'Example Inc.',position:'Product Designer',dates:'2020 to Present',details:'Location: New York\n• Designed a web app.'}]);
const extra=parseResume('a@example.org | b@example.org | 202303-202406\n2024.01.11\n2020 - 2024\n2023-01 - 2024-03');
assert.equal(extra.contact.phone,'');
assert.equal(extra.contact.email,'a@example.org');
assert(extra.unassigned.includes('b@example.org'));
assert.equal(parseResume('x'.repeat(30000)).unassigned[0].length,30000);
assert(parseResume('工作经历\n'+'2019\n'.repeat(5900)).groups.experience.length<=75);
assert.deepEqual(parseResume('').warnings,[]);

// Export each template, run the real readers and compare the rebuilt document,
// including the organization, job, dates and description of each job.
const require=createRequire(import.meta.url);
const {window}=new (require('jsdom').JSDOM)();
const {DOMMatrix,ImageData,Path2D,createCanvas}=require('@napi-rs/canvas');
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D,DOMParser:window.DOMParser});
globalThis.document={
  baseURI:new URL('../index.html',import.meta.url).href,
  getElementById:id=>id==='pdf-tables'?{textContent:readFileSync(new URL('../vendor/pdfjs/tables.json',import.meta.url),'utf8')}:null,
  createElement(tag){assert.equal(tag,'canvas');return createCanvas(1,1);}
};
globalThis.fetch=()=>{throw Error('Unexpected network request')};
const ctx=createCanvas(1,1).getContext('2d');
const measure=(s,size,bold,font)=>{
  ctx.font=(bold?'700 ':'400 ')+size+'px '+font;
  return ctx.measureText(s).width;
};
for(const lang of ['zh','en']){
  for(const [template] of resumeData.templates){
    const model=resumeData.example(template,lang);
    const pages=resumeLayout(model,measure);
    const docx=await parseDocx(resumeWord(model).buffer);
    const pdf=await parsePdf((await resumePdf(pages)).buffer);
    for(const from of [docx,pdf]){
      const result=parseResume(from.text);
      assert.deepEqual(result.warnings,[],template+' '+lang);
      const restored=resumeData.normalize({...result,template});
      assert.deepEqual(resumeData.model(restored),model,template+' '+lang+' '+(from===docx?'DOCX':'PDF'));
    }
  }
}
window.close();
console.log('Structured imports passed. Text, labeled tables, dates and contacts, plus '+(resumeData.templates.length*4)+' Chinese and English DOCX/PDF round trips.');

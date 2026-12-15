// Node 24 + @napi-rs/canvas。进程内构造文件，无外部请求。
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {parsePdf} from '../modules/pdf.js';
import {resumePdf} from '../modules/resumePdf.js';
const {DOMMatrix, ImageData, Path2D, createCanvas} = createRequire(import.meta.url)('@napi-rs/canvas');
Object.assign(globalThis,{DOMMatrix,ImageData,Path2D});
globalThis.document={
  createElement:tag=>{assert.equal(tag,'canvas');return createCanvas(1,1);},
  baseURI:new URL('../index.html',import.meta.url).href,
  getElementById:id=>id==='pdf-tables'?{textContent:readFileSync(new URL('../vendor/pdfjs/tables.json',import.meta.url),'utf8')}:null
};
globalThis.fetch=()=>{throw new Error('Network request not allowed')};
function sample(pages) {
  const objects=['<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids ['+pages.map((_,i)=>(4+i*2)+' 0 R').join(' ')+'] /Count '+pages.length+' >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  for(const line of pages) {
    const stream=Array.isArray(line)?line.map(([x,y,text])=>'BT /F1 12 Tf '+x+' '+y+' Td ('+text+') Tj ET').join('\n'):
      line?'BT /F1 12 Tf 50 700 Td ('+line+') Tj ET':'';
    objects.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents '+(objects.length+2)+' 0 R >>',
      '<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream');
  }
  let output='%PDF-1.4\n',offsets='0000000000 65535 f \n';
  for(const [i,obj] of objects.entries()) {
    offsets+=String(output.length).padStart(10,'0')+' 00000 n \n';
    output+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';
  }
  const n=objects.length+1;
  return new TextEncoder().encode(output+'xref\n0 '+n+'\n'+offsets+'trailer\n<< /Size '+n+' /Root 1 0 R >>\nstartxref\n'+output.length+'\n%%EOF').buffer;
}
const pdf=await parsePdf(sample(['Target role: Data Analyst','Skills: SQL and Python for monthly reports']));
assert.equal(pdf.pages,2);
assert.equal(pdf.text,'Target role: Data Analyst\n\nSkills: SQL and Python for monthly reports');
assert.equal(pdf.warning,'');
// Deliberately emit all of the dates first, then the body in reverse order.
// Dates should stay with their respective companies, even with two entries.
const aligned=await parsePdf(sample([[
  [430,690,'2024 - Present'],[430,600,'2022 - 2024'],
  [47,600,'Pine Ltd'],[47,641,'- Automated reporting.'],
  [57,659,'and reduced errors by 12%.'],[47,674,'- Created dashboards'],
  [47,710,'Work Experience'],[47,690,'West Group'],[47.3,690,'West Group']
]]));
assert.equal(aligned.text,'Work Experience\nWest Group\t2024 - Present\n- Created dashboards and reduced errors by 12%.\n- Automated reporting.\nPine Ltd\t2022 - 2024');
assert.equal(aligned.rowText,undefined);
// A left sidebar and a main column, dates within the main column,
// a name above and a different layout on page two.
const multi=await parsePdf(sample([[
  [265,717,'Work Experience'],[48,717,'Skills'],[265,697,'Acme Inc'],[48,697,'SQL, Python'],
  [466,697,'2021 - 2025'],[47,677,'Tableau'],[265,678,'- Delivered 4 releases.'],
  [280,760,'Alex Johnson'],[48,659,'Languages'],[48,638,'English, French'],
  [265,654,'Education'],[265,633,'Oak University'],[275,40,'Page 1 of 2']
],'References available on request.']));
assert.match(multi.warning,/双栏/);
assert.equal(multi.text,'Alex Johnson\nSkills\nSQL, Python\nTableau\nLanguages\nEnglish, French\nWork Experience\nAcme Inc\t2021 - 2025\n- Delivered 4 releases.\nEducation\nOak University\n\nReferences available on request.');
assert(multi.rowText.includes('Skills\tWork Experience\nSQL, Python\tAcme Inc\t2021 - 2025'));
assert(multi.rowText.endsWith('\n\nReferences available on request.'));
const table=await parsePdf(sample([[
  [45,710,'Work Experience'],[45,690,'Alpha'],[387,690,'2020 - 2021'],
  [45,670,'Beta'],[387,670,'2021 - 2022'],[45,650,'Gamma'],[387,650,'2022 - 2023']
]]));
assert.equal(table.text,'Work Experience\nAlpha\t2020 - 2021\nBeta\t2021 - 2022\nGamma\t2022 - 2023');
assert.equal(table.rowText,undefined);
const centered=await parsePdf(sample([[
  [45,750,'A report on projects and deliverables.'],[265,720,'Education'],[45,705,'Pine College'],[470,705,'2016 - 2019'],
  [265,665,'Experience'],[45,650,'North Ltd'],[470,650,'2020 - 2024']
]]));
assert.equal(centered.text,'A report on projects and deliverables.\nEducation\nPine College\t2016 - 2019\nExperience\nNorth Ltd\t2020 - 2024');
assert.equal(centered.rowText,undefined);
const chinese=await resumePdf([[
  [45,64,'林安'],[45,102,'专 业 技 能'],[223,102,'工 作 经 历'],
  [45,120,'Excel、SQL'],[223,120,'北海科技'],[427,120,'2022.07 – 至今'],
  [46,137,'英语'],[224,137,'• 改进工单流转与交接流程，'],[234,153,'减少重复确认。']
].map(([x,y,text])=>({x,y,text,type:'text',color:'#000000',font:'Arial',size:11}))]);
const zh=await parsePdf(chinese.buffer);
assert.equal(zh.text,'林安\n专业技能\nExcel、SQL\n英语\n工作经历\n北海科技\t2022.07 – 至今\n• 改进工单流转与交接流程，减少重复确认。');
assert(zh.rowText.includes('专业技能\t工作经历'));
const mixed=await parsePdf(sample(['','Example University']));
assert.match(mixed.warning,/第 1 页/);
await assert.rejects(parsePdf(sample([''])),/扫描件/);
await assert.rejects(parsePdf(sample(Array(31).fill('Test'))),/超过 30 页/);
await assert.rejects(parsePdf(new ArrayBuffer(4)),/无法识别 PDF/);
console.log('PDF local text, Chinese and English columns, dates, wraps, page counts, empty pages, invalid and oversize documents passed.');

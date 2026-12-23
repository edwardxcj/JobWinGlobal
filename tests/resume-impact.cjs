// Exercise the job card and résumé dialog on a release build. Replace only
// listing data, login and job-detail responses with local synthetic fixtures.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {resolve}=require('node:path');
const {JSDOM}=require('jsdom');
const {createCanvas,DOMMatrix,ImageData,Path2D}=require('@napi-rs/canvas');
const duties=[
  '• 每周整理部门会议纪要。',
  '• 使用 SQL 进行销售数据分析，核对 18 份销售报表。',
  '• 处理 35 次客户投诉，跟进售后退款。'
].join('\n');
const dataJD='使用 SQL 编制销售报表，分析业务数据。要求掌握 Python。';
const serviceJD='负责客户服务、处理客户投诉及售后退款。要求掌握 Salesforce。';
const postId='2109837871568564224';
const secondId='2109837871568564225';
const listings=JSON.stringify([[postId,'数据分析师','深圳，中国大陆','2026-01-02','',''],
  [secondId,'客服专员','深圳，中国大陆','2026-01-01','','']]);
const html=fs.readFileSync(process.argv[2]||'dist/index.html','utf8')
  .replace(/(<script [^>]*id="data-(?:companies|regional)"[^>]*>)[\s\S]*?(<\/script>)/g,'$1{"boards":[],"titles":{}}$2')
  .replace(/(<script [^>]*id="data-positions"[^>]*>)[\s\S]*?(<\/script>)/,'$1{"groups":{},"asOf":""}$2')
  .replace(/(<script [^>]*id="data-tencent"[^>]*>)[\s\S]*?(<\/script>)/,'$1'+listings+'$2');
const compact=s=>s.replace(/[\s•·]/g,'');
const core=s=>compact(s).replace(/\p{P}/gu,'');
const pause=()=>new Promise(ok=>setTimeout(ok,20));

async function run(){
  const {resumeData}=await import('../modules/resumeData.js');
  const {parsePdf}=await import('../modules/pdf.js');
  // The exported PDF text layer is read back by the vendored PDF.js.
  Object.assign(globalThis,{DOMMatrix,ImageData,Path2D,document:{
    baseURI:pathToFileURL(resolve(__dirname,'../index.html')).href,
    getElementById:id=>id==='pdf-tables'?{textContent:fs.readFileSync(resolve(__dirname,'../vendor/pdfjs/tables.json'),'utf8')}:null,
    createElement:()=>createCanvas(1,1)
  }});
  const original=resumeData.normalize({id:'source',title:'原始简历',updated:1,
    contact:{name:'林晨',target:'业务专员'},
    groups:{experience:[{org:'青山科技',position:'业务专员',dates:'2022 – 2025',details:duties}]}});
  const errors=[],requests=[],previews=[];
  let account={version:2,items:[original],activeId:original.id},rev=0,file;
  const {window:w}=new JSDOM(html,{runScripts:'dangerously',url:'https://www.jobwinglobal.com/#recruitment',
    pretendToBeVisual:true,beforeParse(w){
      w.localStorage.setItem('jw-ui-language', 'zh-CN');
      w.confirm=()=>true;
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      w.addEventListener('error',e=>errors.push(e.error));
      Object.assign(w,{TextDecoder,TextEncoder,Blob,Response,DecompressionStream,CanvasRenderingContext2D:function(){}});
      w.HTMLCanvasElement.prototype.getContext=function(){return (this.canvas??=createCanvas(this.width,this.height)).getContext('2d');};
      w.HTMLCanvasElement.prototype.toBlob=function(...args){this.canvas.toBlob(...args);};
      w.URL.createObjectURL=blob=>{file=blob;return 'blob:test';};
      w.URL.revokeObjectURL=()=>{};
      const activate=w.HTMLAnchorElement.prototype.click;
      w.HTMLAnchorElement.prototype.click=function(){if(!this.download)activate.call(this);};
      w.fetch=async(url,opts={})=>{
        if(url==='/api/me')return Response.json({owner:'tester',configured:true,verified:true,rev,data:{resumeDraft:account}});
        if(url==='/api/save'){
          const body=JSON.parse(opts.body);
          assert.equal(body.key,'resumeDraft');
          assert.equal(body.rev,rev);
          account=body.value;
          return Response.json({rev:++rev});
        }
        requests.push([url,opts.body]);
        const id=url.split('/').at(-1);
        assert([postId,secondId].includes(id));
        return Response.json({token:'tencent',id,description:dataJD});
      };
    }});
  const q=s=>w.document.querySelector(s);
  const click=s=>{const el=q(s);assert(el&&!el.disabled,s);el.click();};
  const fill=(s,value)=>{const el=q(s);el.value=value;el.dispatchEvent(new w.Event('input',{bubbles:true}));};
  async function until(fn){
    for(let i=0;i<200;i++){
      if(errors.length)throw errors[0];
      if(fn())return;
      await pause();
    }
    throw Error('Timeout '+fn+' '+q('.rc-message')?.textContent+' '+q('.rp-footer')?.textContent);
  }
  async function exportText(kind){
    file=null;
    click('#jw-resume-'+kind);
    await until(()=>file);
    const bytes=await file.arrayBuffer();
    if(kind==='pdf')return (await parsePdf(bytes)).text;
    // The built-in Word exporter uses ZIP store mode, so recover the text
    // runs from the actual generated word/document.xml without a ZIP decoder.
    return Array.from(Buffer.from(bytes).toString('utf8').matchAll(/<w:t [^>]*>([^<]*)<\/w:t>/g),m=>m[1]).join('');
  }
  async function tailor(target,jd){
    assert.equal(q('#jw-resume-fact-experience').value,duties);
    click('.rc-tailor');
    await until(()=>q('.rp-jd'));
    assert.equal(q('.rp-target').value,target);
    assert.equal(q('.rp-jd').value,dataJD);
    if(jd)fill('.rp-jd',jd);
    previews.push(Array.from(w.document.querySelectorAll('.rp-preview .rp-excerpt'),el=>compact(el.textContent)));
    assert.match(q('.rp-basis').textContent,jd?/将第 3 条移到第 1 条/:/将第 2 条移到第 1 条/);
    if(jd){
      // Revert the sole edit. Changing just the job title can't justify a
      // new version. Reapplying the same suggestion should restore saving.
      const editor='.rp-card textarea';
      const proposal=q(editor).value;
      fill(editor,duties);
      assert(q('.rp-footer .rc-primary').disabled);
      assert(q('.rp-preview.rp-none'));
      fill(editor,proposal);
    }
    const consent=q('.rp-footer .ra-agree');
    if(consent&&!consent.hidden)consent.querySelector('input').click();
    const n=rev;
    click('.rp-footer .rc-primary');
    await until(()=>rev===n+1&&!q('dialog[open]')&&!q('.rc-center[aria-busy]'));
    const copy=account.items.find(d=>d.id===account.activeId);
    assert.notEqual(copy.id,original.id);
    assert.deepEqual(account.items.find(d=>d.id===original.id),original);
    assert.equal(copy.contact.target,target);
    assert.doesNotMatch(JSON.stringify(copy),/Python|Salesforce/);
    const work=copy.groups.experience[0].details;
    assert.equal(q('#jw-resume-fact-experience').value,work);
    assert.equal(q('#jw-resume-fact-summary').value,copy.groups.summary[0].details);
    const body=[copy.groups.summary[0].details,work].filter(Boolean).join('\n');
    for(const text of [q('.rc-sheet').textContent,await exportText('word'),await exportText('pdf')]){
      // PDF text extraction can place the date column between two lines.
      let offset=0;
      for(const line of work.split('\n').map(compact)){
        const index=compact(text).indexOf(line,offset);
        assert(index>=offset,'Saved responsibilities and order must match export: '+line);
        offset=index+line.length;
      }
      assert(compact(text).includes(compact(copy.groups.summary[0].details)),'Export must include saved profile');
      assert.doesNotMatch(text,/Python|Salesforce/);
    }
    assert.deepEqual(work.match(/\d+/g)?.sort(),['18','35']);
    assert.match(work,/SQL/);
    assert.match(work,/客户投诉/);
    return body;
  }
  try{
    await until(()=>q('.live-row .jw-tailor'));
    click('.live-row .jw-tailor[aria-label$="数据分析师"]');
    await until(()=>q('.rc-tailor')&&requests.length);
    const analysis=await tailor('数据分析师');
    click('.rc-top .rc-btn');
    click('.rc-listitem:last-of-type .rc-actions button:first-child');
    click('.rc-browse');
    await until(()=>q('.live-row .jw-tailor'));
    click('.live-row .jw-tailor[aria-label$="客服专员"]');
    await until(()=>q('.rc-tailor')&&requests.length===2);
    const support=await tailor('客服专员',serviceJD);
    assert.deepEqual(requests,[postId,secondId].map(id=>['/jobs/description/tencent/'+id,undefined]));
    assert.deepEqual(errors,[]);
    assert.equal(account.items.length,3);
    // Ignore changed titles, labels, whitespace and bullet punctuation.
    // The body itself must change and foreground facts relevant to each JD.
    assert.notEqual(core(analysis),core(duties),'Data-role body still identical to source');
    assert.notEqual(core(support),core(duties),'Service-role body still identical to source');
    assert.notEqual(core(analysis),core(support),'Both roles still get identical body text');
    // The same original contains one wordy clause. Reordering alone
    // must not count as a rewrite of this sentence.
    for(const text of [analysis,support]){
      assert.match(compact(text),/SQL分析销售数据，核对18份销售报表/);
      assert.match(compact(text),/处理35次客户投诉，跟进售后退款/);
    }
    assert(analysis.indexOf('SQL')<analysis.indexOf('客户投诉'),analysis);
    assert(support.indexOf('客户投诉')<support.indexOf('SQL'),support);
    for(const [before,after] of previews){
      assert.equal(before,compact(duties));
      assert.match(after,/会议纪要/);
      assert.match(after,/35次客户投诉/);
      assert.match(after,/SQL分析销售数据/);
    }
    assert.match(previews[0][1],/^使用SQL分析销售数据/);
    assert.match(previews[1][1],/^处理35次客户投诉/);
    console.log('One original, two distinct job-specific bodies, protected facts and matching saved, preview, Word and PDF text passed.');
  }finally{w.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});

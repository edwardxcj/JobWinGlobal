// Run the built page and actual route together. The employer, session,
// storage and all network traffic are replaced with in-memory fixtures.
const assert=require('node:assert/strict');
const {JSDOM}=require('jsdom');
const {createCanvas}=require('@napi-rs/canvas');
const html=require('node:fs').readFileSync(process.argv[2]||'dist/index.html','utf8');
const {groups}=require('../data/positions.json');
const site='https://www.jobwinglobal.com';
const data={resumeDraft:{version:2,activeId:'a',items:[
  {id:'a',title:'Analytics CV',contact:{target:'Data Analyst',name:'Test A',email:'qa@example.org'},
    groups:{experience:[{position:'Data Analyst',details:'SQL and Excel'}],summary:[{details:'I build reports.'}]}}
]}};
const field=(name,label,type='input_text',values=[])=>({label,required:true,fields:[{name,type,values}]});
const questions=[field('first_name','First name'),field('last_name','Last name'),field('email','Email'),
  field('resume','Resume','input_file'),field('question_123','Available in June?','multi_value_single_select',
    [{label:'Yes',value:1},{label:'No',value:0}])];
const previousFetch=global.fetch,errors=[],calls=[],sent=[],cache=new Map();
let enabled=false,rev=0;
async function run(){
  global.fetch=async(url,opts={})=>{
    const match=/^https:\/\/boards-api\.greenhouse\.io\/v1\/boards\/([\w-]+)\/jobs\/(\d+)(?:\?questions=true)?$/.exec(url);
    if(!match){errors.push(Error('Unexpected upstream'));throw errors.at(-1);}
    if(opts.method==='POST'){
      sent.push(JSON.parse(opts.body));
      return Response.json({message:'Thank you for applying!'});
    }
    const [,board,id]=match;
    const row=groups[board].find(item=>String(item[0])===id);
    return Response.json({id,title:row[1],company_name:'Example employer',questions,internal_job_id:123});
  };
  const {applicationHandler}=await import('../netlify/functions/job-application.mjs');
  const handler=applicationHandler({
    secret:()=>enabled?'local-test-credential':'',
    identify:async()=>({owner:'test',records:data.applications||[]}),
    markers:()=>({
      set:async(k,v)=>{if(cache.has(k))return {modified:false};cache.set(k,v);return {modified:true};},
      setJSON:async(k,v)=>cache.set(k,v),get:async k=>cache.get(k),
    }),
  });
  const {window:w}=new JSDOM(html,{url:site+'/#recruitment/matches',runScripts:'dangerously',
    pretendToBeVisual:true,beforeParse(w){
      Object.assign(w,{Blob,Response,TextEncoder,TextDecoder,DecompressionStream,CanvasRenderingContext2D:function(){}});
      w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
      w.confirm=()=>true;
      w.HTMLCanvasElement.prototype.getContext=function(){return (this.canvas??=createCanvas(this.width,this.height)).getContext('2d');};
      w.HTMLCanvasElement.prototype.toBlob=function(...args){this.canvas.toBlob(...args);};
      w.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
      w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new w.Event('close'));};
      w.addEventListener('error',e=>errors.push(e.error));
      w.fetch=async(path,opts={})=>{
        if(path==='/api/me')return Response.json({owner:'test',configured:true,verified:true,rev,data});
        if(path==='/api/save'){
          const change=JSON.parse(opts.body);
          data[change.key]=change.value;
          return Response.json({rev:++rev});
        }
        if(path.startsWith('/jobs/apply/')){
          calls.push([path,opts.method,opts.credentials]);
          const response=await handler(new Request(site+path,{method:opts.method,body:opts.body,
            headers:opts.method==='POST'?{...opts.headers,origin:site,cookie:'local=fixture'}:{}}));
          if(!response.ok)errors.push(Error('Unexpected response '+await response.clone().text()));
          return response;
        }
        return new Response('',{status:404});
      };
    }});
  const q=s=>w.document.querySelector(s);
  function click(s){const el=q(s);assert(el&&!el.disabled,s);el.click();}
  async function wait(check){
    for(let i=0;i<250;i++){
      if(errors.length)throw errors[0];
      if(check())return;
      await new Promise(done=>setTimeout(done,25));
    }
    throw Error('Timeout '+check+' '+q('.ats-area')?.textContent+' '+q('.qa-footer')?.textContent);
  }
  try{
    await wait(()=>q('.qa-card .qa-launch'));
    const card=Array.from(w.document.querySelectorAll('.qa-card')).find(c=>/greenhouse\.io|gh_jid=/.test(c.querySelector('.qa-link').href))||q('.qa-card');
    const launch=()=>card.querySelector('.qa-launch').click();
    launch();
    await wait(()=>q('.ats-overview'));
    assert(!q('.ats-start'));assert(q('.qa-out'));
    assert.match(q('.ats-overview').textContent,/Available in June/);
    assert.deepEqual(calls[0].slice(1),['GET','omit']);
    click('.qa-close');
    enabled=true;
    launch();
    await wait(()=>q('.ats-start'));
    click('.ats-start');
    const control=name=>q('.ats-form [name='+name+']');
    assert.equal(control('email').value,'qa@example.org');
    assert.equal(control('question_123').value,'');
    control('first_name').value='Test';
    control('last_name').value='Applicant';
    click('.qa-footer .qa-primary');
    assert(!q('.ats-submit'));
    control('question_123').value='0';
    click('.qa-footer .qa-primary');
    await wait(()=>q('.ats-submit'));
    assert.match(q('.ats-review').textContent,/No/);
    assert.equal(sent.length,0);assert(!data.applications);
    const submit=q('.ats-submit');submit.click();submit.click();
    await wait(()=>q('.ats-success')&&data.applications?.length);
    assert.equal(sent.length,1);
    assert.equal(sent[0].question_123,0);
    assert.equal(Buffer.from(sent[0].resume_content,'base64').subarray(0,8).toString(),'%PDF-1.4');
    assert.equal(data.applications.length,1);
    assert.equal(data.applications[0].status,'已申请');
    assert.equal(data.applications[0].resumeId,'a');
    assert(!JSON.stringify(data).includes('question_123'));
    assert.deepEqual(errors,[]);
    console.log('Passed official form preview, required answers, PDF review, explicit submission and single accepted record. Synthetic data only.');
  }finally{w.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(()=>{global.fetch=previousFetch;});

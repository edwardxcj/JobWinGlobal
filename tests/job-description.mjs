import assert from 'node:assert/strict';
import {jobDescription} from '../modules/jobDescription.js';
import {jobBoards} from '../modules/live.js';
import handler,{config} from '../netlify/functions/job-description.mjs';
import regional from '../data/regional.json' with {type:'json'};

const original=globalThis.fetch;
const requests=[];
const privateValue='never-send-this@example.com';
const caller=(token,id)=>({token,id:token+'-'+id,company:privateValue,title:privateValue,url:'https://example.invalid/',text:privateValue});
const gh=caller('wolt','31672');
const tx=caller('tencent','2109837871568564224');
const external=(url,options)=>{
  requests.push(url);
  assert(!url.includes(privateValue));
  assert(!url.includes('example.invalid'));
  assert.equal(options.referrerPolicy,'no-referrer');
  assert.equal(options.credentials,'omit');
  assert.equal(options.redirect,'error');
  assert(!options.headers);
  assert(!String(options.body).includes(privateValue));
};
function request(token,id,method='GET'){
  return handler({method,url:'https://example.invalid/employer?x='+privateValue},{params:{token,id}});
}
try{
  globalThis.fetch=async(url,options)=>{
    external(url,options);
    return Response.json({id:31672,content:'&lt;div&gt;开发 &amp;amp; 分析 &#x4E2D;&#25991;&lt;/div&gt;'+
      '<script src="https://example.invalid/">ignored</script><style>invisible</style>'+
      '<img src="https://example.invalid/"><li>SQL&nbsp; / Python</li><p>4 &lt; 5</p>'});
  };
  assert.equal(await jobDescription({description:'<p>公务员岗位</p>经济学'}),'公务员岗位\n经济学');
  for(const job of [undefined,{},caller('constructor','31672'),caller('wolt','../account'),
    caller('wolt','0'),caller('wolt','31672?x=y'),caller('tencent','1234'),
    {token:'wolt',id:'gitlab-31672'},caller('rncss','a/b?x'),caller('alibaba','31672')]){
    assert.equal(await jobDescription(job),'');
  }
  assert.equal(requests.length,0);
  for(const {token} of jobBoards){
    if(token==='tencent')continue;
    assert.equal(await jobDescription(caller(token,'31672')),'开发 & 分析 中文\nSQL / Python\n4 < 5');
    assert.equal(requests.at(-1),'https://boards-api.greenhouse.io/v1/boards/'+token+'/jobs/31672');
  }
  for(const extra of [{id:27},{content:null},{closed:true},{internal_job_id:null},{active:false},
    {application_deadline:'2020-01-02'},{content:'a'.repeat(500001)}]){
    globalThis.fetch=async()=>Response.json({id:31672,content:'never show',...extra});
    assert.equal(await jobDescription(gh),'');
  }
  globalThis.fetch=async()=>Response.json({id:31672,content:'<p>项目工程师</p>'});
  assert.equal(await jobDescription({...gh,title:'项目工程师'}),'');
  globalThis.fetch=async()=>new Response('not JSON');
  assert.equal(await jobDescription(gh),'');
  globalThis.fetch=async()=>{throw Error('Offline')};
  assert.equal(await jobDescription(gh),'');
  const controller=new AbortController();
  let count=0;
  globalThis.fetch=async(url,options)=>{
    count++;
    return new Promise((resolve,reject)=>options.signal.addEventListener('abort',()=>reject(Error('aborted'))));
  };
  const aborted=jobDescription(gh,controller.signal);
  controller.abort();
  assert.equal(await aborted,'');
  assert.equal(await jobDescription(gh,controller.signal),'');
  assert.equal(count,1);
  assert.equal(config.path,'/jobs/description/:token/:id');
  requests.length=0;
  globalThis.fetch=async(url,options)=>{
    external(url,options);
    if(url.startsWith('/jobs/description/')){
      const [token,id]=url.split('/').slice(-2);
      return request(token,id);
    }
    assert.equal(url,'https://careers.tencent.com/tencentcareer/api/post/ByPostId?postId=2109837871568564224&language=zh-cn');
    return Response.json({Code:200,Data:{PostId:'2109837871568564224',IsValid:true,
      Responsibility:'<p>开发项目</p>',Requirement:'SQL',Other:privateValue}});
  };
  assert.equal(await jobDescription(tx),'岗位职责\n开发项目\n任职要求\nSQL');
  assert.equal(requests.length,2);
  for(const [token,id,method] of [['tencent','2109837871568564224','POST'],['rncss','invalidref'],
    ['tencent','invalidref'],['__proto__','constructor'],['rmevecampus','a'.repeat(24)]]){
    assert.equal((await request(token,id,method)).status,404);
  }
  assert.equal(requests.length,2);
  for(const prefix of ['rncss','rm','rb']){
    const b=regional.boards.find(b=>b.token.startsWith(prefix)&&b.rows.some(row=>!row[6]));
    const id=b.rows.find(row=>!row[6])[0];
    globalThis.fetch=async(url,opts)=>{
      external(url,opts);
      if(url.startsWith('/jobs/description/'))return request(b.token,id);
      if(prefix==='rm'){
        assert.equal(opts.method,'POST');
        assert.equal(opts.body.get('postId'),id);
        assert.match(url,/^https:\/\/(?:wecruit|faw-zhaopin)\.hotjob\.cn\/wecruit\/positionInfo\/listPositionDetail\/SU[a-f0-9]{24}$/);
        return Response.json({data:{postId:id,canDelivery:true,showDeliverButton:1,
          workContent:'库存管理',serviceCondition:'Excel'}});
      }
      assert.equal(url,b.template.replace('{id}',id));
      if(prefix==='rb')return new Response('<p>工作职责：库存管理</p>任职资格：Excel<a href="/Portal/Resume/ResumeItem?jid='+id+'">现在申请</a>');
      return new Response('<div class="jobdetail-box"><pre class="mainContent mainContent">库存管理<br/>Excel</pre></div>'+
        '<input name="jobId" type="hidden" value="'+id+'" />投递简历');
    };
    const description=await jobDescription(caller(b.token,id));
    assert.match(description,/库存管理[\s\S]+Excel/);
    assert.doesNotMatch(description,/投递简历|申请|<|>/);
    if(prefix==='rncss'){
      globalThis.fetch=async url=>url.startsWith('/jobs/description/')?request(b.token,id):
        new Response('<li id="jobName">项目工程师</li><ul class="salary clearfix"><li><span>本科及以上</span></li></ul>'+
          '<div class="major" title="机械类">机械类</div><div class="jobdetail-box"><div class="mainContent mainContent-geshi">项目工程师</div></div>'+
          '<input name="jobId" type="hidden" value="'+id+'" />投递简历');
      assert.equal(await jobDescription(caller(b.token,id)),'学历要求 · 本科及以上\n专业要求 · 机械类');
    }
  }
}finally{
  globalThis.fetch=original;
}
console.log('Job description tests passed Greenhouse, Tencent, three regional feeds, offline fallback, abort and request isolation.');

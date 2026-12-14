// Query the same published jobs and filters as the JD social recruitment directory.
const base='https://zhaopin.jd.com/web/';
const empty={workCityJson:'[]',jobTypeJson:'[]',jobSearch:'',depTypeJson:'[]'};
async function query(action,parameters={}){
 const res=await fetch(base+'job/'+action,{method:'POST',body:new URLSearchParams({...empty,...parameters}),signal:AbortSignal.timeout(13000)});
 if(!res.ok)throw Error('京东招聘暂时无法访问');
 return res.json();
}
export async function jd(){
 const n=Number(await query('job_count'));
 if(!Number.isSafeInteger(n)||n<=0||n>5000)throw Error('京东职位总数异常');
 const batches=[];
 let next=1;
 async function worker(){
   while(next<=Math.ceil(n/100)){
     const pageIndex=next++;
     const page=await query('job_list',{pageIndex,pageSize:100});
     if(!Array.isArray(page)||!page.length)throw Error('京东职位分页不完整');
     batches[pageIndex-1]=page;
   }
 }
 await Promise.all([worker(),worker(),worker()]);
 const known=new Map();
 for(const job of batches.flat()){
   const id=String(job.requirementId);
   const title=job.positionNameOpen?.trim(),city=job.workCity?.trim();
   if(!/^\d+$/.test(id)||!title||!city||city==='--')continue;
   const location=/^(?:北京|上海|广东|北京市|天津市|重庆市|上海市|内蒙古自治区|广西壮族自治区|西藏自治区|宁夏回族自治区|新疆维吾尔自治区|[一-龥]{2,3}省)$/.test(city)&&city!=='台湾省'?city+'，中国大陆':city;
   known.set(id,[id,title,location,/^\d{4}-\d{2}-\d{2}$/.test(job.formatPublishTime)?job.formatPublishTime:'','','']);
 }
 if(!known.size)throw Error('未取得京东岗位');
 return {token:'jdcn',name:'京东',url:base+'job/job_info_list/3',template:base+'job-info-detail?requementId={id}',rows:[...known.values()]};
}
export async function collect(token){
 return !token||token==='jdcn'?[await jd()]:[];
}

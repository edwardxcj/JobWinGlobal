// Only public postings from the existing Tencent directory and the checked-in
// regional catalogue. Never forward a client-provided URL, cookies or headers.
import regional from '../../data/regional.json' with {type:'json'};

export const config={path:'/jobs/description/:token/:id'};
const boards=new Map(regional.boards.filter(b=>/^r(?:b|m|ncss)/.test(b.token)).map(b=>[b.token,b]));

async function get(url,options={}){
  const response=await fetch(url,{...options,signal:AbortSignal.timeout(3800),redirect:'error',credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok||Number(response.headers.get('content-length'))>1000000)throw Error();
  return response;
}
function fields(duties,requirements){
  return [duties,requirements].map((v,i)=>typeof v==='string'&&v.trim()?['岗位职责','任职要求'][i]+'\n'+v.trim():'')
    .filter(Boolean).join('\n');
}
async function tencent(id){
  const response=await get('https://careers.tencent.com/tencentcareer/api/post/ByPostId?postId='+id+'&language=zh-cn');
  const {Code,Data}=await response.json();
  if(Code===200&&Data?.PostId===id&&Data.IsValid!==false)return fields(Data.Responsibility,Data.Requirement);
}
async function regionalJob(board,id){
  if(board.token==='rncss'){
    const html=await (await get('https://www.ncss.cn/student/jobs/'+id+'/detail.html')).text();
    if(!html.includes('name="jobId" type="hidden" value="'+id+'"')||!html.includes('投递简历'))return;
    const content=html.match(/<div class="jobdetail-box">\s*<(pre|div) class="mainContent [^"]*">([\s\S]*?)<\/\1>\s*<\/div>/)?.[2];
    // Some listings put only the job title in the description box and
    // publish actual eligibility criteria separately in the summary.
    const title=html.match(/<li\b[^>]*\bid="jobName"[^>]*>([^<]{1,300})<\/li>/i)?.[1]?.trim();
    const label=content?.replace(/<[^<>]*>/g,' ').trim();
    const duties=label&&label!==title?content:'';
    const salary=html.match(/<ul class="salary clearfix">([\s\S]*?)<\/ul>/)?.[1]||'';
    const degree=salary.match(/<span>\s*((?:博士|硕士|研究生|本科|大专|专科|中专|高中|高职|学历不限)[^<\n]{0,22})\s*<\/span>/)?.[1]?.trim();
    const major=html.match(/<div class="major"[^>]*>([^<>]{1,400})<\/div>/)?.[1]?.trim();
    return [duties,degree?'学历要求 · '+degree:'',major?'专业要求 · '+major:''].filter(Boolean).join('\n');
  }
  const hotjob=board.template.match(/^https:\/\/(wecruit|faw-zhaopin)\.hotjob\.cn\/(SU[a-f0-9]{24})\/pb\/posDetail\.html\?postId=\{id\}&postType=(campus|society)$/);
  if(hotjob){
    const [,portal,suite,kind]=hotjob;
    const recruitType=kind==='campus'?'1':'2';
    const response=await get('https://'+portal+'.hotjob.cn/wecruit/positionInfo/listPositionDetail/'+suite,
      {method:'POST',body:new URLSearchParams({postId:id,recruitType})});
    const {data}=await response.json();
    if(data?.postId===id&&data.canDelivery&&data.showDeliverButton)return fields(data.workContent,data.serviceCondition);
  }
  if(/^https:\/\/[a-z0-9-]+\.zhiye\.com\/(?:job_show\/|zpdetail\/|xiangqing2?\?jobId=)\{id\}$/.test(board.template)){
    const html=await (await get(board.template.replace('{id}',id))).text();
    if(!new RegExp('/Portal/Resume/ResumeItem\\?jid='+id+'(?=[&"])').test(html)||/已停止招聘|已截止|已过期|职位已关闭|职位已失效|已下线|暂停招聘/.test(html))return;
    const text=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,'').replace(/<[^<>]*>/g,'\n');
    return text.match(/(?:工作|岗位)职责[：:][\s\S]*?(?=现在申请|立即申请|申请职位|立即投递)/)?.[0];
  }
}
export default async function description(request,context){
  const {token,id}=context.params;
  const missing=()=>Response.json({error:'暂无岗位描述'},{status:404,headers:{'Netlify-CDN-Cache-Control':'public, s-maxage=60'}});
  if(request.method!=='GET'||typeof id!=='string'||!/^[a-zA-Z0-9_-]{6,70}$/.test(id))return missing();
  const isTencent=token==='tencent'&&/^\d{15,22}$/.test(id);
  const board=boards.get(token);
  if(!isTencent&&!board?.rows.some(r=>r[0]===id&&(!r[6]||Date.parse(r[6])>Date.now())))return missing();
  try{
    const text=isTencent?await tencent(id):await regionalJob(board,id);
    if(!text?.trim()||text.length>100000)return missing();
    return Response.json({token,id,description:text.trim()},{headers:{
      'Netlify-CDN-Cache-Control':'public, s-maxage=1800, stale-while-revalidate=3600',
      'Cache-Control':'public, max-age=120','X-Content-Type-Options':'nosniff',
    }});
  }catch{
    return Response.json({error:'职位详情暂时无法加载'},{status:503,headers:{'Netlify-CDN-Cache-Control':'public, s-maxage=60'}});
  }
}

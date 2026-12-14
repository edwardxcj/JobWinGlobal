// Offline refresh for public company career pages hosted by Beisen.
// One token per recruitment channel. Check the individual job form and location
// as some listing pages truncate locations or retain expired adverts.
const boards={
 kelun:['科伦药业','社会招聘','kelun','Social/Job','job_show/'],
 kelunc:['科伦药业','校园招聘','kelun','Campus/Job','job_show/'],
 jingbo:['山东京博控股集团','社会招聘','jingbo','shezhao?class=1','xiangqing?jobId='],
 jingboc:['山东京博控股集团','校园招聘','jingbo','xiaoyuan?class=2','xiangqing2?jobId='],
 sye:['生益电子','社会招聘','sye','Social'],
 sye1:['生益电子','校园招聘','sye','Campus'],
 deyi:['山东得益乳业','校园招聘','deyi','Campus'],
 deyis:['山东得益乳业','社会招聘','deyi','Social'],
 ehuaheng:['华恒集团','校园招聘','ehuaheng','Campus'],
 huaheng:['华恒集团','社会招聘','ehuaheng','Social'],
 ahhl:['安徽合力','校园招聘','ahhl','campus'],
 jingce:['武汉精测电子','校园招聘','jingce','campus'],
 fenghua:['风华高科','社会招聘','china-fenghuaxyzp','Social'],
 gtgroup:['绿城中国','社会招聘','gtgroup','social/'],
 ctcg:['正大康地','公开招聘','ctcgroup','alljob/'],
 xib:['厦门国际银行','公开招聘','xib','alljob'],
 yurun:['雨润控股集团','社会招聘','yurun','Social'],
 citic:['中信保诚人寿','公开招聘','citicprulife','searchs?class=-1','xiangqing?jobId='],
 nci:['新华保险','社会招聘','nci','shzp?class=1']
};
export const regionalBeisenCompanies=Object.fromEntries(Object.entries(boards).map(([k,[company]])=>['rb'+k,company]));

const clean=s=>(s||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;?/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\s+/g,' ').trim();
function campusSeason(){
 const now=new Date(Date.now()+8*3600000);
 const year=now.getUTCFullYear()-(now.getUTCMonth()<7?1:0);
 return year+'-08-01';
}
const start=()=>{
 const now=new Date(Date.now()+8*3600000);
 return new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-11,1)).toISOString().slice(0,10);
};
const province=/^(北京|天津|上海|重庆|河北|山西|内蒙古|辽宁|吉林|黑龙江|江苏|浙江|安徽|福建|江西|山东|河南|湖北|湖南|广东|广西|海南|四川|贵州|云南|陕西|甘肃|青海|宁夏|新疆|西藏)/;
function location(value){
 const original=[...new Set(value.split(/[,，、；;]/).map(t=>t.trim()).filter(Boolean))];
 const domestic=original.filter(x=>province.test(x)&&!x.match(/\.\.\.|…/));
 const detail=domestic.filter(s=>!domestic.some(other=>other.startsWith(s+'-')))
  .filter(s=>/^(北京|天津|上海|重庆)市/.test(s)||/(?:市|自治州|地区|盟)(?:-|$)/.test(s))
  .map(s=>s.replace(/-/g,'').replace('广西壮族自治区','广西').replace('内蒙古自治区','内蒙古').replace('新疆维吾尔自治区','新疆').replace('宁夏回族自治区','宁夏'));
 return detail.length?[...new Set(detail)].join('、')+'，中国大陆':'';
}
function parse(html,id,host,company,channel){
 const form=new RegExp('/Portal/Resume/ResumeItem\\?jid='+id+'(?=[&"])[^>]*>[^<]*?(?:现在申请|立即申请|申请职位|立即投递)');
 if(!form.test(html)||/已停止招聘|已截止|已过期|职位已关闭|职位已失效|已下线|暂停招聘/.test(html))return;
 // Some published forms have only "1" or "-" in both description fields.
 if(/(?:工作|岗位)职责：\s*[\d.\/-]*\s*任职资格：\s*[\d.\/-]*\s*(?:现在申请|申请职位|立即申请|立即投递)/.test(clean(html)))return;
 let title,place,date,expires,category;
 if(host==='jingbo'||host==='citicprulife'){
   title=clean(html.match(/(?:<p class="title_top">|<h1>)([^<>]+)(?:<\/p>|<\/h1>)/)?.[1]);
   const field=key=>clean(html.match(new RegExp(key+'：(?:<\\/div>\\s*<div[^>]*>)?([^<>]*)'))?.[1]);
   place=field('工作地点');date=field('发布时间');expires=field('截止时间');category=field('招聘类别');
 }else{
   title=clean(html.match(/class="(?:boxSupertitle|xiangqingtitle)"[^>]*>\s*<span>(.*?)<\/span>/s)?.[1]);
   const data=Object.fromEntries(Array.from(html.matchAll(/<li class="ntitle[^"]*">([^<]+)：<\/li>\s*<li[^>]*>(.*?)<\/li>/gs),m=>[m[1],clean(m[2])]));
   date=data['发布时间'];category=data['招聘类别'];expires=data['截止时间'];
   place=data['工作地点']||clean(html.match(/<p>工作地点：<\/p>\s*<p>(.*?)<\/p>/s)?.[1]);
 }
 if(!title||!place||!date||!/^20\d\d-\d\d-\d\d$/.test(date))return;
 if(date<start()||date>new Date(Date.now()+8*3600000).toISOString().slice(0,10))return;
 if(channel!=='公开招聘'&&category&&channel!==category)return;
 if((category==='校园招聘'||channel==='校园招聘')&&date<campusSeason())return;
 if(/已截止|已结束|已关闭|已停止|请勿投|内部招|储备人才|人才储备|人才库|简历池|校园招聘会|专场投递|仅供测试|实习生简历|禁止投递|内推专用|招聘需求|勿投|请忽略|请勿申请|请勿报名|简历投递|仅测试/.test(title))return;
 const loc=location(place);
 title=title.replace(/\(J\d+\)\s*$/,'').trim();
 if(!loc||!title||title==='-'||title.length>140)return;
 const row=[id,title,loc,date,'',company];
 if(expires && !/^2222-/.test(expires)){
   const m=expires.match(/^(20\d\d-\d\d-\d\d)(?:\s+(\d\d:\d\d)(?::(\d\d))?)?$/);
   if(!m)return;
   const deadline=m[1]+'T'+(m[2]?m[2]+':'+(m[3]||'00'):'23:59:59')+'+08:00';
   if(!Number.isFinite(Date.parse(deadline))||Date.parse(deadline)<=Date.now())return;
   row.push(deadline);
 }
 return row;
}
async function get(url){
 const response=await fetch(url,{signal:AbortSignal.timeout(18000)});
 if(!response.ok)throw Error('HTTP '+response.status);
 const s=await response.text();
 if(!s.includes('招聘')||s.includes('验证码验证'))throw Error('Unexpected career site response');
 return s;
}
async function pool(items,work){
 const next=items.entries(),out=[];
 async function worker(){for(const [index,item] of next)out[index]=await work(item)}
 await Promise.all(Array.from({length:Math.min(3,items.length)},worker));
 return out;
}
function refs(page,host){
 const jobs=[];
 if(['jingbo','nci','citicprulife'].includes(host)){
  for(const [row] of page.matchAll(/<li>\s*(?:<a[^>]+>)?\s*<h1 class="zwlblit".*?<\/li>/gs)){
   const id=row.match(/(?:jobadid="|xiangqing\?jobId=)(\d+)/)?.[1];
   const date=row.match(/20\d\d-\d\d-\d\d/)?.[0];
   if(id&&(!date||date>=start()))jobs.push(id);
  }
 }else{
  for(const [row] of page.matchAll(/<tr\b.*?<\/tr>/gs)){
   const id=row.match(/href="\/(?:zpdetail|job_show)\/(\d+)/)?.[1];
   const date=row.match(/20\d\d-\d\d-\d\d/)?.[0];
   if(id&&(!date||date>=start())&&!/仅供测试|内部招募|人才储备|人才库|日本|泰国|保密职位/.test(row))jobs.push(id);
  }
 }
 return jobs;
}
export async function collect(token,read=get){
 if(!Object.hasOwn(regionalBeisenCompanies,token))return [];
 const [company,channel,host,path,detail='zpdetail/']=boards[token.slice(2)];
 const base='https://'+host+'.zhiye.com/',url=base+path,template=base+detail+'{id}';
 const first=await read(url,'first');
 const next=first.match(/href='([^']+PageIndex=2[^\d']*?)' class="next"/)?.[1];
 const count=next?Math.max(1,...Array.from(first.matchAll(/PageIndex=(\d+)/g),m=>Number(m[1]))):1;
 if(count>32||next&&!next.startsWith('/'))throw Error('Unrecognized pagination');
 const pages=[first,...await pool(Array.from({length:count-1},(_,n)=>n+2),n=>{
   const target=new URL(next.replace('PageIndex=2','PageIndex='+n),url);
   if(target.origin!==new URL(url).origin)throw Error('Incorrect job board');
   return read(target.href,'page'+n);
 })];
 const ids=[...new Set(pages.flatMap(page=>refs(page,host)))];
 const rows=await pool(ids,async id=>{
   const page=await read(template.replace('{id}',id),id);
   return parse(page.replace(/<!--[\s\S]*?-->/g,''),id,host,company,channel);
 });
 const distinct=new Map();
 for(const row of rows.filter(Boolean).sort((a,b)=>b[3].localeCompare(a[3]))){
   const key=row[1].replace(/[\s\-()（）]/g,'')+'|'+row[2];
   if(!distinct.has(key))distinct.set(key,row);
 }
 if(!distinct.size)throw Error('No current regional jobs for '+token);
 return [{token,company,name:company+channel,url,template,rows:[...distinct.values()]}];
}

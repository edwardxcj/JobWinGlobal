// Official group boards. Each refresh also checks individual application links,
// full work locations and deadlines, so run this collector offline.
export const localCompanies={
 gdhjobs:'粤海集团',gdhcampus:'粤海集团',
 bgigjobs:'广西北投集团',bgigcampus:'广西北投集团',
 zjseaport:'浙江省海港集团',behcjobs:'北京电控'
};
const sources={
 gdhjobs:['gdh','szzw','szxq?jobId={id}&jc=1','社会招聘'],
 gdhcampus:['gdh','xzzw','xzxq?jobId={id}&jc=2','校园招聘'],
 bgigjobs:['bgigc','social','socialxq?jobId={id}','社会招聘'],
 bgigcampus:['bgigc','campus','campusxq?jobId={id}','校园招聘'],
 zjseaport:['zjseaport','Campus','zpdetail/{id}','校园招聘'],
 behcjobs:['behc','Social','zpdetail/{id}','社会招聘']
};
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replaceAll('&nbsp;',' ').replaceAll('&amp;','&').replace(/\s+/g,' ').trim();
function location(s){
 const parts=[...new Set(s.split(/[,，]/).map(x=>x.trim()).filter(Boolean))];
 const names=parts.filter(p=>!parts.some(x=>x.startsWith(p+'-'))).map(x=>x.replaceAll('-','').replace('广西壮族自治区','广西').replace('香港特别行政区','中国香港').replace('澳门特别行政区','中国澳门'));
 if(names.some(n=>!n||/\.\.\.|…/.test(n)))return '';
 const domestic=names.filter(x=>/^(?:北京|上海|天津|重庆|广东|广西|江苏|浙江|安徽|湖南|湖北|江西|福建|河南|河北|山东|山西|陕西|四川|贵州|云南|海南|甘肃|宁夏|新疆|西藏|青海|内蒙古|辽宁|吉林|黑龙江|全国)/.test(x));
 const others=names.filter(x=>!domestic.includes(x));
 return [domestic.length?domestic.join('、')+'，中国大陆':'',...others].filter(Boolean).join('；');
}
function until(s){
 if(!s||/^2222[\/.-]/.test(s))return ''; // The portal displays this sentinel as “-”.
 const m=s.match(/^(20\d\d)[.\/-](\d{1,2})[.\/-](\d{1,2})(?:\s+(\d{1,2}):(\d\d)(?::(\d\d))?)?$/);
 if(!m)throw Error('Unknown application deadline');
 const pad=n=>n.padStart(2,'0');
 return m[1]+'-'+pad(m[2])+'-'+pad(m[3])+'T'+(m[4]?pad(m[4])+':'+m[5]+':'+(m[6]||'00'):'23:59:59')+'+08:00';
}
function parseDetail(html,ref,host,channel){
 const {id,date,parent}=ref;
 if(!html.includes('/Portal/Resume/ResumeItem?jid='+id)||!/立即申请|立即投递|现在申请/.test(html))return;
 let title,unit='',place,posted,deadline='',type;
 if(host==='gdh'){
  title=clean(html.match(/<h2\b[^>]*>(.*?)<\/h2>/s)?.[1]);
  const data=Object.fromEntries(Array.from(html.matchAll(/<b>([^<]+)：<\/b>\s*<span[^>]*>(.*?)<\/span>/gs),m=>[m[1],clean(m[2])]));
  unit=data['招聘单位']||'';
  if(parent&&unit&&!/公司|集团/.test(unit)&&!parent.includes(unit))unit=parent+' · '+unit;
  place=data['工作地点'];posted=data['发布时间']?.replaceAll('.','-');type=data['招聘类别'];deadline=until(data['截止时间']);
 }else if(host==='bgigc'){
  title=clean(html.match(/<b class="col1a f28">(.*?)<\/b>/s)?.[1]);
  const data=Array.from(html.matchAll(/<li>(.*?)<\/li>/gs),m=>clean(m[1]));
  [,unit,type,place,,,posted]=data;
 }else{
  title=clean(html.match(/class="boxSupertitle"[^>]*>\s*<span>(.*?)<\/span>/s)?.[1]);
  const data=Object.fromEntries(Array.from(html.matchAll(/<li class="ntitle[^"]*">([^<]+)：<\/li>\s*<li[^>]*>(.*?)<\/li>/gs),m=>[m[1],clean(m[2])]));
  place=data['工作地点'];posted=data['发布时间'];type=data['招聘类别'];deadline=until(data['截止时间']);
 }
 if(!title||!place||type!==channel||posted!==date)throw Error('Job detail mismatch '+id);
 if(deadline&&Date.parse(deadline)<=Date.now())return;
 if(/已截止|已结束|已关闭|已停止招聘/.test(title))return;
 const loc=location(place);
 if(!loc)return;
 return [id,title.replace(/\(J\d+\)$/,'').trim(),loc,date,'',unit,deadline];
}
async function read(url){
 const res=await fetch(url,{signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 return (await res.text()).replace(/<!--[\s\S]*?-->/g,'');
}
async function pool(items,work){
 const queue=items.entries(),out=[];
 async function next(){for(const [index,item] of queue)out[index]=await work(item)}
 await Promise.all(Array.from({length:Math.min(3,items.length)},next));
 return out;
}
async function board(token){
 const [host,path,detail,channel]=sources[token],base='https://'+host+'.zhiye.com/';
 const url=base+path,template=base+detail;
 const first=await read(url);
 const count=Math.max(1,...Array.from(first.matchAll(/PageIndex=(\d+)/g),m=>Number(m[1])));
 if(count>30)throw Error('Unusual page count');
 const pages=[first,...await pool(Array.from({length:count-1},(_,i)=>i+2),n=>read(url+'/?PageIndex='+n))];
 const refs=new Map();
 // Campus cycles start in August. Keep social listings from the last 12 calendar months.
 const now=new Date(Date.now()+8*3600000);
 const start=channel==='校园招聘'?(now.getUTCFullYear()-(now.getUTCMonth()<7?1:0))+'-08-01':new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-11,1)).toISOString().slice(0,10);
 for(const page of pages){
  let found=false;
  for(const [tr] of page.matchAll(/<tr\b[\s\S]*?<\/tr>/g)){
   const id=tr.match(/href="\/(?:[a-z]+xq\?jobId=|zpdetail\/)(\d+)/)?.[1];
   const date=tr.match(/20\d\d[.-]\d\d[.-]\d\d/)?.[0].replaceAll('.','-');
   if(!id||!date)continue;
   found=true;
   if(date<start||date>now.toISOString().slice(0,10))continue;
   const parent=clean(Array.from(tr.matchAll(/<td\b[^>]*>(.*?)<\/td>/gs))[1]?.[1]);
   refs.set(id,{id,date,parent});
  }
  if(!found)throw Error('No openings on list page');
 }
 const rows=(await pool([...refs.values()],async item=>parseDetail(await read(template.replace('{id}',item.id)),item,host,channel))).filter(Boolean);
 if(!rows.length)throw Error('No eligible positions');
 return {token,name:localCompanies[token]+channel,url,template,rows};
}
export async function collect(token){
 if(token)return Object.hasOwn(sources,token)?[await board(token)]:[];
 const all=[];
 for(const key of Object.keys(sources)){
  try{all.push(await board(key))}catch(error){console.warn(key,error.message)}
 }
 return all;
}

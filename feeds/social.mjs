// Public recruiting lists: retain published IDs, dates and locations only.
const domestic=/^(?:安吉县|北京|上海|深圳|广州|杭州|成都|武汉|重庆|南京|长沙|天津|苏州|合肥|西安|青岛|厦门|郑州|无锡|济南|大连|东莞|佛山|哈尔滨|南昌|石家庄|海口|西宁|济宁|福州|南宁|沈阳|昆明|长春|银川|贵阳|太原|珠海|宁波|兰州|呼和浩特|惠州|郑州|廊坊|保定|西双版纳|北京朝阳区)市?$/;
function location(text){
  const values=[...new Set(String(text||'').split(/[，,、/；;]/).map(x=>x.trim().replace(/^香港特别行政区$/,'中国香港')).filter(x=>x&&!['其他','不限'].includes(x)))];
  if(!values.length)return '';
  if(values.every(x=>domestic.test(x)))return values.join('、')+'，中国大陆';
  return values.map(x=>domestic.test(x)?x+'，中国大陆':x).join('; ');
}
async function request(url,body,headers={}){
 const res=await fetch(url,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',...headers},body:body&&JSON.stringify(body),signal:AbortSignal.timeout(14000)});
 if(!res.ok)throw Error('HTTP '+res.status);
 return res.json();
}
async function pages(options,fetchPage,format){
 const rows=new Map();
 const first=await fetchPage(1);
 const size=first?.list?.length;
 if(!size||!Number.isInteger(first.total))throw Error('Missing job count');
 const count=Math.ceil(first.total/size);
 if(count>40)throw Error('Too many pages');
 const pages=[first];
 for(let n=2;n<=count;n+=3){
   pages.push(...await Promise.all(Array.from({length:Math.min(3,count-n+1)},(_,i)=>fetchPage(n+i))));
 }
 for(const data of pages){
   if(!data?.list?.length)throw Error('Missing job page');
   const before=rows.size;
   for(const item of data.list){
     const r=format(item);
     if(!r)continue;
     const [id,title,loc,date]=r;
     if(!id||!title?.trim()||!loc)continue;
     rows.set(id,[String(id),title.trim(),loc,date||'','','']);
   }
   if(rows.size===before)throw Error('Missing new jobs');
 }
 if(!rows.size)throw Error('Empty jobs');
 return {...options,rows:[...rows.values()]};
}
function xhs(channel){
 const url='https://job.xiaohongshu.com/'+channel+'/position';
 return pages({token:'xhs'+channel,name:'小红书'+(channel==='social'?'社招':'校招'),url,template:url+'/{id}'},
  async pageNum=>(await request('https://job.xiaohongshu.com/websiterecruit/position/pageQueryPosition',{recruitType:channel,pageNum,pageSize:100})).data,
  r=>r.recruitStatus==='in_recruitment'&&Number.isSafeInteger(r.positionId)&&[r.positionId,r.positionName,location(r.workplace),r.publishTime]);
}
function kuaishou(){
 const base='https://campus.kuaishou.cn/recruit/campus/e/';
 return pages({token:'kuaishou',name:'快手校招',url:base+'#/campus/index/',template:base+'#/campus/job-info/?code={id}'},
  async pageNum=>(await request(base+'api/v1/open/positions/simple',{pageNum,pageSize:100})).result,
  r=>r.positionStatusCode==='Release'&&/^[a-f0-9]{32}$/.test(r.code)&&[r.code,r.name,location(r.workLocationDicts?.map(x=>x.name).join('、')),r.updateTime?new Date(r.updateTime).toISOString():'']);
}
export async function collect(token){
 const feeds={xhssocial:()=>xhs('social'),xhscampus:()=>xhs('campus'),kuaishou};
 const selected=Object.keys(feeds).filter(k=>!token||k===token);
 const results=await Promise.allSettled(selected.map(key=>feeds[key]()));
 return results.filter(r=>r.status==='fulfilled').map(r=>r.value);
}

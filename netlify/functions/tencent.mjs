// Only query the public Tencent careers directory. No visitor parameters are forwarded.
export const config={path:'/jobs/tencent/list'};
export default async function list(){
 async function page(n){
  const response=await fetch('https://careers.tencent.com/tencentcareer/api/post/Query?area=cn&language=zh-cn&pageIndex='+n+'&pageSize=500',{signal:AbortSignal.timeout(9000)});
  const {Code,Data}=await response.json();
  if(!response.ok||Code!==200||!Array.isArray(Data?.Posts))throw Error();
  return Data;
 }
 try{
  const first=await page(1),size=first.Posts.length,count=first.Count;
  if(!size||!Number.isInteger(count)||count>size*10)throw Error();
  const others=await Promise.all(Array.from({length:Math.ceil(count/size)-1},(_,i)=>page(i+2)));
  const rows=[first,...others].flatMap(p=>p.Posts);
  if(new Set(rows.map(x=>x.PostId)).size<count)throw Error();
  const jobs=[];
  for(const x of rows){
   const id=x.PostId;
   if(!x.IsValid||x.CountryName!=='中国'||!x.LocationName||!x.RecruitPostName||typeof id!=='string'||!/^\d{15,22}$/.test(id))continue;
   if(x.PostURL?.replace(/^http:/,'https:')!=='https://careers.tencent.com/jobdesc.html?postId='+id)continue;
   const date=x.LastUpdateTime?.match(/^(\d{4})年(\d\d?)月(\d\d?)日$/);
   jobs.push({id,title:x.RecruitPostName,location:x.LocationName==='中国香港'?x.LocationName:x.LocationName+'，中国大陆',updatedAt:date?date[1]+'-'+date[2].padStart(2,'0')+'-'+date[3].padStart(2,'0'):''});
  }
  if(!jobs.length)throw Error();
  return Response.json({jobs},{headers:{'Netlify-CDN-Cache-Control':'public, s-maxage=1800, stale-while-revalidate=3600'}});
 }catch{return Response.json({error:'腾讯招聘暂时无法更新'},{status:503})}
}

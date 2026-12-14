// Both lists are published together on the public ByteDance Seed careers page.
// Use the text ID in the application URL, never the numeric CMS sort key.
const directory='https://seed.bytedance.com/zh/career';
const boards=[
 {token:'bytecn',name:'字节跳动 Seed 中国',url:'https://jobs.bytedance.com/experienced/position',template:'https://jobs.bytedance.com/experienced/position/{id}/detail'},
 {token:'byteglobal',name:'字节跳动 Seed 海外',url:'https://joinbytedance.com/search',template:'https://joinbytedance.com/search/{id}'}
];
function location(city,overseas){
 const cities=[...new Set(city.split(/[,，、/]/).map(x=>x.trim()).filter(Boolean))];
 if(!cities.length)return '';
 if(!overseas&&cities.every(x=>/^(北京|上海|深圳|杭州|广州|成都|武汉|南京)$/.test(x)))return cities.join('、')+'，中国大陆';
 if(overseas&&cities.every(x=>/^(San Jose|Seattle|New York|Los Angeles|San Francisco|Mountain View)$/.test(x)))return cities.join(', ')+', United States';
 if(overseas&&city==='Singapore')return city;
 return '';
}
export function parse(html,token){
 const data=html.match(/window\._ROUTER_DATA\s*=\s*(\{[\s\S]*?\})\s*;?\s*<\/script>/)?.[1];
 if(!data)throw Error('Missing Seed careers data');
 const page=JSON.parse(data).loaderData?.['(locale$)/career/page'];
 if(!page?.job_list?.length||page.has_more||page.total!==page.job_list.length)throw Error('Incomplete Seed careers list');
 const results=[];
 for(const board of boards){
  if(token&&token!==board.token)continue;
  const overseas=board.token==='byteglobal',rows=new Map();
  for(const {JobMeta:meta,SubJobZh,SubJobEn} of page.job_list){
   if(meta?.Status!==2)continue;
   const job=overseas?SubJobEn:SubJobZh;
   if(!job?.JobName?.trim()||!job.City)continue;
   const link=job.ExternalLink||'';
   const id=overseas
    ?link.match(/^https?:\/\/(?:(?:jobs?\.toutiao|jobs\.bytedance)\.com\/en\/position\/(?:detail\/)?|joinbytedance\.com\/search\/)(\d{19})(?:\/detail)?\/?(?:\?.*)?$/)?.[1]
    :link.match(/^https?:\/\/(?:jobs?\.toutiao|jobs\.bytedance)\.com\/(?:society\/position\/detail\/|experienced\/(?:m\/)?position\/)(\d{19})(?:\/detail)?\/?(?:\?.*)?$/)?.[1];
   const place=location(job.City,overseas);
   if(!id||!place)continue;
   const date=Number.isSafeInteger(meta.UpdatedTime)&&meta.UpdatedTime>0&&meta.UpdatedTime<=Date.now()?new Date(meta.UpdatedTime).toISOString():'';
   rows.set(id,[id,job.JobName.trim(),place,date,'','']);
  }
  if(rows.size)results.push({...board,rows:[...rows.values()]});
 }
 return results;
}
export async function collect(token){
 if(token&&!boards.some(b=>b.token===token))return [];
 const res=await fetch(directory,{signal:AbortSignal.timeout(14000)});
 if(!res.ok)throw Error('Seed careers HTTP '+res.status);
 return parse(await res.text(),token);
}

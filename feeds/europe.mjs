// Employers' official Teamtailor RSS feeds expose up to 100 entries per channel.
const accounts={
 bydeurope:['careers.bydeurope.com','比亚迪欧洲 BYD'],
 huaweide:['huaweiresearchcentergermanyaustria.teamtailor.com','华为德国研究中心'],
 huaweifi:['huaweifinlandrnd.teamtailor.com','华为芬兰研发中心'],
 huaweise:['huaweisweden.teamtailor.com','华为瑞典研发中心']
};
const decode=s=>s.replace(/&(amp|lt|gt|quot|apos|#39|#x27);/g,(_,e)=>({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[e]||"'")).trim();
const field=(item,tag)=>decode(item.match(new RegExp('<'+tag+'>([^<]*)</'+tag+'>'))?.[1]||'');
export function parse(token,xml){
 const [domain,name]=accounts[token],url='https://'+domain+'/jobs',template=url+'/{id}';
 const rows=[];
 for(const [,item] of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)){
  const link=field(item,'link'),title=field(item,'title');
  if(!title||!link.startsWith(url+'/'))continue;
  const id=link.slice(url.length+1);
  if(!/^\d+-[a-z0-9-]+$/.test(id))continue;
  const places=[];
  for(const [,part] of item.matchAll(/<tt:location>([\s\S]*?)<\/tt:location>/g)){
   const city=field(part,'tt:city')||field(part,'tt:name'),country=field(part,'tt:country');
   if(country)places.push([...new Set([city,country].filter(Boolean))].join(', '));
  }
  if(!places.length)continue;
  const mode=({fully:'remote',hybrid:'hybrid',onsite:'onsite'})[field(item,'remoteStatus')]||'';
  const date=Date.parse(field(item,'pubDate'));
  rows.push([id,title,[...new Set(places)].join('; '),Number.isFinite(date)?new Date(date).toISOString():'',mode,'']);
 }
 if(!rows.length)throw Error('No public vacancies');
 return {token,name,url,template,rows};
}
export async function collect(token){
 const results=await Promise.allSettled(Object.keys(accounts).filter(k=>!token||k===token).map(async k=>{
  const response=await fetch('https://'+accounts[k][0]+'/jobs.rss',{signal:AbortSignal.timeout(13000)});
  if(!response.ok)throw Error('Feed unavailable');
  return parse(k,await response.text());
 }));
 return results.filter(x=>x.status==='fulfilled').map(x=>x.value);
}

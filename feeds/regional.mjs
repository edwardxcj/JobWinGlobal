// Offline maintenance only. No search terms, account or device data are used.
import {readFileSync,writeFileSync} from 'node:fs';
import {regionalCompanies,collect as hotjob} from './regionalHotjob.mjs';
import {regionalBeisenCompanies,collect as beisen} from './regionalBeisen.mjs';
import {mainlandCities} from '../modules/mainland.js';
import {indexedCityMatch} from '../modules/cityNames.js';
import {jobCountries} from '../modules/countries.js';
import {jobBoards} from '../modules/live.js';

const read=path=>JSON.parse(readFileSync(path,'utf8'));
const normalize=s=>s.normalize('NFKC').toLowerCase().replace(/[\s·，,（）()]/g,'');
const locationKey=new Map();
function cities(location){
  if(!locationKey.has(location)){
    const matches=mainlandCities.map(c=>c[0]).filter(city=>indexedCityMatch(location,city));
    locationKey.set(location,matches.sort().join('|'));
  }
  return locationKey.get(location);
}
function key([,title,location,,,employer],fallback){
  return [normalize(employer||fallback),normalize(title),cities(location)||normalize(location)].join('\n');
}
const titles={HRBP:'人力资源业务伙伴',QA:'质量保证专员',IE:'工业工程师'};
const now=Date.now();
function pack(input){
  const boards=[], urls=new Set(), roles=new Set(), tokens=new Set();
  const groups=read('data/positions.json').groups;
  groups.tencent=read('data/tencent.json');
  for(const b of jobBoards){
    tokens.add(b.token);
    for(const r of groups[b.token]||[])urls.add(b.postingTemplate.replace('{id}',r[0]));
  }
  for(const b of read('data/companies.json').boards){
    tokens.add(b.token);
    for(const row of b.rows){
      urls.add(b.template.replace('{id}',row[0]));
      roles.add(key(row,b.company||b.name));
    }
  }
  const asOf=new Date(now).toISOString();
  // Prefer an employer's own page over a job aggregator for the same listing.
  for(const {token,company,name,url,template,rows} of input){
    const site=new URL(url), detail=new URL(template);
    if(!/^r[a-z0-9]+$/.test(token)||tokens.has(token)||!name||!company||
       site.protocol!=='https:'||site.origin!==detail.origin||template.split('{id}').length!==2||
       !/^(?:[\w-]+\.(?:zhiye|hotjob)\.cn|[\w-]+\.zhiye\.com|www\.(?:ncss\.cn|lyrc\.cc|job5156\.com))$/.test(site.hostname)||
       site.username||site.password||detail.username||detail.password)throw Error('Invalid regional source '+token);
    tokens.add(token);
    const kept=[];
    rows.sort((a,b)=>(Date.parse(b[3])||0)-(Date.parse(a[3])||0));
    for(const row of rows){
      const [id,title,location,updated,mode,employer,end]=row;
      if(!/^[\w-]{1,180}$/.test(id)||!title||!employer||mode!==''||!location.endsWith('，中国大陆')||
          (updated&&!Number.isFinite(Date.parse(updated)))||![6,7].includes(row.length)||
          (row.length===7&&(!/(Z|[+-]\d\d:\d\d)$/.test(end)||!Number.isFinite(Date.parse(end)))))throw Error('Malformed row '+token+' '+id);
      if(end&&Date.parse(end)<=now)continue;
      if(!cities(location)||jobCountries({location}).join()!=='CN')throw Error('Check city '+token+' '+location);
      if(!/[一-龥]/.test(title)&&!Object.hasOwn(titles,title))throw Error('Translation missing '+title);
      if(/虚拟岗位|简历(投递|收集|投放|入口|储备)|人才库|人才储备|仅供测试|勿投|已停止招聘|已过期|校园招聘公告|招聘简章|[0-9]{11}/.test(title))continue;
      const link=template.replace('{id}',id), role=key(row,company);
      if(urls.has(link)||roles.has(role))continue;
      urls.add(link);
      roles.add(role);
      kept.push(row);
    }
    if(kept.length)boards.push({token,company,name,url,template,regional:true,snapshotOnly:true,asOf,rows:kept});
  }
  if(!boards.length)throw Error('No regional jobs');
  const all=boards.flatMap(b=>b.rows);
  console.log(boards.length,'sources,',all.length,'positions,',new Set(all.map(r=>r[5])).size,'employer labels');
  return {boards,titles};
}

const [command,out,...files]=process.argv.slice(2);
let result;
if(command==='employers'&&out){
  result=[];
  for(const [group,collect] of [[regionalCompanies,hotjob],[regionalBeisenCompanies,beisen]]){
    for(const token of Object.keys(group)){
      const [board]=await collect(token);
      console.log(token,board.rows.length);
      result.push(board);
    }
  }
}else if(command==='pack'&&out&&files.length){
  result=pack(files.flatMap(read));
}else throw Error('Use employers <output> or pack <output> <employers.json> <local.json> <ncss.json>');
writeFileSync(out,JSON.stringify(result)+'\n');

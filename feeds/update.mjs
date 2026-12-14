// Offline snapshot maintenance, never invoked by a visitor or during a build.
import {readFile,writeFile,rename} from 'node:fs/promises';
import {collect,localCompanies} from './localsoe.mjs';
import {catalog,query,prepare} from './catalog.mjs';
import {titleZh,setTitles} from '../modules/titles.js';
const file=new URL('../data/companies.json',import.meta.url);
const data=JSON.parse(await readFile(file,'utf8'));
const boards=new Map(data.boards.map(b=>[b.token,b]));
const selection=process.argv.slice(2);
const tokens=new Set(selection.length?selection:[...catalog.keys(),...Object.keys(localCompanies)]);
for(const token of tokens){
  const local=Object.hasOwn(localCompanies,token);
  if(!local&&!catalog.has(token))throw Error('未知来源 '+token);
  try{
    const result=local?prepare((await collect(token))[0]):await query(token);
    boards.set(token,{...result,asOf:new Date().toISOString()});
    console.log(result.name,result.rows.length);
  }catch{
    console.warn('未能更新，保留已有记录',token);
    process.exitCode=1;
  }
}
data.boards=Array.from(boards.values());
const names=new Set(data.boards.flatMap(b=>b.rows.map(r=>r[1])));
data.titles=Object.fromEntries(Object.entries(data.titles).filter(([k])=>names.has(k)));
setTitles(data.titles);
const missing=[...names].filter(t=>/[a-z]/i.test(t)&&!/[一-龥]/.test(t)&&!titleZh(t));
if(missing.length){
  console.warn('需要补充译名',missing);
  process.exitCode=1;
}
const temp=new URL(file.href+'.tmp');
await writeFile(temp,JSON.stringify(data)+'\n');
await rename(temp,file);

// Only these public boards can be queried by the Netlify endpoint.
import {collect as social} from './social.mjs';
import {collect as technology} from './techjobs.mjs';
import {collect as services} from './otherjobs.mjs';
import {collect as europe} from './europe.mjs';
import {collect as jd} from './jd.mjs';
import {collect as meituan} from './meituan.mjs';
import {collect as alibaba} from './alibaba.mjs';
import {collect as byteDance} from './bytecn.mjs';
import {localCompanies} from './localsoe.mjs';
import {centralBoards,collect as central} from './central.mjs';
// Direct jobs curated from public posting pages are kept out of the live API.
export const snapshotCompanies=new Map([
 ...Object.entries(localCompanies),
 ['hwcampus','华为'], ['hwsocial','华为'],
 ['bytecampus','字节跳动'], ['bytebeijing','字节跳动'], ['bytetiktok','字节跳动']
]);
export const catalog = new Map([
 ...centralBoards.map(b=>[b.token,[central,b.name]]),
 ['alibaba',[alibaba,'阿里巴巴']],
 ['bytecn',[byteDance,'字节跳动']], ['byteglobal',[byteDance,'字节跳动']],
 ['mtsocial',[meituan,'美团']], ['mtcampus',[meituan,'美团']],
 ['jdcn',[jd,'京东']], ['mihoyo',[services,'米哈游']], ['mihoyocampus',[services,'米哈游']],
 ['neteasecn',[technology,'网易']], ['oppocn',[technology,'OPPO']],
 ['xhssocial',[social,'小红书']], ['xhscampus',[social,'小红书']],
 ['kuaishou',[social,'快手']], ['cmbchina',[services,'招商银行']],
 ['cmbintern',[services,'招商银行']], ['tripcom',[services,'携程']],
 ['bydeurope',[europe,'比亚迪']], ['huaweide',[europe,'华为']],
 ['huaweifi',[europe,'华为']], ['huaweise',[europe,'华为']]
]);
export function prepare(source){
 const {token,name,url,template,rows}=source;
 const company=snapshotCompanies.get(token)||catalog.get(token)?.[1];
 if(!company)throw Error('Unknown career feed');
 const campaign=centralBoards.find(b=>b.token===token);
 const sector=campaign?'central':Object.hasOwn(localCompanies,token)?'local':'';
 const target=new URL(template);
 // These campaigns publish their links on a separate, fixed Zhaopin origin.
 const allowed=campaign?url===campaign.url&&template===campaign.template:target.origin===new URL(url).origin;
 if(target.protocol!=='https:'||!allowed||template.split('{id}').length!==2)throw Error('Invalid job URL');
 const valid=new Map();
 for(const [id,title,location,updated,mode,unit,deadline] of rows){
   if(typeof id!=='string'||!/^[-\w]{1,180}$/.test(id)||!title?.trim()||!location?.trim())continue;
   if(/Template-For Example|勿投|禁止投递|已关闭|内推专用|人才储备|储备人才|仅供测试|简历池|人才库|test (job|position)\b/i.test(title))continue;
   const date=updated&&Number.isFinite(Date.parse(updated))?updated:'';
   const employer=sector&&typeof unit==='string'?unit.trim():'';
   const row=[id,title.replaceAll('&nbsp;',' ').trim(),location.trim(),date,['onsite','hybrid','remote'].includes(mode)?mode:'',employer];
   if(sector&&deadline){
     if(!Number.isFinite(Date.parse(deadline)))throw Error('Invalid application deadline');
     row.push(deadline);
   }
   valid.set(id,row);
 }
 if(!valid.size)throw Error('Empty career feed');
 return {token,name:campaign?company+' 2027 校招':name,url,template,company,...(sector?{sector}:{}),rows:[...valid.values()],...(snapshotCompanies.has(token)?{snapshotOnly:true}:{})};
}
export async function query(token){
 const [load]=catalog.get(token);
 const source=(await load(token)).find(item=>item.token===token);
 if(!source)throw Error('Missing directory');
 return prepare(source);
}

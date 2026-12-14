// Public Hotjob employer boards. Maintenance only, no cookies or applicant data.
// Each published vacancy links directly to the employer's job detail page.
// Refreshes are deliberately bounded, and city-less or stale listings are omitted.
const portals = {
  eve:['630487ca0dcad45aa7768a79','亿纬锂能'],
  longi:['649d2f9c0dcad4644b43df7e','隆基绿能'],
  fe:['641d034b2f9d246c37bb1704','远东控股集团'],
  faw:['603374380dcad4635b836531','中国一汽','faw-zhaopin.hotjob.cn'],
  caeri:['6603d5a01eb8054100c60436','中国汽研'],
  crp:['6149ff530dcad47003d01511','华润电力'],
  goer:['65dd9ebd1c240e4b11c4f491','歌尔股份'],
  sugon:['670cd8866202cc7666cd4439','曙光数创'],
  sf:['64ca18dc6202cc125d483194','中车青岛四方'],
  lg:['6132e87abef57c3b637dcb71','柳工'],
  jintian:['61d79b670dcad45571bada7b','金田铜业'],
  crm:['6732f16d1eb805735dea4e0e','华润化学材料'],
  yihai:['646ed8970dcad45af1482154','益海嘉里'],
  lbx:['62760948bef57c796a8ee466','老百姓大药房'],
  sky:['668b8b251c240e2e76ea71d8','创维集团'],
  aus:['634137b82f9d246ff78141ad','澳优乳业']
};
const channels = new Map();
for (const [key,[code,company,host='wecruit.hotjob.cn']] of Object.entries(portals)){
  for (const type of [1,2]){
    if((type===1 && key==='lbx')||(type===2 && key==='sky'))continue;
    const origin='https://'+host, campus=type===1, suite='SU'+code;
    const token='rm'+key+(campus?'campus':'social');
    const root=origin+'/'+suite+'/pb/';
    const url=key==='faw'?origin+'/positionList?recruitType='+type:root+(campus?'school':'social')+'.html';
    const template=root+'posDetail.html?postId={id}&postType='+(campus?'campus':'society');
    const name=company+(campus?' 校园招聘':' 社会招聘');
    channels.set(token,{origin,suite,type,token,company,name,url,template});
  }
}
export const regionalCompanies=Object.fromEntries([...channels].map(([token,b])=>[token,b.company]));
const clean=s=>String(s||'').replace(/&nbsp;|\s+/g,' ').trim();
const asDate=s=>/^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(s)?s.replace(' ','T')+'+08:00':'';
const excluded=/内部举荐|副本|通用岗位|海外高层次人才招聘|应届博士招聘|招聘计划|人才专项|内推专用|人才库|人才池|简历池|简历库|简历投递|勿投|禁止投递|停止招聘|已关闭|人才储备|储备人才|仅供测试|请勿|面试专用|测试岗位|测试职位|内招专用|虚拟岗位|模拟岗位|补录专用|校招专用|投递入口|春招入口|专用通道|投递通道|招聘公告|简历收集|简历接收|招聘简章|通用投递|202[0-6]届|202[0-5]年|Template-For Example|test (job|position)\b/i;
function place(value){
  const parts=[...new Set(clean(value).split(/[，、,;；]/).map(s=>s.trim()).filter(Boolean))];
  if(!parts.length||parts.some(p=>!/^(?:[\u4e00-\u9fff]{2,14}(?:市|盟|自治州|地区)|北京|上海|天津|重庆)(?:-[\u4e00-\u9fff]{1,20})?$/.test(p)||/全部|全国|海外|境外|香港|澳门|台湾|台北|新北|马来西亚|新加坡|国外|其他/.test(p)))return '';
  return parts.map(p=>p.replace(/^龙港市/, '温州市-龙港市').replace('巴音郭楞蒙古自治州','巴音郭楞州').replace('海西蒙古族藏族自治州','海西州')).join('、')+'，中国大陆';
}
export function hotjobBoard(token,list,now=Date.now()){
  const {suite,type,name,company,url,template}=channels.get(token);
  const ids=new Set(), unique=new Set(), rows=[];
  const day=86400000;
  for(const item of list){
    const id=item.postId, title=clean(item.postName), location=place(item.workPlaceStr);
    const published=asDate(item.publishDate), deadline=asDate(item.endDate);
    const stamp=Date.parse(published), end=Date.parse(deadline);
    if(item.currentSuiteKey!==suite.slice(2) || item.recruitType!==type || !/^[a-f0-9]{24}$/.test(id) || ids.has(id))continue;
    if(!title||excluded.test(title)||!/[一-龥]/.test(title)||!location)continue;
    if(!(stamp<=now && stamp>=now-365*day && end>now))continue;
    const unit=clean(item.company);
    const employer=!unit||unit===company?company:unit.includes(company)||/公司$/.test(unit)?unit:company+' · '+unit;
    const key=[title,location,employer].join('|');
    if(unique.has(key))continue;
    unique.add(key);ids.add(id);
    const row=[id,title,location,published,'',employer];
    // Some employers represent long-running listings with a year of 2079 or 3000.
    if(!item.longTermRelease && end<now+730*day)row.push(deadline);
    rows.push(row);
  }
  if(!rows.length)throw Error('No recent local vacancies on '+token);
  return {token,name,company,url,template,rows};
}
export async function collect(token){
  const {origin,suite,type}=channels.get(token);
  const list=[];
  let size=20;
  for(let page=1; page<=120; page++){
    const url=origin+'/wecruit/positionInfo/listPosition/'+suite+'?recruitType='+type+'&currentPage='+page+'&pageSize='+size;
    const r=await fetch(url,{signal:AbortSignal.timeout(18000),redirect:'error'});
    if(!r.ok)throw Error('Response '+r.status);
    const form=(await r.json()).data?.pageForm;
    if(!Array.isArray(form?.pageData)||Number(form.currentPage)!==page||!(form.pageSize>0))throw Error('Invalid list from '+token);
    list.push(...form.pageData);
    size=form.pageSize;
    if(page>=form.totalPage)break;
    await new Promise(resolve=>setTimeout(resolve,300));
  }
  const board=hotjobBoard(token,list);
  // Anonymous lists do not expose per-job delivery state. Check a representative
  // detail page before accepting the board. Retain the previous snapshot on error.
  const postId=board.rows[0][0];
  const response=await fetch(origin+'/wecruit/positionInfo/listPositionDetail/'+suite,{
    method:'POST',body:new URLSearchParams({postId,recruitType:type}),redirect:'error',signal:AbortSignal.timeout(18000)
  });
  const detail=(await response.json()).data;
  if(!response.ok||detail?.postId!==postId||!detail.canDelivery||!detail.showDeliverButton)throw Error('No application on '+token);
  return [board];
}

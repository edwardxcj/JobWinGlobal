// Official public directories. Retain only the public title, location, date and job reference.
async function post(url,data) {
 const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('HTTP '+response.status);
 return response.json();
}
const cmb='https://career.cmbchina.com';
async function bank(social){
 const type=social?'social':'school';
 const category=social?'48E013CF-A9DE-4FA4-9CEE-4967B162CAEF':'DF94FD6D-26D3-4A19-9E69-577C4BA1DE82';
 const token=social?'cmbchina':'cmbintern';
 const name='招商银行'+(social?'（社会招聘）':'（实习生招聘）');
 const url=cmb+'/positionlist/'+category;
 const template=cmb+'/positionDetail/'+type+'?publishId={id}';
 const today=new Date(Date.now()+28800000).toISOString().slice(0,10);
 const jobs=new Map();
 for(let pageIndex=1;pageIndex<=15;pageIndex++){
  const data={orgIdList:[],locationIdList:[],keywords:'',pageIndex,pageSize:150,...(social?{jobTypeIdList:[]}:{recruitmentTypeId:category})};
  const {body,returnCode}=await post(cmb+'/api/'+(social?'social':'campus')+'RecruitmentWebsite/job/getList',data);
  if(returnCode!=='SUC0000'||!Array.isArray(body?.data))throw Error('Unexpected CMB directory');
  for(const x of body.data){
   if(!/^[a-f0-9-]{36}$/i.test(x.publishGID)||!x.jobDisplay?.trim()||!x.locationName?.trim())continue;
   if(!x.longTermRecruitment&&x.expiredOn&&x.expiredOn.slice(0,10)<today)continue;
   const place=x.locationName.trim();
   const location=/香港|台湾|澳门|海外|境外/.test(place)?place:place+'，中国大陆';
   // Only an expiry is published, never substitute that for an update date.
   jobs.set(x.publishGID,[x.publishGID,x.jobDisplay.trim(),location,'','','']);
  }
  if(!body.data.length||pageIndex*150>=body.total||body.data.length<150)break;
 }
 return {token,name,url,template,rows:[...jobs.values()]};
}
const countries={
 'United States':['Los Angeles','Orlando','Miami'],Japan:['Osaka','Tokyo','Nagoya','Naha','Sapporo','Fukuoka'],Indonesia:['Bali','Tangerang'],Egypt:['Cairo'],Turkey:['Istanbul'],Mexico:['Mexico City','Cancun'],Australia:['Sydney'],Jordan:['Amman'],Malaysia:['Kuala Lumpur'],Russia:['Moscow'],'United Kingdom':['London','Edinburgh'],'South Korea':['Seoul','Jeju'],Philippines:['Manila','Cebu'],Vietnam:['Hanoi','Ho Chi Minh'],'United Arab Emirates':['Dubai'],Germany:['Berlin'],Netherlands:['Amsterdam'],'New Zealand':['Auckland'],Italy:['Rome'],'South Africa':['Cape Town'],France:['Paris'],Thailand:['Bangkok'],Spain:['Barcelona'],Hungary:['Budapest'],Greece:['Athens'],Canada:['Vancouver'],Taiwan:['Taipei']
};
const countryByCity=new Map(Object.entries(countries).flatMap(([country,cities])=>cities.map(city=>[city,country])));
async function travel(){
 const token='tripcom',name='携程集团 Trip.com',url='https://careers.trip.com/';
 const template=url+'#/job-detail?fromId={id}&atsApiType=Moka_Overseas';
 const jobs=new Map();
 for(let index=1;index<=10;index++){
  const data=await post(url+'api/oversea/getOverseaJobAd',{condition:{},pager:{index,size:100}});
  const {total,recruitJobAdList:list}=data.retValue??{};
  if(data.retCode!=='201'||!Array.isArray(list))throw Error('Unexpected Trip.com directory');
  for(const x of list){
   if(x.atsApiType!=='Moka_Overseas'||!/^MJ\d+$/.test(x.fromId)||!x.cityName?.trim()||!x.jobTitle?.trim())continue;
   const title=x.jobTitle.replace(/\(MJ\d+\)\s*$/,'').trim();
   const city=x.cityName.trim(),location=countryByCity.has(city)?city+', '+countryByCity.get(city):city;
   if(title) jobs.set(x.fromId,[x.fromId,title,location,/^\d{4}-\d{2}-\d{2}$/.test(x.publishDate)?x.publishDate:'','','']);
  }
  if(!list.length||index*100>=total)break;
 }
 return {token,name,url,template,rows:[...jobs.values()]};
}
async function game(campus) {
 const token=campus?'mihoyocampus':'mihoyo';
 const url='https://jobs.mihoyo.com/'+(campus?'campus/':'')+'position';
 const name='米哈游 miHoYo'+(campus?'（校园招聘）':'（社会招聘）');
 const template=url+'/{id}',jobs=new Map();
 const fetchPage=async pageNo=>{
  const d=await post('https://ats.openout.mihoyo.com/ats-portal/v1/job/list',{channelDetailIds:[1],hireType:campus?1:0,pageNo,pageSize:100});
  if(d.code!==0||!Array.isArray(d.data?.list))throw Error('Unexpected miHoYo directory');
  return d.data;
 };
 const first=await fetchPage(1);
 const pages=Math.ceil(first.total/100);
 if(pages>25)throw Error('Unexpected miHoYo page count');
 const entries=[...first.list];
 for(let start=2;start<=pages;start+=3){
  const batch=await Promise.all(Array.from({length:Math.min(3,pages-start+1)},(_,i)=>fetchPage(start+i)));
  for(const page of batch)entries.push(...page.list);
 }
 for(const x of entries){
  if(!/^\d+$/.test(x.id)||!x.title?.trim())continue;
  const locations=Array.from(new Set((x.addressDetailList||[]).map(p=>p.addressDetail?.trim()).filter(Boolean)));
  if(!locations.length)continue;
  const place=locations.map(city=>/^(上海|北京|深圳|杭州|成都|广州|苏州|南京|武汉|西安)$/.test(city)?city+'，中国大陆':city).join('; ');
  jobs.set(String(x.id),[String(x.id),x.title.trim(),place,'','','']);
 }
 return {token,name,url,template,rows:[...jobs.values()]};
}
export async function collect(token){
 const adapters={cmbchina:()=>bank(true),cmbintern:()=>bank(false),tripcom:travel,mihoyo:()=>game(false),mihoyocampus:()=>game(true)};
 const groups=await Promise.allSettled(Object.entries(adapters).filter(([key])=>!token||key===token).map(([,run])=>run()));
 return groups.flatMap(g=>g.status==='fulfilled'&&g.value.rows.length?[g.value]:[]);
}

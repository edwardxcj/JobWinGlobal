// Official public directories. Keep recruiting platform IDs as strings.
const social='SOCIAL-RECRUITMENT';
async function post(url,body,headers={}){
  const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),signal:AbortSignal.timeout(14000)});
  if(!response.ok)throw Error('职位列表请求失败');
  const payload=await response.json();
  if(!Array.isArray(payload?.data?.list)||!payload.data.list.length)throw Error('未取得有效职位');
  return payload.data;
}
async function pages(fetchPage){
  const first=await fetchPage(1);
  const count=Number(first.pages);
  if(!Number.isSafeInteger(count)||count<1||count>32)throw Error('分页信息异常');
  const batches=[first.list];
  let next=2;
  async function worker(){
    while(next<=count){
      const n=next++;
      batches[n-1]=(await fetchPage(n)).list;
    }
  }
  await Promise.all([worker(),worker(),worker()]);
  return batches.flat();
}
const locations={'马德里':'马德里，西班牙','香港特别行政区':'中国香港','开罗':'开罗，埃及','莫斯科':'莫斯科，俄罗斯','新加坡':'新加坡','东京':'东京，日本','首尔':'首尔，韩国','洛杉矶':'洛杉矶，美国'};
const cities=new Set('北京 上海 杭州 南京 成都 深圳 苏州 东莞 武汉 西安 佛山 广州 重庆 青岛 宁波 厦门 石家庄 无锡 金华 珠海 长沙 郑州 天津 大连 济南 合肥 福州 沈阳 南昌 昆明 温州 常州 嘉兴 贵阳 泉州 海口 保定 惠州 中山 绍兴 南宁 南通 太原 哈尔滨 吉林 长春 廊坊 兰州 安顺'.split(' '));
function place(list){
  return [...new Set(list.filter(Boolean).map(x=>x.trim()).map(x=>locations[x]||(cities.has(x.replace(/市$/,''))?x+'，中国大陆':x)))].join('; ');
}
function unique(rows){
  const jobs=new Map();
  for(const row of rows){
    if(!/^\d+$/.test(row[0])||!row[1]?.trim()||!row[2])continue;
    row[1]=row[1].trim();
    jobs.set(row[0],row);
  }
  if(!jobs.size)throw Error('缺少有效职位');
  return [...jobs.values()];
}
export async function netease(){
  const url='https://hr.163.com/job-list.html';
  const posts=await pages(currentPage=>post('https://hr.163.com/api/hr163/position/queryPage',{currentPage,pageSize:200}));
  const rows=unique(posts.map(p=>[String(p.id),p.name,place(p.workPlaceNameList||[]),Number.isSafeInteger(p.updateTime)&&p.updateTime>0?new Date(p.updateTime).toISOString():'','','']));
  return {token:'neteasecn',name:'网易',url,template:'https://hr.163.com/job-detail.html?id={id}&lang=zh',rows};
}
export async function oppo(){
  const url='https://career.oppo.com/recruitment/post?recruitType='+social;
  const posts=await pages(pageNum=>post('https://career.oppo.com/ats-candidate-api/open-api/position/queryPositionList',{pageNum,pageSize:100,publishName:'',recruitTypeList:[social],jobTypeList:[],workCityCodeList:[]},{'Tenant-Id':'1000'}));
  const rows=unique(posts.filter(p=>p.recruitType===social&&p.jobSecret!=='Y').map(p=>[String(p.positionId),p.publishName||p.jobName,place((p.workCityName||'').split(/[,，]/)),/^\d{4}-\d{2}-\d{2}$/.test(p.publishDate)?p.publishDate:'','','']));
  return {token:'oppocn',name:'OPPO',url,template:'https://career.oppo.com/recruitment/post/{id}?recruitType='+social,rows};
}
export async function collect(token){
  if(token)return token==='neteasecn'?[await netease()]:token==='oppocn'?[await oppo()]:[];
  const list=await Promise.allSettled([netease(),oppo()]);
  return list.filter(item=>item.status==='fulfilled').map(item=>item.value);
}

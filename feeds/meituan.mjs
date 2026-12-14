const origin='https://zhaopin.meituan.com';
const areas=/^(?:七台河市|三亚市|上海市|上饶市|东莞市|中山市|临汾市|临沂市|乌兰察布市|乌海市|乌鲁木齐市|乐山市|九江市|伊春市|佛山市|佳木斯市|保定市|六盘水市|兰州市|内江市|凉山彝族自治州|包头市|北京市|南京市|南充市|南宁市|南昌市|南通市|厦门市|双鸭山市|台州市|合肥市|吉安市|吉林市|呼和浩特市|哈尔滨市|唐山市|商丘市|嘉兴市|大庆市|大理白族自治州|大连市|天津市|太原市|威海市|宁波市|安康市|安阳市|安顺市|宜宾市|宜昌市|宜春市|宝鸡市|宣城市|宿州市|宿迁市|山南市|巴中市|巴彦淖尔市|常州市|常德市|广元市|广安市|广州市|廊坊市|延安市|开封市|张家口市|徐州市|德宏傣族景颇族自治州|德阳市|怀化市|惠州市|成都市|扬州市|承德市|拉萨市|揭阳市|攀枝花市|无锡市|日喀则市|日照市|昆明市|昌都市|晋城市|本溪市|来宾市|杭州市|林芝市|柳州市|桂林市|梅州市|榆林市|武汉市|毕节市|汉中市|汕头市|江门市|沈阳市|沧州市|泉州市|泰安市|泰州市|泸州市|洛阳市|济南市|济宁市|海口市|淄博市|淮安市|深圳市|清远市|温州市|渭南市|湖州市|湛江市|滁州市|滨州市|潍坊市|潮州市|烟台市|牡丹江市|珠海市|甘孜藏族自治州|盐城市|眉山市|石家庄市|福州市|秦皇岛市|绍兴市|绥化市|绵阳市|聊城市|肇庆市|自贡市|芜湖市|苏州市|茂名市|莆田市|营口市|蚌埠市|衡水市|衡阳市|襄阳市|西双版纳傣族自治州|西宁市|西安市|贵阳市|资阳市|赣州市|赤峰市|辽阳市|达州市|运城市|连云港市|通辽市|遂宁市|遵义市|那曲市|邯郸市|郑州市|鄂尔多斯市|酒泉市|重庆市|金华市|铜仁市|铜陵市|银川市|镇江市|长春市|长沙市|阜阳市|阿坝藏族羌族自治州|阿里地区|青岛市|鞍山市|马鞍山市|驻马店市|鸡西市|鹤岗市|黄冈市|黑河市|黔东南苗族侗族自治州|黔南布依族苗族自治州|黔西南布依族苗族自治州|齐齐哈尔市|北京市?|上海市?|深圳市?|广州市?|杭州市?|成都市?|重庆市?|南京市?|长沙市?|武汉市?|西安市?|天津市?|青岛市?|郑州市?|厦门市?|济南市?|福州市?|苏州市?|宁波市?|大连市?|无锡市?|东莞市?|沈阳市?|石家庄市?|合肥市?|南昌市?|贵阳市?|昆明市?|佛山市?|泉州市?|珠海市?|哈尔滨市?|温州市?|常州市?|南宁市?|太原市?|长春市?|南通市?|兰州市?|乌鲁木齐市?|呼和浩特市?|银川市?|中山市?)$/;
const overseas={'圣保罗':'巴西 Brazil','利雅得':'沙特阿拉伯 Saudi Arabia','吉达':'沙特阿拉伯 Saudi Arabia','达曼':'沙特阿拉伯 Saudi Arabia','延布':'沙特阿拉伯 Saudi Arabia','吉隆坡':'马来西亚 Malaysia','迪拜':'阿联酋 United Arab Emirates','多哈':'卡塔尔 Qatar','科威特城':'科威特 Kuwait','麦纳麦':'巴林 Bahrain','香港特别行政区':'中国香港'};
function formatLocation(cities){
 const local=cities.filter(x=>areas.test(x));
 const remote=cities.filter(x=>!areas.test(x)).map(x=>overseas[x]?x+'，'+overseas[x]:x);
 if(local.length)remote.unshift(local.join('、')+'，中国大陆');
 return remote.join('; ');
}
async function query(pageNo,token){
 const jobType=token?(token==='mtsocial'?['3']:['1','2']).map(code=>({code,subCode:[]})):[];
 const response=await fetch(origin+'/api/official/job/getJobList',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({page:{pageNo,pageSize:100},jobShareType:'1',keywords:'',cityList:[],department:[],jobType}),signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Meituan unavailable');
 const {data}=await response.json();
 if(!data?.list?.length||!data?.page?.totalPage)throw Error('No jobs');
 return data;
}
export async function collect(token){
 if(token&&!['mtsocial','mtcampus'].includes(token))return [];
 const first=await query(1,token);
 const n=first.page.totalPage;
 if(n>60)throw Error('Unexpected page count');
 const pages=[first];
 for(let i=2;i<=n;i+=4)pages.push(...await Promise.all(Array.from({length:Math.min(4,n-i+1)},(_,j)=>query(i+j,token))));
 const feeds=new Map(),seen=new Set();
 for(const {list} of pages)for(const r of list){
  const id=r.jobUnionId;
  if(!/^\d+$/.test(id)||seen.has(id)||!r.name?.trim()||r.jobStatus!=='000'||!['1','2','3'].includes(r.jobType))continue;
  const cities=(r.cityList||[]).map(c=>c.name).filter(Boolean);
  if(!cities.length)continue;
  const channel=r.jobType==='3'?'social':'campus',key='mt'+channel;
  if(token&&token!==key)continue;
  if(!feeds.has(key))feeds.set(key,{token:key,name:'美团'+(channel==='social'?'社招':'校招及实习'),url:origin+'/web/'+channel,template:origin+'/web/position/detail?jobUnionId={id}&jobShareType=1&highlightType='+channel,rows:[]});
  const location=formatLocation(cities);
  feeds.get(key).rows.push([String(id),r.name.trim(),location,r.refreshTime?new Date(r.refreshTime).toISOString():'','','']);seen.add(id);
 }
 return [...feeds.values()];
}

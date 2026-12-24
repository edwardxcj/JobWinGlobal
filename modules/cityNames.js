import { mainlandCities } from './mainland.js';
import { intlCities } from './intlCities.js';

const markets = {
  CN:'中国大陆', HK:'港澳台', MO:'港澳台', TW:'港澳台', AU:'澳大利亚', SG:'新加坡',
  US:'美国', GB:'英国', CA:'加拿大', JP:'日本', CH:'瑞士',
};
const eea = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IS IE IT LV LI LT LU MT NL NO PL PT RO SK SI ES SE'.split(' '));
export function placeArea(id) {
  return markets[id] || (eea.has(id)?'欧洲经济区':'海外');
}

// Shared names for country inference, location filtering and city selection.
// Only employer-provided job locations are parsed here.
const alternate = {
  乌鲁木齐:['urumqi','urumchi'], 呼和浩特:['hohhot'], 鄂尔多斯:['ordos'], 拉萨:['lhasa'],
  日喀则:['shigatse'], 林芝:['nyingchi'], 昌都:['chamdo'], 那曲:['nagqu'],
  喀什:['kashgar'], 吐鲁番:['turpan'], 哈密:['kumul'], 克拉玛依:['karamay'],
  吕梁:['luliang'], 西安:['xi an'], 济南:['ji nan'], 兴安盟:['xinganmeng'], 阿里:['ngari'],
  海南州:['海南藏族自治州'], 迪庆:['香格里拉'], 延边:['延吉'], 恩施:['恩施州'],
  西双版纳:['景洪'], 黔东南:['凯里'], 黔南:['都匀'], 黔西南:['兴义'], 湘西:['吉首'],
  伊犁:['ili','伊宁'], 德宏:['芒市'], 红河:['蒙自'], 凉山:['西昌'], 甘孜:['康定'],
  苏州:['昆山','常熟','太仓','张家港','kunshan'], 无锡:['江阴','宜兴'], 杭州:['建德'],
  金华:['义乌','永康','东阳','yiwu'], 宁波:['慈溪','余姚'], 嘉兴:['桐乡','海宁','平湖市'],
  湖州:['安吉县'], 雄安新区:['雄安','容城县','安新县','xiong an'],
  泉州:['晋江市','石狮市'], 温州:['乐清','瑞安'], 青岛:['胶州','平度'], 福州:['福清'],
  上海:['浦东新区'], 北京:['海淀区','大兴区'], 深圳:['福田区','罗湖区','龙岗区'],
};
export const cityNames = [
  ...mainlandCities.map(([name,en])=>['CN',name,en,...(alternate[name]||[])]),
  ...Object.entries(intlCities).flatMap(([id,rows])=>rows.map(([name,,,en,extras=[]])=>[id,name,en,...extras])),
];

const homonyms = {
  suzhou:[['苏州','jiangsu','江苏'],['宿州','anhui','安徽']],
  fuzhou:[['福州','fujian','福建'],['抚州','jiangxi','江西']],
  taizhou:[['台州','zhejiang','浙江'],['泰州','jiangsu','江苏']],
  yichun:[['宜春','jiangxi','江西'],['伊春','heilongjiang','黑龙江']],
  yulin:[['榆林','shaanxi','陕西'],['玉林','guangxi','广西']],
};
function resolve(key, segment) {
  if(!Object.hasOwn(homonyms,key))return lookup.get(key);
  const options=homonyms[key];
  const match=options.find(([,en,zh])=>segment.includes(en)||segment.includes(zh));
  // Keep the existing standalone Suzhou and Fuzhou search defaults.
  return match?.[0] || (key==='suzhou'||key==='fuzhou'?options[0][0]:'');
}
const lookup=new Map();
const official=new Set();
for(const [,name,...keys] of cityNames){
  official.add(name);
  for(const key of [name,...keys])if(!lookup.has(key))lookup.set(key,name);
}
const ordered=[...lookup.keys()].sort((a,b)=>b.length-a.length);
const chinese=ordered.filter(s=>/[\u3400-\u9fff]/.test(s));
const latin=ordered.filter(s=>/^[a-z ]+$/.test(s));
// Longest names take priority, e.g. 马鞍山 over 鞍山.
const tokens=new RegExp(chinese.join('|')+'|\\b(?:'+latin.join('|')+')\\b','gu');
const locationIndex=new Map();
function parseLocation(location) {
  const result=new Set();
  const text=location.replace(/朝阳区|中山区|中山路|中山大道|阿里巴巴|格里尔/g,' ').replace(/新北区/g,'常州市')
    .replace(/臺/g,'台').replace(/縣/g,'县').replace(/園/g,'园').replace(/蓮/g,'莲').replace(/義/g,'义')
    .replace(/[.\-‐‑–—]+/g,' ').replace(/\s+/g,' ');
  for(const part of text.split(/[;；|\/、]+/)){
    for(const key of part.match(tokens)||[]){
      const name=resolve(key,part);
      if(name)result.add(name);
    }
  }
  return result;
}
// The returned set is shared with the city filter. Treat it as read-only.
export function indexedCities(location) {
  if(!locationIndex.has(location)){
    if(locationIndex.size>=12000)locationIndex.clear();
    locationIndex.set(location,parseLocation(location));
  }
  return locationIndex.get(location);
}
// Undefined means that this is a free-text search or a legacy city alias.
export function indexedCityMatch(location, city) {
  const key=lookup.has(city)?city:city.replace(/市$/,'');
  if(!lookup.has(key))return undefined;
  // A narrower manual search for a county or district must stay narrow.
  if(!official.has(key) && /[\u3400-\u9fff]/.test(key))return undefined;
  const names=indexedCities(location);
  if(Object.hasOwn(homonyms,key))return homonyms[key].some(([name])=>names.has(name))||new RegExp('\\b'+key+'\\b').test(location);
  return names.has(lookup.get(key));
}

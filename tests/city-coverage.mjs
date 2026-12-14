import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mainlandCities} from '../modules/mainland.js';
import {intlCities} from '../modules/intlCities.js';
import {nearbyCity} from '../modules/nearby.js';
import {locateRegion} from '../modules/geolocate.js';
import {matchesJob} from '../modules/live.js';
import {jobCountries} from '../modules/countries.js';
import {placeArea} from '../modules/cityNames.js';

const world=JSON.parse(readFileSync(new URL('../data/world.json',import.meta.url)));
const match=(location,city,region='')=>matchesJob({location,title:'测试'},{city,region});
const centers=new Set();
function check(id,city,latitude,longitude) {
  assert(!centers.has(city),city);
  centers.add(city);
  const coords={latitude,longitude,accuracy:50};
  assert.equal(locateRegion(world,coords)?.id,id,city);
  assert.equal(nearbyCity(id,coords),city,city);
  assert(jobCountries({location:city}).includes(id),city);
  assert(match(city,city,placeArea(id)),city);
}
const provinceHints=['yichun','suzhou','taizhou','fuzhou','yulin'];
for(const [city,en,province,lat,lon] of mainlandCities){
  check('CN',city,lat,lon);
  const location=provinceHints.includes(en)?en+', '+province:en;
  assert(match(location,city,'中国大陆'),city+' / '+location);
}
assert.equal(mainlandCities.length,370);
for(const [id,rows] of Object.entries(intlCities)){
  for(const [city,lat,lon,en,alternatives=[]] of rows){
    check(id,city,lat,lon);
    for(const location of [en,...alternatives]){
      assert(match(location,city,placeArea(id)),city+' / '+location);
    }
  }
}
for(const [location,yes,no] of [
  ['吉林省吉林市昌邑区','吉林市','长春'],['马鞍山市','马鞍山','鞍山'],
  ['常州市新北区','常州','新北'],['北京市朝阳区','北京','朝阳'],
  ['广西贵港市桂平市，中国大陆','贵港','南宁'],['昆山市','苏州','宿州'],
  ['Suzhou, Anhui','宿州','苏州'],['Taizhou, Zhejiang','台州','泰州'],
  ['Fuzhou, Jiangxi','抚州','福州'],['Yulin, Guangxi','玉林','榆林'],
  ['新疆乌鲁木齐市','乌鲁木齐','伊犁'],['雄安新区','雄安新区','保定'],
  ['New Taipei City','新北','台北'],['臺中市','台中','台北'],
  ['Nanning, Guangxi','南宁','贵港'],['石家庄市 / 济南市','济南','济宁'],
]){
  assert(match(location,yes),location+' → '+yes);
  assert(!match(location,no),location+' mistaken for '+no);
}
for(const [location,city] of [['吉林省','吉林市'],['广东省','广州'],['海南省','海南州'],
   ['全国，中国大陆','北京'],['China - Remote','上海'],['金华市','义乌'],['苏州市','昆山']]){
  assert(!match(location,city),location+' must not be expanded to '+city);
}
for(const city of ['济南','石家庄','苏州','昆明']){
  assert(match('济南市、石家庄 / 苏州，昆明，中国大陆',city));
}
// A location far outside the old 30 km downtown radius is still in the municipality.
assert.equal(nearbyCity('CN',{latitude:40.376,longitude:116.836,accuracy:45}),'北京');
console.log('Verified '+centers.size+' mainland and additional international city centers, multilingual job filters, homonyms and multi-place jobs.');

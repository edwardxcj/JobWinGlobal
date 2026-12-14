import assert from 'node:assert/strict';
import {nearbyCity} from '../modules/nearby.js';
import {matchesJob} from '../modules/live.js';

// Fixed public city coordinates only. No geolocation permissions or network.
const find = (id, latitude, longitude, accuracy = 50) =>
  nearbyCity(id, {latitude, longitude, accuracy});
const fixtures = [
  ['CN',39.904,116.407,'北京','Beijing'], ['CN',31.230,121.474,'上海','Shanghai'],
  ['CN',22.543,114.058,'深圳','Shenzhen'], ['CN',23.129,113.264,'广州','Guangzhou'],
  ['CN',23.022,113.121,'佛山','Foshan'], ['CN',31.299,120.585,'苏州','Suzhou'],
  ['CN',22.271,113.577,'珠海','Zhuhai'], ['CN',30.572,104.067,'成都','Chengdu'],
  ['HK',22.319,114.169,'香港','Hong Kong'], ['MO',22.199,113.544,'澳门','Macau'],
  ['TW',25.033,121.565,'台北','Taipei'], ['JP',35.676,139.650,'东京','Tokyo'],
  ['SG',1.352,103.820,'新加坡','Singapore'], ['IN',12.972,77.595,'班加罗尔','Bengaluru'],
  ['AU',-33.869,151.209,'悉尼','Sydney'], ['AU',-37.814,144.963,'墨尔本','Melbourne'],
  ['AU',-27.470,153.025,'布里斯班','Brisbane'], ['AU',-31.951,115.861,'珀斯','Perth'],
  ['AU',-34.929,138.601,'阿德莱德','Adelaide'], ['AU',-35.281,149.130,'堪培拉','Canberra'],
  ['AU',-42.882,147.327,'霍巴特','Hobart'], ['GB',51.507,-.128,'伦敦','London'],
  ['GB',51.237,-.571,'吉尔福德','Guildford'], ['US',40.713,-74.006,'纽约','NYC'],
  ['US',37.386,-122.084,'山景城','Mountain View'], ['US',37.354,-121.955,'圣克拉拉','Santa Clara'],
  ['US',37.323,-122.032,'库比蒂诺','Cupertino'], ['US',37.369,-122.036,'桑尼维尔','Sunnyvale'],
];
for (const [id, lat, lon, name, location] of fixtures) {
  const city = find(id, lat, lon);
  assert.equal(city, name);
  assert(matchesJob({title:'Designer', location}, {city}), name);
}

assert.equal(find('CN',23.0895,113.2205), '广州'); // Within Guangzhou despite similar distances to both centers
assert.equal(find('CN',23.100,113.241,50), '广州');
assert.equal(find('CN',23.100,113.241,3000), ''); // accuracy overlaps the midpoint
assert.equal(find('US',37.338,-121.886), '圣何塞');
assert.equal(find('CN',33.638,116.976), '宿州');
assert.equal(find('CN',40.19,116.386,50), '北京');
assert.equal(find('CN',40.19,116.386,2000), '北京'); // Within the city even beyond 30 km
for (const args of [
  ['FR',46.204,6.143], ['CN',0,0], ['AU',0,0], ['NZ',-33.869,151.209],
  ['constructor',39.904,116.407], [null,39.904,116.407], ['CN',39.904,116.407,5001],
  ['CN',39.904,116.407,-1], ['CN',39.904,116.407,null], ['CN',39.904,116.407,Infinity],
  ['CN','39.904',116.407], ['CN',NaN,116.407], ['CN',39.904,116.407-360],
]) assert.equal(find(...args), '', JSON.stringify(args));
assert.equal(nearbyCity('CN', null), '');
assert.equal(nearbyCity('CN', {latitude:39.904, longitude:116.407}), '');
console.log(fixtures.length+' city suggestions, job aliases, proximity, ambiguity and invalid fixes passed.');

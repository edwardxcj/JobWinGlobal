// Approximate search anchors, rounded to 0.001°. Names match live.js city filters.
// Natural Earth Populated Places 1:10m v5.1.2 (public domain)
// https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/
// Five additions from Wikidata (CC0) — Guildford Q213465, Santa Clara Q159260,
// Mountain View Q486860 (downtown ZIP 94041), Sunnyvale Q208459, Cupertino Q189471.
// [name, latitude, longitude, optional smaller radius in km for close Silicon Valley towns]
const nearbyCenters = {
  CN: [
    ['北京',39.931,116.386], ['上海',31.218,121.435], ['广州',23.147,113.323],
    ['深圳',22.554,114.120], ['杭州',30.252,120.168], ['成都',30.672,104.068],
    ['南京',32.052,118.778], ['武汉',30.582,114.268], ['苏州',31.302,120.618],
    ['西安',34.277,108.893], ['重庆',29.567,106.593], ['天津',39.132,117.198],
    ['长沙',28.202,112.968], ['郑州',34.757,113.663], ['青岛',36.092,120.328],
    ['厦门',24.452,118.078], ['宁波',29.882,121.548], ['合肥',31.852,117.278],
    ['大连',38.925,121.628], ['无锡',31.582,120.298], ['东莞',23.051,113.743],
    ['珠海',22.279,113.566], ['佛山',23.032,113.118], ['福州',26.082,119.298],
  ],
  AU: [
    ['悉尼',-33.918,151.183], ['墨尔本',-37.818,144.973], ['布里斯班',-27.453,153.033],
    ['珀斯',-31.953,115.838], ['阿德莱德',-34.933,138.598], ['堪培拉',-35.283,149.129],
    ['霍巴特',-42.850,147.295],
  ],
  SG: [['新加坡',1.295,103.854]],
  US: [
    ['纽约',40.752,-73.982], ['旧金山',37.769,-122.417], ['西雅图',47.572,-122.342],
    ['奥斯汀',30.269,-97.745], ['波士顿',42.332,-71.072], ['洛杉矶',33.992,-118.182],
    ['芝加哥',41.832,-87.752], ['华盛顿',38.901,-77.011], ['山景城',37.389,-122.080,5],
    ['圣克拉拉',37.350,-121.967,5], ['库比蒂诺',37.318,-122.042,5], ['帕萨迪纳',34.160,-118.139],
    ['尔湾',33.680,-117.830], ['达拉斯',32.822,-96.842], ['桑尼维尔',37.369,-122.037,5],
    ['波特兰',45.522,-122.682],
  ],
  GB: [
    ['伦敦',51.502,-0.119], ['曼彻斯特',53.502,-2.250], ['爱丁堡',55.948,-3.219],
    ['卡迪夫',51.500,-3.225], ['吉尔福德',51.235,-0.575],
  ],
  CA: [
    ['温哥华',49.275,-123.124], ['多伦多',43.702,-79.422], ['蒙特利尔',45.502,-73.585],
    ['渥太华',45.419,-75.702],
  ],
  JP: [['东京',35.687,139.749], ['大阪',34.752,135.458]],
  NL: [['阿姆斯特丹',52.352,4.915]],
  DE: [['柏林',52.524,13.400], ['慕尼黑',48.132,11.573]],
  FR: [['巴黎',48.869,2.331]],
  SE: [['斯德哥尔摩',59.353,18.095]],
  IE: [['都柏林',53.335,-6.251]],
  ES: [['马德里',40.402,-3.685]],
  IT: [['米兰',45.472,9.203]],
  CH: [['苏黎世',47.382,8.548], ['日内瓦',46.210,6.140]],
  KR: [['首尔',37.568,126.998]],
  AE: [['迪拜',25.232,55.278]],
  MY: [['吉隆坡',3.169,101.698]],
  BR: [['圣保罗',-23.557,-46.627]],
  PH: [['马尼拉',14.606,120.980]],
  TH: [['曼谷',13.752,100.515]],
  IN: [['孟买',19.019,72.855], ['班加罗尔',12.972,77.558]],
  MX: [['墨西哥城',19.444,-99.133]],
  HK: [['香港',22.307,114.183]],
  TW: [['台北',25.036,121.568]],
  MO: [['澳门',22.203,113.545]],
};

// Only suggest a filter within the region already resolved by locateRegion.
export function nearbyCity(id, coords) {
  const {latitude, longitude, accuracy} = coords || {};
  if (typeof id !== 'string' || !Object.hasOwn(nearbyCenters, id) ||
      ![latitude, longitude, accuracy].every(Number.isFinite) ||
      Math.abs(latitude) >= 90 || Math.abs(longitude) > 180 ||
      accuracy < 0 || accuracy > 5000) return '';

  const rad = Math.PI / 180;
  const uncertainty = accuracy / 1000;
  let nearest = Infinity, second = Infinity, suggestion = '';
  for (const [name, lat, lon, radius = 30] of nearbyCenters[id]) {
    const h = Math.sin((lat - latitude) * rad / 2) ** 2 +
      Math.cos(latitude * rad) * Math.cos(lat * rad) * Math.sin((lon - longitude) * rad / 2) ** 2;
    const km = 2 * 6371 * Math.asin(Math.sqrt(Math.min(1, h)));
    if (km < nearest) {
      second = nearest;
      nearest = km;
      suggestion = km + uncertainty <= radius ? name : '';
    } else if (km < second) second = km;
  }
  // A fix can move closer to one center and farther from another by its full error.
  return second - nearest > Math.max(2, 2 * uncertainty) ? suggestion : '';
}

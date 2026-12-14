import { cityNames } from './cityNames.js';
// 只解析招聘站点的工作地点。ISO 3166-1 两位代码用于与本地底图关联。
// 国家、地区名取自本机 Intl，另兼容站点常见别名。地区范围、时区和公司地址不能代替工作地点。
const iso = new Set((
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ ' +
  'CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR ' +
  'GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP ' +
  'KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ ' +
  'NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ ' +
  'TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS XK YE YT ZA ZM ZW'
).split(' '));
const usStates = new Set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC'.split(' '));
const caProvinces = new Set('AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(' '));
const auStates = new Set('ACT NSW NT QLD SA TAS VIC WA'.split(' '));
const cache = new Map();

function ascii(value) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').normalize('NFC')
    .replace(/ł/gi,'l').replace(/ø/gi,'o').replace(/đ/gi,'d')
    .replace(/\b([A-Z])\.([A-Z])\.(?:([A-Z])\.)?/gi, '$1$2$3');
}
function words(value) {
  return ascii(value).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
const names = new Map();
const ideograms = new Map();
function alias(code, kind, label) {
  const key = words(label);
  if (!key || key === 'unknown region') return;
  const table = /[\u3400-\u9fff]/u.test(key) ? ideograms : names;
  table.set(key, {code, kind});
}
function addGroup(kind, group) {
  for (const [code, list] of Object.entries(group))
    for (const name of list.split('|')) alias(code, kind, name);
}

if (typeof Intl.DisplayNames === 'function') {
  for (const lang of ['en','zh-Hans','zh-Hant']) {
    const labels = new Intl.DisplayNames(lang,{type:'region',fallback:'none'});
    for (const code of iso) {
      const label = labels.of(code);
      if (label && label !== code) {
        alias(code, 'country', label);
        if (label.includes('&')) alias(code, 'country', label.replaceAll('&','and'));
      }
    }
  }
}
addGroup('country', {
  US:'USA|US|United States|Unites States|United States of America|美国|美國',
  CA:'Canada|加拿大',GB:'United Kingdom|Great Britain|UK|英国|英國',
  HK:'Hong Kong|Hong Kong SAR|Hong Kong SAR China|Hong Kong China|Hongkong|中国香港|中國香港|香港',
  TW:'Taiwan|Taiwan China|Taiwan ROC|Taiwan Province of China|中国台北|中國台北|中國臺北|中国台湾|中國台灣|中國臺灣|台湾|台灣|臺灣',
  MO:'Macao|Macau|Macao SAR China|Macau China|中国澳门|中國澳門|澳门|澳門',
  CN:'China|Mainland China|China Mainland|PRC|中国大陆|中國大陸|中国内地|中国|中國',
  AU:'Australia|澳大利亚|澳洲', NZ:'New Zealand|新西兰|紐西蘭',
  IN:'India|印度', SG:'Singapore|新加坡', JP:'Japan|日本', KR:'Korea|Republic of Korea|South Korea|韩国|韓國',
  KP:'North Korea',ID:'Indonesia|印尼',MY:'Malaysia',TH:'Thailand',PH:'Philippines',VN:'Vietnam|Viet Nam',
  AE:'UAE|United Arab Emirates|阿联酋',SA:'Saudi Arabia|KSA',IL:'Israel',TR:'Turkey|Turkiye',
  DE:'Germany|Deutschland|德国',FR:'France|法国',IT:'Italia|Italy|意大利',ES:'Spain|España|西班牙',
  IE:'Ireland|Republic of Ireland|爱尔兰',NL:'Netherlands|Nederland|Holland|荷兰',BE:'Belgium|Belgique|België',
  CH:'Switzerland|Schweiz|Suisse|Svizzera|瑞士',AT:'Austria|Österreich',CZ:'Czechia|Czech Republic',
  PL:'Poland|Polska',DK:'Denmark|Danmark',SE:'Sweden|Sverige',NO:'Norway|Norge',FI:'Finland|Suomi',
  GR:'Greece',PT:'Portugal',RO:'Romania',RU:'Russia|Russian Federation',UA:'Ukraine',
  MX:'Mexico|墨西哥',BR:'Brazil|Brasil|巴西',AR:'Argentina',CO:'Colombia',CL:'Chile',CR:'Costa Rica',
  ZA:'South Africa',EG:'Egypt',KE:'Kenya',NG:'Nigeria',
  BA:'Bosnia and Herzegovina',CI:'Ivory Coast|Côte d’Ivoire|Cote dlvoire',CD:'Democratic Republic of the Congo|DR Congo|DRC',CG:'Republic of the Congo',
});
addGroup('region', {
  US:'Alabama|Alaska|Arizona|Arkansas|California|Colorado|Connecticut|Delaware|District of Columbia|Florida|Hawaii|Idaho|Illinois|Indiana|Iowa|Kansas|Kentucky|Louisiana|Maine|Maryland|Massachusetts|Michigan|Minnesota|Mississippi|Missouri|Montana|Nebraska|Nevada|New Hampshire|New Jersey|New Mexico|New York|North Carolina|North Dakota|Ohio|Oklahoma|Oregon|Pennsylvania|Rhode Island|South Carolina|South Dakota|Tennessee|Texas|Utah|Vermont|Virginia|Washington|West Virginia|Wisconsin|Wyoming|加州|加利福尼亚|德克萨斯|纽约州',
  CA:'Alberta|British Columbia|Manitoba|New Brunswick|Newfoundland|Labrador|Northwest Territories|Nova Scotia|Nunavut|Ontario|Prince Edward Island|Quebec|Saskatchewan|Yukon|安大略|不列颠哥伦比亚',
  AU:'New South Wales|Western Australia|Australian Capital Territory|Northern Territory|Queensland|South Australia|Tasmania|新南威尔士|维多利亚州',
  GB:'England|Scotland|Wales|Northern Ireland|英格兰|苏格兰|威尔士|北爱尔兰',
});
addGroup('city', {
  US:'NYC|New York City|SF|SSF|San Francisco|San Francsico|San Fransisco|San Francisco Bay Area|Bay Area|Silicon Valley|San Diego|Los Angeles|Los Angels|Santa Monica|Santa Barbara|Mountain View|Cupertino|San Mateo|Sunnyvale|Menlo Park|Palo Alto|Redwood City|Irvine|Manteca|Oakland|Sacramento|Berkeley|Pasadena|Long Beach|San Bernardino|Orange County|Fremont|Modesto|San Jose|Santa Clara|Carlsbad|Novato|Seattle|Bellevue|Bothell|Redmond|Kirkland|Portland|Phoenix|Las Vegas|Reno|Salt Lake City|Denver|Boulder|Provo|Austin|Houston|Dallas|Fort Worth|Plano|Irving|San Antonio|El Paso|Lubbock|Boston|Chicago|Pittsburgh|Philadelphia|St Louis|Indianapolis|Cincinnati|Columbus|Atlanta|Nashville|Minneapolis|Jacksonville|Cottonwood Heights|Tysons|Phillipsburg|Ventura|Detroit|Cleveland|Kansas City|Milwaukee|Orlando|Tampa|Miami|Brooklyn|Manhattan|Queens|Charlotte|Raleigh|Durham|Chapel Hill|Arlington|Baltimore|Washington DC|Conshohocken|Waltham|Ashburn|McLean|Rochester|Jersey City|Princeton|Buffalo|Newark|Little Rock|Omaha|Madison|Richmond|旧金山|三藩市|洛杉矶|纽约|西雅图|山景城|圣何塞|波士顿|奥斯汀|芝加哥|华盛顿|休斯敦|亚特兰大|迈阿密|达拉斯|费城',
  CA:'Toronto|Vancouver|Montreal|Ottawa|Quebec City|Calgary|Edmonton|Winnipeg|Halifax|Mississauga|Waterloo|Brampton|Burnaby|Saskatoon|Kitchener|多伦多|温哥华|蒙特利尔|渥太华|卡尔加里',
  GB:'London|Manchester|Edinburgh|Glasgow|Bristol|Oxford|Cambridge|Birmingham|Guildford|Cardiff|Belfast|Leeds|Liverpool|Reading|Nottingham|Brighton|Bournemouth|Basingstoke|Derby|Coventry|Leicester|Sheffield|Southampton|Newcastle upon Tyne|Dundee|Milton Keynes|伦敦|曼彻斯特|爱丁堡|剑桥|牛津',
  IE:'Dublin|Cork|Galway|Limerick|都柏林',
  AU:'Sydney|Melbourne|Mebourne|Brisbane|Perth|Adelaide|Canberra|Gold Coast|Darwin|Hobart|Parramatta|Wollongong|Geelong|悉尼|雪梨|墨尔本|布里斯班|珀斯|阿德莱德|堪培拉',
  NZ:'Auckland|Wellington|Christchurch|奧克蘭|奥克兰|惠灵顿',
  CN:'Beijing|Shanghai|Guangzhou|Shenzhen|Chengdu|Hangzhou|Suzhou|Foshan|Wuhan|Xian|Chongqing|Guangdong|Dongguan|Hefei|Xiamen|Nanjing|Tianjin|Qingdao|Jinan|Ningbo|Wuxi|Dalian|Changsha|Zhengzhou|Fuzhou|Zhuhai|Shenyang|Changchun|Haikou|Hainan|Harbin|Sichuan|Jiangsu|Zhejiang|Shandong|北京|上海|广州|深圳|杭州|成都|南京|武汉|苏州|西安|重庆|天津|长沙|郑州|青岛|厦门|宁波|合肥|大连|无锡|东莞|珠海|佛山|福州|广东|沈阳|哈尔滨',
  HK:'Kowloon|Kwun Tong|Hong Kong Island|New Territories|九龙|新界',
  TW:'Taipei|Taichung|Kaohsiung|Hsinchu|Tainan|Taoyuan|台北|臺北|台中|高雄|新竹',
  JP:'Tokyo|Osaka|Hiroshima|Fukuoka|Yokohama|Nagoya|Kyoto|Sapporo|Kobe|Hokkaido|Okinawa|Shibuya|Minato|东京|東京|大阪|京都|名古屋|横浜|札幌|広島|福岡',
  KR:'Seoul|Busan|Incheon|Pangyo|首尔|서울|서울특별시',
  IN:'Bangalore|Bengaluru|Gurugram|Gurgaon|Delhi|New Delhi|Mumbai|Navi Mumbai|Bombay|Hyderabad|Ahmedabad|Pune|Chennai|Noida|Kolkata|Kochi|Thane|Chandigarh|Jaipur|Lucknow|Surat|Indore|Coimbatore|Goa|Patna|Nagpur|Mysore|Telangana|Karnataka|Maharashtra|Haryana|Tamil Nadu|Uttar Pradesh|Kerala|孟买|班加罗尔|新德里|海得拉巴',
  PK:'Karachi|Lahore|Islamabad',BD:'Dhaka',LK:'Colombo',NP:'Kathmandu',
  PH:'Manila|Makati|Taguig|Quezon City|Cebu|Bonifacio Global City|Pasig|Palawan|马尼拉',
  TH:'Bangkok|Chiang Mai|Phuket|曼谷',MY:'Kuala Lumpur|Penang|Selangor|Petaling Jaya|吉隆坡',
  ID:'Jakarta|Jarkarta|Bali|Bandung|Surabaya|雅加达',VN:'Ho Chi Minh|Hanoi|Ha Noi|Da Nang|Saigon|胡志明|河内',
  KH:'Phnom Penh',UZ:'Tashkent',KZ:'Almaty|Astana',GE:'Tbilisi|Batumi',AM:'Yerevan',
  AE:'Dubai|Abu Dhabi|Sharjah|迪拜|阿布扎比', SA:'King Abdullah Economic City|Riyadh|Riyad|Jeddah|Dammam|利雅得',
  QA:'Doha',JO:'Amman',LB:'Beirut',IL:'Tel Aviv|Haifa|Herzliya|Petah Tikva|Ramat Gan|特拉维夫',
  TR:'Istanbul|Ankara|Izmir|伊斯坦布尔',
  DE:'Berlin|Munich|München|Frankfurt|Hamburg|Cologne|Köln|Stuttgart|Düsseldorf|Dusseldorf|Dresden|Leipzig|Hannover|Bonn|Nuremberg|Nürnberg|Heidelberg|Karlsruhe|Potsdam|Bavaria|Witten|柏林|慕尼黑|法兰克福|汉堡',
  FR:'Paris|Lyon|Bordeaux|Marseille|Toulouse|Lille|Nantes|Nice|Strasbourg|Montpellier|Grenoble|Ile de France|巴黎|里昂',
  NL:'Amsterdam|Utrecht|Eindhoven|Rotterdam|The Hague|Den Haag|Delft|Hilversum|阿姆斯特丹',
  BE:'Brussels|Bruxelles|Brussel|Antwerp|Antwerpen|Ghent|Gent|布鲁塞尔',
  CH:'Zurich|Geneva|Genève|Basel|Bern|Lausanne|Zug|苏黎世|日内瓦',
  ES:'Madrid|Barcelona|Valencia|Malaga|Sevilla|Seville|Bilbao|马德里|巴塞罗那',
  IT:'Milan|Milano|Rome|Roma|Firenze|Florence|Turin|Torino|Bologna|Venice|Naples|米兰|罗马',
  PT:'Lisbon|Lisboa|Porto|Aveiro|里斯本',AT:'Vienna|Wien|Graz|维也纳',
  DK:'Copenhagen|København|Aarhus|哥本哈根',NO:'Oslo|Bergen|奥斯陆',FI:'Helsinki|Espoo|Tampere|赫尔辛基',
  SE:'Stockholm|Gothenburg|Göteborg|Malmö|斯德哥尔摩',IS:'Reykjavik',
  PL:'Warsaw|Warszawa|Kraków|Cracow|Wrocław|Gdańsk|Poznań|Łódź|Katowice|华沙',
  CZ:'Prague|Praha|Brno|布拉格',SK:'Bratislava',HU:'Budapest|布达佩斯',RO:'Bucharest|Bucuresti|Cluj Napoca|Iasi',
  BG:'Sofia',GR:'Athens|Thessaloniki|雅典',RS:'Belgrade|Beograd|Novi Sad',HR:'Zagreb',SI:'Ljubljana',
  EE:'Tallinn',LV:'Riga',LT:'Vilnius|Kaunas',RU:'Moscow|Saint Petersburg|莫斯科',UA:'Kyiv|Kiev|Lviv|Odesa|基辅',
  MX:'Mexico City|Ciudad de México|CDMX|Guadalajara|Monterrey|Tijuana|墨西哥城',
  CR:'Heredia',BR:'São Paulo|São José dos Campos|Rio de Janeiro|Belo Horizonte|Curitiba|Porto Alegre|Brasília|Campinas|Florianópolis|圣保罗|里约热内卢',
  CO:'Bogotá|Medellín|Barranquilla|Cali|波哥大',AR:'Buenos Aires|Cordoba|布宜诺斯艾利斯',
  CL:'Santiago',PE:'Lima',UY:'Montevideo',EC:'Quito',PR:'San Juan',
  ZA:'Limpopo|Polokwane|Johannesburg|Cape Town|Durban|Pretoria|约翰内斯堡|开普敦',EG:'Cairo|Giza|开罗',
  NG:'Lagos|Abuja|拉各斯',KE:'Nairobi|Mombasa|内罗毕',GH:'Accra',MA:'Casablanca|Rabat|Marrakesh',
  ET:'Addis Ababa',UG:'Kampala',TN:'Tunis',TZ:'Dar es Salaam',SN:'Dakar',CI:'Abidjan',RW:'Kigali',
});

// Preserve explicit country names and existing regional conventions.
for (const [id,...keys] of cityNames) {
  for (const key of keys) {
    const normalized=words(key);
    if (!names.has(normalized) && !ideograms.has(normalized)) alias(id,'city',key);
  }
}
// 单独出现的 Georgia 可能是国家也可能是美国州。省、州缩写必须结合邻近地名解读。
names.delete('georgia');
const eastAsian = new RegExp([...ideograms.keys()].sort((a,b) => b.length-a.length).join('|'), 'gu');
const maxWords = Math.max(...[...names.keys()].map(n => n.split(' ').length));
const aliases = new Map(Object.entries({
  GBR:'GB', ENG:'GB', CAN:'CA', AUS:'AU', NZL:'NZ', IND:'IN', JPN:'JP', DEU:'DE', FRA:'FR', CHN:'CN',
  KOR:'KR', BRA:'BR', MEX:'MX', POL:'PL', SGP:'SG', CHE:'CH',
}));
function recognize(part) {
  const key = words(part);
  if (!key) return {};
  if (key === 'georgia') return {kind:'georgia'};
  if (/^(?:in office|in person|remote in|on site|work from home)$/.test(key) || key==='in' && !part.includes('IN')) return {};
  const found = [];
  if (/[\u3400-\u9fff]/.test(key)) {
    for (const name of key.match(eastAsian) || []) found.push(ideograms.get(name));
  }
  const tokens = key.split(' ');
  // 最长词组优先，避免把 New Mexico 判为 Mexico，或把 Northern Ireland 判为 Ireland。
  for (let i=0; i<tokens.length;) {
    let take = Math.min(maxWords, tokens.length-i);
    while (take > 0) {
      const match = names.get(tokens.slice(i,i+take).join(' '));
      if (match) { found.push(match); break; }
      take--;
    }
    i += take || 1;
  }
  if (found.length) {
    const kind = ['country','region','city'].find(k=>found.some(x=>x.kind===k));
    const codes = [...new Set(found.filter(x=>x.kind===kind).map(x=>x.code))];
    return {kind, codes};
  }
  // 只单独解析明确的缩写。不将普通英文介词 in / at / to 或区域 SEA 当作国家。
  const short = key.replace(/\b(remote|only|hybrid|onsite|office|worksite|based|friendly|work|home|select locations)\b/g,'').trim();
  const code = short.toUpperCase();
  if (aliases.has(code)) return {kind:'country',codes:[aliases.get(code)]};
  if (code==='TOR') return {kind:'city',codes:['CA']};
  if (['CHI','ATL','SFO'].includes(code)) return {kind:'city',codes:['US']};
  const postal = key.match(/^([a-z]{2}) \d{5}(?: |$)/);
  if (postal && usStates.has(postal[1].toUpperCase())) return {kind:'region',codes:['US']};
  const state = key.match(/^([a-z]{2}) (?:office|on site|hybrid|remote|based)/);
  if (state && usStates.has(state[1].toUpperCase())) return {kind:'abbr',abbr:state[1].toUpperCase()};
  if (/^[A-Z]{2,3}$/.test(code) && (short===key || part.includes(code))) return {kind:'abbr',abbr:code};
  return {};
}
function inferAbbr(code, previous, next) {
  const before = previous?.codes?.at(-1), after = next?.codes?.[0];
  if (code==='CH' && before==='CN') return 'CN'; // 例如招聘方的 Shanghai, CH。
  if (code==='WA' && before==='AU') return 'AU';
  if (code==='CA') {
    if (before==='CA' || after==='CA') return 'CA';
    if (previous?.kind==='city' || before==='US' || after==='US' || (previous?.text && !previous?.mode)) return 'US';
    return ''; // CA 单独使用有歧义。
  }
  if (code==='IL' && before==='IL') return 'IL';
  if (caProvinces.has(code) && (before==='CA' || after==='CA' || previous?.kind==='city' && code!=='NL')) return 'CA';
  if (auStates.has(code) && (before==='AU' || after==='AU' || code.length===3)) return 'AU';
  if (usStates.has(code) && before!==code && (previous?.kind==='city' || before==='US' ||
      after==='US' || (!before && previous?.text && !previous?.mode))) return 'US';
  if (['NY','TX','DC','FL','NJ','OH','PA'].includes(code)) return 'US';
  if (['NA','GA','TO','ME','AS','NO','OR','IS','BY','ON','AT','IT','BE','AM'].includes(code)) return '';
  return iso.has(code) ? code : '';
}

function infer(text) {
  const result = new Set();
  const cleaned = ascii(text)
    .replace(/新北区/g,'常州市').replace(/格里尔/g,'Greer').replace(/臺/g,'台').replace(/園/g,'园').replace(/蓮/g,'莲').replace(/義/g,'义')
    .replace(/内蒙古(?:自治区)?|內蒙古(?:自治區)?|\bInner Mongolia\b/gi,'中国大陆')
    .replace(/(延边|长白)朝鲜族自治[州县]|(海西|巴音郭楞|博尔塔拉|黄南|和布克赛尔|阜新|杜尔伯特)蒙古(?:族|族藏族)?自治[州县]/g,'中国大陆')
    .replace(/\b(?:except|excluding|not available in|not in|excludes|excluding locations)\b[^;|]*/gi, ' ')
    .replace(/\b(?:US|USA)\s*\/\s*CA\b/gi, 'US / Canada')
    .replace(/\b(?:Hong Kong|Macau|Macao|Taiwan)(?: SAR)?\s*,\s*(?:mainland )?China\b/gi, m=>m.split(',')[0])
    .replace(/\b(and|or)\s+remote\b/gi,'; remote')
    .replace(/\b(?:US|USA)\s+and\s+Canada\b/gi, 'US;Canada')
    .replace(/\b(China)\s*,\s*(Hong Kong|Macao|Macau|Taiwan)\b/gi, '$2')
    .replace(/\b(?:outside (?:of )?|not open to |other than )[^;|]*/gi, ' ')
    .replace(/\b(?:N\/?A)\b/g,'')
    .replace(/\b(london|dublin|cambridge|vancouver|melbourne|birmingham|perth|paris)\s+(ON|MA|WA|TX|FL|AL|CA|BC|OH)\b/gi, '$1, $2')
    .replace(/\bglobal\s*\((?=[A-Z]{2},)/gi,'')
    .replace(/(香港|澳门|澳門|台湾|台灣|臺灣)[，,]\s*中[国國]/g, '$1')
    // “城市 / 州 / 国家”中的州名有时与国家代码相同，例如巴西 Paraná 的 PR。
    .replace(/\s*[/,]\s*(?:AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO)\s*[/,]\s*(Brazil|Brasil)\b/g, ', $1')
    .replace(/\s*[/,]\s*(?:DC|CUN)\s*[/,]\s*Colombia\b/g, ', Colombia')
    .replace(/\b(Bosnia|Trinidad|Antigua|Saint Kitts|Sao Tome|Turks|St\.? Kitts|Heard|Saint Vincent|St\.? Vincent|Wallis|Saint Pierre|St\.? Pierre)\s*(?:&|and)\s+/gi, '$1 and ');
  for (const group of cleaned.split(/[;；|/+、•\n]+|\s+(?:or|&)\s+/i)) {
    // 城市与国家明确矛盾，保留在未定位列表，交给求职者核对原文。
    if (/^\s*Bangkok,\s*Malaysia\s*$/i.test(group)) continue;
    const parts = group.split(/[,，]/).map(raw => {
      const text = raw.trim();
      return {...recognize(text),text,mode:/\b(?:remote|hybrid|on[- ]?site|distributed|virtual|home based)\b/i.test(text)};
    });
    for (let i=0; i<parts.length; i++) {
      const part = parts[i], previous = parts[i-1], next = parts[i+1];
      if (part.kind==='abbr') {
        const code = inferAbbr(part.abbr, previous, next);
        if (code) part.codes = [code];
      } else if (part.kind==='georgia' && previous?.codes?.includes('US')) {
        part.codes = ['US'];
      }
    }
    for (let i=0; i<parts.length; i++) {
      const part = parts[i], next = parts[i+1];
      if (!part.codes) continue;
      // 显式国家或州省修正同名城市。例如 Vancouver, WA 和 London, Ontario。
      if (part.kind==='city' && next?.codes &&
          (next.kind==='region' || next.kind==='abbr' || next.kind==='country' && !next.mode && !next.codes.some(code=>['SG','HK','MO','LU'].includes(code)))) continue;
      for (const code of part.codes) result.add(code);
    }
  }
  return Object.freeze([...result]);
}

export function jobCountries(job) {
  const location = job?.location;
  if (typeof location !== 'string' || !location || location.length>8192) return [];
  if (!cache.has(location)) {
    if (cache.size >= 12000) cache.clear();
    cache.set(location, infer(location));
  }
  return cache.get(location);
}

import { titleZh } from './titles.js';
import { postingEnglish } from './contentLanguage.js';
import { postingLabel } from './localeJobs.js';
import { indexedCities, indexedCityMatch, placeArea } from './cityNames.js';
import { jobCountries } from './countries.js';
// Greenhouse Job Board API — https://docs.greenhouse.io/job-board
// 网页只在用户刷新时请求公开列表，表单和地点筛选留在本机。
// 每个自定义投递地址均来自该站公开职位的 absolute_url 字段，模板由开发时逐站核对。
export const jobBoards = Object.freeze([
  ['xpengmotors', '小鹏汽车 XPENG', 'chinese'],
  ['neteasegames', '网易游戏 NetEase Games', 'chinese'],
  ['byd', '比亚迪北美 BYD', 'chinese'],
  ['baidu', '百度美国 Baidu USA', 'chinese'],
  ['casetify', 'CASETiFY 中国香港', 'chinese'],
  ['tencent', '腾讯 Tencent', 'chinese','https://careers.tencent.com/jobdesc.html?postId={id}'],
  ['hipagesgroup', 'hipages Group', 'foreign'],
  ['ogilvyaus', 'Ogilvy Australia', 'foreign'],
  ['miqdigital', 'MiQ Digital', 'foreign'],
  ['fusionworldwide', 'Fusion Worldwide', 'foreign'],
  ['gitlab', 'GitLab', 'foreign'],
  ['anthropic', 'Anthropic', 'foreign'],
  ['reddit', 'Reddit', 'foreign'],
  ['2k', '2K', 'foreign'],
  ['accesso', 'accesso', 'foreign'],
  ['acommerce', 'aCommerce', 'foreign'],
  ['adjustjobs', 'Adjust', 'foreign'],
  ['adyen', 'Adyen', 'foreign'],
  ['affirm', 'Affirm', 'foreign'],
  ['agoda', 'Agoda', 'foreign'],
  ['airbnb', 'Airbnb', 'foreign', 'https://careers.airbnb.com/positions/{id}?gh_jid={id}'],
  ['airtable', 'Airtable', 'foreign'],
  ['alxafrica', 'ALX Africa', 'foreign'],
  ['applovin', 'AppLovin', 'foreign', 'https://boards.greenhouse.io/applovin/jobs/{id}?gh_jid={id}'],
  ['appsflyer', 'AppsFlyer', 'foreign', 'https://careers.appsflyer.com/jobs/position/{id}?gh_jid={id}'],
  ['asana', 'Asana', 'foreign', 'https://www.asana.com/jobs/apply/{id}?gh_jid={id}'],
  ['aspenviewtech', 'Aspenview Technology Partners', 'foreign'],
  ['authenticbrandsgroup', 'Authentic Brands Group', 'foreign'],
  ['calendly', 'Calendly', 'foreign'],
  ['canonical', 'Canonical', 'foreign'],
  ['careem', 'Careem', 'foreign', 'https://boards.greenhouse.io/careem/jobs/{id}?gh_jid={id}'],
  ['castrol', 'Castrol', 'foreign', 'https://job-boards.eu.greenhouse.io/castrol/jobs/{id}'],
  ['clara', 'Clara', 'foreign'],
  ['cloudbeds', 'Cloudbeds', 'foreign'],
  ['cloudflare', 'Cloudflare', 'foreign', 'https://boards.greenhouse.io/cloudflare/jobs/{id}?gh_jid={id}'],
  ['cockroachlabs', 'Cockroach Labs', 'foreign', 'https://www.cockroachlabs.com/careers/job/?gh_jid={id}'],
  ['coinbase', 'Coinbase', 'foreign', 'https://www.coinbase.com/careers/positions/{id}?gh_jid={id}'],
  ['coursera', 'Coursera', 'foreign'],
  ['cultureamp', 'Culture Amp', 'foreign'],
  ['databricks', 'Databricks', 'foreign', 'https://databricks.com/company/careers/open-positions/job?gh_jid={id}'],
  ['datadog', 'Datadog', 'foreign', 'https://careers.datadoghq.com/detail/{id}/?gh_jid={id}'],
  ['dataiku', 'Dataiku', 'foreign'],
  ['decimainternational', 'Decima International', 'foreign'],
  ['deliveroo', 'Deliveroo', 'foreign'],
  ['discord', 'Discord', 'foreign'],
  ['donorbox', 'Donorbox', 'foreign'],
  ['dropbox', 'Dropbox', 'foreign', 'https://jobs.dropbox.com/listing/{id}?gh_jid={id}'],
  ['duolingo', 'Duolingo', 'foreign', 'https://careers.duolingo.com/jobs/{id}?gh_jid={id}'],
  ['ebanx', 'EBANX', 'foreign'],
  ['eclipsetrading', 'Eclipse Trading', 'foreign'],
  ['educate', 'Educate!', 'foreign'],
  ['elastic', 'Elastic', 'foreign', 'https://jobs.elastic.co/jobs?gh_jid={id}&gh_jid={id}'],
  ['epicgames', 'Epic Games', 'foreign', 'https://epicgames.com/careers/jobs/{id}?gh_jid={id}'],
  ['fastly', 'Fastly', 'foreign', 'https://www.fastly.com/about/jobs/apply?gh_jid={id}'],
  ['figma', 'Figma', 'foreign', 'https://boards.greenhouse.io/figma/jobs/{id}?gh_jid={id}'],
  ['flexport', 'Flexport', 'foreign'],
  ['fourseasons', 'Four Seasons Garage Doors', 'foreign'],
  ['freshprints', 'Fresh Prints', 'foreign'],
  ['generalatlantic', 'General Atlantic', 'foreign'],
  ['grafanalabs', 'Grafana Labs', 'foreign'],
  ['greenhouse', 'Greenhouse', 'foreign', 'https://job-boards.greenhouse.io/greenhouse/jobs/{id}?gh_jid={id}'],
  ['gusto', 'Gusto, Inc.', 'foreign'],
  ['gymshark', 'Gymshark', 'foreign', 'https://job-boards.eu.greenhouse.io/gymshark/jobs/{id}'],
  ['hasbro', 'Hasbro', 'foreign'],
  ['hellofresh', 'HelloFresh', 'foreign', 'https://careers.hellofresh.com/global/en/job/{id}?gh_jid={id}'],
  ['infuse', 'INFUSE', 'foreign'],
  ['instacart', 'Instacart', 'foreign', 'https://instacart.careers/job/?gh_jid={id}'],
  ['instride', 'InStride', 'foreign'],
  ['intercom', 'Fin (Intercom)', 'foreign'],
  ['invisibletech', 'Invisible Technologies', 'foreign', 'https://job-boards.eu.greenhouse.io/invisibletech/jobs/{id}'],
  ['isomorphiclabs', 'Isomorphic Labs', 'foreign'],
  ['jcdecaux', 'JCDecaux Australia', 'foreign'],
  ['jumia', 'Jumia', 'foreign', 'https://job-boards.eu.greenhouse.io/jumia/jobs/{id}'],
  ['karya', 'Karya', 'foreign'],
  ['khanacademy', 'Khan Academy', 'foreign'],
  ['lucidmotors', 'Lucid Motors', 'foreign', 'https://lucidmotors.com/careers/search/{id}?gh_jid={id}'],
  ['lyft', 'Lyft', 'foreign', 'https://app.careerpuck.com/job-board/lyft/job/{id}?gh_jid={id}'],
  ['metroveincenters', 'Metro Vein Centers', 'foreign'],
  ['moneyherogroup', 'MoneyHero Group', 'foreign'],
  ['mongodb', 'MongoDB', 'foreign', 'https://www.mongodb.com/careers/job/?gh_jid={id}'],
  ['monzo', 'Monzo', 'foreign'],
  ['motional', 'Motional', 'foreign', 'https://motional.com/open-positions/?gh_jid={id}#/{id}'],
  ['newrelic', 'New Relic', 'foreign'],
  ['oafkenya', 'One Acre Fund - Kenya', 'foreign'],
  ['okta', 'Okta', 'foreign', 'https://www.okta.com/company/careers/job-listing/?gh_jid={id}'],
  ['oneacrefundethiopia', 'One Acre Fund - Ethiopia', 'foreign'],
  ['oneacrefundglobal', 'One Acre Fund - Global', 'foreign'],
  ['onrunning', 'On Running', 'foreign', 'https://boards.greenhouse.io/onrunning/jobs/{id}?gh_jid={id}'],
  ['opentable', 'OpenTable', 'foreign'],
  ['payoneer', 'Payoneer', 'foreign', 'https://www.payoneer.com/careers/position/{id}/?gh_jid={id}'],
  ['peloton', 'Peloton', 'foreign', 'https://careers.onepeloton.com/en/all-jobs/?gh_jid={id}'],
  ['pinterest', 'Pinterest', 'foreign', 'https://www.pinterestcareers.com/jobs/?gh_jid={id}'],
  ['riotgames', 'Riot Games', 'foreign', 'https://www.riotgames.com/en/work-with-us/job/{id}?gh_jid={id}'],
  ['robinhood', 'Robinhood', 'foreign', 'https://boards.greenhouse.io/robinhood/jobs/{id}?t=gh_src=&gh_jid={id}'],
  ['roblox', 'Roblox', 'foreign', 'https://careers.roblox.com/jobs/{id}?gh_jid={id}'],
  ['rockstargames', 'Rockstar Games', 'foreign'],
  ['scopely', 'Scopely', 'foreign', 'https://job-boards.greenhouse.io/scopely/jobs/{id}?gh_jid={id}'],
  ['sezzle', 'Sezzle', 'foreign'],
  ['sofi', 'SoFi', 'foreign', 'https://sofi.com/careers/job/{id}?gh_jid={id}'],
  ['straitsx', 'StraitsX', 'foreign', 'https://job-boards.eu.greenhouse.io/straitsx/jobs/{id}'],
  ['stripe', 'Stripe', 'foreign', 'https://stripe.com/jobs/search?gh_jid={id}'],
  ['sweetgreen', 'sweetgreen', 'foreign', 'https://careers.sweetgreen.com/jobs/{id}?gh_jid={id}'],
  ['systemiq', 'Systemiq', 'foreign', 'https://job-boards.eu.greenhouse.io/systemiq/jobs/{id}'],
  ['taboola', 'Taboola', 'foreign', 'https://www.taboola.com/careers/job/{id}?gh_jid={id}'],
  ['takealotcom', 'takealot.com', 'foreign'],
  ['tamara', 'Tamara', 'foreign', 'https://job-boards.eu.greenhouse.io/tamara/jobs/{id}'],
  ['teachforall', 'Teach For All', 'foreign', 'https://teachforall.org/jobs/?gh_jid={id}'],
  ['thetradedesk', 'The Trade Desk', 'foreign'],
  ['toast', 'Toast', 'foreign', 'https://careers.toasttab.com/jobs?gh_jid={id}'],
  ['tomofunfurbo', 'Tomofun | Furbo Pet Camera', 'foreign'],
  ['transfergo', 'TransferGo', 'foreign'],
  ['tripadvisor', 'Tripadvisor', 'foreign'],
  ['twilio', 'Twilio', 'foreign'],
  ['veeamsoftware', 'Veeam Software', 'foreign', 'https://job-boards.eu.greenhouse.io/veeamsoftware/jobs/{id}'],
  ['waymo', 'Waymo', 'foreign', 'https://careers.withwaymo.com/jobs?gh_jid={id}'],
  ['wikimedia', 'Wikimedia Foundation', 'foreign'],
  ['wise', 'Wise Worksite Field Sales', 'foreign'],
  ['wolt', 'Wolt', 'foreign'],
  ['wppmedia', 'WPP Media', 'foreign'],
  ['xendit', 'Xendit', 'foreign'],
  ['zoominfo', 'ZoomInfo Technologies LLC', 'foreign', 'https://www.zoominfo.com/careers?gh_jid={id}'],
].map(([token, name, market, template]) => {
  const host = template?.startsWith('https://job-boards.eu.greenhouse.io/') ?
    'https://job-boards.eu.greenhouse.io/' : 'https://job-boards.greenhouse.io/';
  const url = token==='tencent'?'https://careers.tencent.com/':host + token;
  return Object.freeze({token, name, market, url, postingTemplate: template || url + '/jobs/{id}'});
}));

function text(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
}

function isoTime(value) {
  if (typeof value !== 'string' ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(value) ||
      !Number.isFinite(Date.parse(value))) return '';
  // Date.parse 可能把不存在的日期自动滚动到下个月。
  return new Date(value.slice(0, 10)).toISOString().startsWith(value.slice(0, 10)) ? value : '';
}

function explicitMode(value) {
  const options = [];
  if (/\bhybrid\b|混合办公/i.test(value)) options.push('hybrid');
  if (/\b(on[ -]?site|in[ -]office|office only|office based)\b|现场办公|坐班/i.test(value)) options.push('onsite');
  if (/\b(remote(?![ -]friendly)|work from home|wfh)\b|远程(?:办公)?|居家办公/i.test(value)) options.push('remote');
  if (/\b(not|no|non)[ -](remote|hybrid|on[ -]?site)\b|不支持远程|非远程/i.test(value)) return '';
  return options.length === 1 ? options[0] : '';
}

function workMode(record, title, location) {
  const metadata = Array.isArray(record.metadata) ? record.metadata : [];
  const fields = metadata.filter(field => /^(?:location type|workplace(?: type)?|working model eligibility|work (?:mode|model|arrangement|location(?: type)?|type)|onsite\/remote(?: \(legacy\))?)$/i.test(text(field?.name)));
  const values = fields.flatMap(field => [field.value].flat()).map(text).join(' ');
  // 招聘方维护的办公类型字段优先。多个地区写明不同模式时不推断为混合办公。
  return explicitMode(values) || explicitMode(title + ' ' + location);
}

function readPosting(record, board, now) {
  if (!record || typeof record !== 'object') return null;
  const {id, absolute_url: url} = record;
  const title = text(record.title);
  const displayed = text(record.location?.name);
  const metadata = Array.isArray(record.metadata) ? record.metadata : [];
  const field = name => [metadata.find(m=>m?.name === name)?.value].flat().map(text).filter(Boolean);
  // 有些招聘站把工作模式写在地点栏，城市只在单独的发布地点字段中出现。
  let places = displayed.split(/\s*;\s*/);
  if (board.token === 'cloudflare' && field('Job Posting Location').length) {
    places = field('Job Posting Location');
  }
  if (board.token === 'riotgames') places.push(...field('Additional Location'));
  if (board.token === 'veeamsoftware') places.push(...field('Additional Job Posting Locations'));
  const location = [...new Set(places.filter(Boolean))].join('; ');
  if (!Number.isSafeInteger(id) || id <= 0 || !title || !location) return null;
  if (url !== board.url + '/jobs/' + id &&
      url !== board.postingTemplate.replaceAll('{id}', String(id))) return null;
  // Greenhouse 的 prospect post 的 internal_job_id 为 null，人才库和意向征集不计为具体职位。
  if (record.internal_job_id === null || record.active === false || record.published === false ||
      record.is_published === false || record.closed === true || record.expired === true ||
      /^(?:draft|closed|unpublished|inactive|archived|expired)$/i.test(text(record.status)) ||
      /\b(?:(?:general|unsolicited|spontaneous|speculative|open) applications?|talent (?:pool|network|community|pipeline)|expressions? of interest|future (?:[a-z]+ ){0,4}(?:opportunit(?:y|ies)|openings?|consideration)|join our community|register your interest|banco de talentos|evergreen)\b|人才储备|人才库/i.test(title)) return null;
  if (record.first_published !== undefined &&
      (!isoTime(record.first_published) || Date.parse(record.first_published) > now)) return null;
  if (record.application_deadline != null &&
      (!isoTime(record.application_deadline) || Date.parse(record.application_deadline) <= now)) return null;
  const updated = isoTime(record.updated_at);
  const unit = Array.isArray(record.metadata) ? text(record.metadata.find(entry => entry?.name === 'Company')?.value) : '';
  const employer = unit && !board.name.includes(unit) ? unit + '（' + board.name + '）' : board.name;
  return {
    id: board.token + '-' + id, title, company: employer, token: board.token, location, url,
    updatedAt: Date.parse(updated) <= now ? updated : '',
    mode: workMode(record, title, displayed + ' ' + location),
  };
}

export async function fetchBoard(board, signal) {
  const source = jobBoards.find(item => item.token === board?.token);
  if (!source) throw new Error('不支持此招聘来源。');
  const controller = new AbortController();
  const cancel = () => controller.abort();
  if (signal?.aborted) throw new Error('已取消查询。');
  signal?.addEventListener('abort', cancel, {once: true});
  const timer = setTimeout(cancel, 12000);
  let failure = '暂时无法连接，请稍后再试。';
  try {
    const response = await fetch(source.token==='tencent'?'/jobs/tencent/list':'https://boards-api.greenhouse.io/v1/boards/' + source.token + '/jobs', {
      method: 'GET', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store',
      redirect: 'error', signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 429) failure = '查询过于频繁，请稍后再试。';
      throw new Error(failure);
    }
    failure = '职位数据格式异常，请前往招聘官网查看。';
    const payload = await response.json();
    if (controller.signal.aborted || !Array.isArray(payload?.jobs)) throw new Error(failure);
    if(source.token==='tencent'){
      const result=payload.jobs.filter(r=>typeof r.id==='string'&&/^\d{15,22}$/.test(r.id)&&text(r.title)&&text(r.location)).map(r=>({
        id:'tencent-'+r.id,token:'tencent',company:source.name,title:text(r.title),location:text(r.location),mode:'',
        updatedAt:/^\d{4}-\d{2}-\d{2}$/.test(r.updatedAt)?r.updatedAt:'',
        url:source.postingTemplate.replace('{id}',r.id)
      }));
      if(!result.length)throw Error(failure);
      return result;
    }
    const jobs = new Map();
    const now = Date.now();
    // 同一公司同一内部编号仍可能有多个城市的独立入口。只合并完全一致的发布。
    const duplicates = new Map();
    for (const record of payload.jobs) {
      const job = readPosting(record, source, now);
      if (!job || jobs.has(job.id)) continue;
      if (Number.isSafeInteger(record.internal_job_id) && record.internal_job_id > 0) {
        const key = JSON.stringify([record.internal_job_id, job.company, job.title, job.location, job.mode]);
        const earlier = duplicates.get(key);
        if (earlier) {
          if ((Date.parse(job.updatedAt) || 0) <= (Date.parse(earlier.updatedAt) || 0)) continue;
          jobs.delete(earlier.id);
        }
        duplicates.set(key, job);
      }
      jobs.set(job.id, job);
    }
    return [...jobs.values()];
  } catch {
    if (signal?.aborted) throw new Error('已取消查询。');
    if (controller.signal.aborted) throw new Error('查询超时，请稍后再试。');
    throw new Error(failure);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

// 只根据招聘方返回的职位名称做岗位匹配，不能推断职位描述中的隐含要求。
const families = {
  行政人事: /行政|人事|人力资源|\b(?:hr|hrbp|human resources|people (?:operations|partner|team)|admin(?:istrative|istration|istrator)?|executive assistant|office manager|benefits|payroll)\b/,
  招聘: /招聘|猎头|\b(?:recruit\w*|talent (?:partner|acquisition)|sourcer)\b/,
  运营: /运营|营运|\b(?:operations?|ops|operator|revops|bizops)\b/,
  综合管理: /综合管理|总经理|\b(?:general manager|business administration|chief of staff|managing director|business manager)\b/,
  财务会计: /财务|会计|出纳|税务|\b(?:finance|financial|accounting|accountants?|accounts (?:payable|receivable)|treasury|payroll|tax|controller|fp&a)\b/,
  审计: /审计|内审|\baudit\w*\b/,
  合规风控: /合规|风控|风险|法务|\b(?:compliance|risk|governance|legal|counsel|regulatory|privacy|integrity)\b/,
  文控: /文控|档案|\b(?:document (?:control\w*|management|specialist)|records (?:manager|management)|archivist)\b/,
  客服: /客服|客户服务|客户支持|客户成功|售后|\b(?:(?:customer|client|technical) (?:care|experience|services?|success|support)|support engineer\w*|after[ -]?sales)\b/,
  销售: /销售|商务拓展|业务拓展|客户经理|\b(?:sales|account (?:executive|manager|director|management|coordinator)|business development|client partner|sdr|bdr)\b/,
  市场: /市场|营销|品牌|广告|公关|\b(?:marketing|marketer|brand|communications|advertising|ads|growth|public relations|campaign|media|seo)\b/,
  产品: /产品|\bproduct\b/,
  项目管理: /项目管理|项目经理|项目协调|\b(?:(?:program|project|delivery) (?:manager|lead|director|coordinator|management)|pmo|tpm)\b/,
  技术: /技术|工程师|开发|算法|测试|架构|\b(?:engineer\w*|software|developer\w*|techn\w*|architect\w*|programmer|scientist|qa|it|devops|sre|machine learning)\b/,
  数据: /数据|分析师|\b(?:data|analytics|analyst\w*|business intelligence|statistic\w*|bi)\b/,
  供应链: /供应链|物流|仓储|库存|\b(?:supply chain|logistics|inventory|warehouse|fulfillment|demand planning|supply (?:planning|development))\b/,
  采购: /采购|寻源|供应商|\b(?:procurement|purchas\w*|buyer|sourcing|supplier|vendor management)\b/,
  设计: /设计|交互|美术|\b(?:design\w*|ui|ux|artist|animator|illustrator|art director)\b/,
  公共服务: /公共服务|政务|\b(?:public (?:affairs|service\w*|policy|sector)|government|community engagement)\b/,
};

const keywords = {
  ...families, 行政: families.行政人事, 人事: families.行政人事, 人力资源: families.行政人事,
  会计: /\b(?:accounting|accountants?)\b/, 财务: families.财务会计, 风控: families.合规风控, 合规: families.合规风控,
  实习: /\bintern(?:s|ship)?\b/, 实习生: /\binterns?\b|\binternship\b/, 应届: /\b(?:new grad\w*|graduate|early career|campus)\b/,
  工程师: /\bengineers?\b/, 开发: /\b(?:developer\w*|development)\b/, 软件: /\bsoftware\b/,
  前端: /\bfront[ -]?end\b/, 后端: /\bback[ -]?end\b/, 全栈: /\bfull[ -]?stack\b/,
  算法: /\b(?:algorithms?|machine learning|ml)\b/, 人工智能: /\b(?:ai|artificial intelligence)\b/,
  研究: /\bresearch\w*\b/, 设计师: /\bdesigner\b/, 分析师: /\banalysts?\b/,
  经理: /\bmanager\b/, 项目: /\b(?:project|program)\b/, 游戏: /\b(?:games?|gaming)\b/,
  客户经理: /\b(?:account manager|account executive|client partner)\b/,
  产品经理: /\bproduct (?:manager|management|lead|owner)\b/, 项目经理: families.项目管理,
  数据分析: /\bdata (?:analyst|analysis|analytics)\b/, 数据分析师: /\bdata analyst\b|\banalyst\b.*\bdata\b/,
  后端开发: /\bback[ -]?end\b/, 前端开发: /\bfront[ -]?end\b/, 软件开发: /\bsoftware (?:developer|engineer)\w*\b/,
  软件工程师: /\bsoftware engineer\w*\b/, 数据工程师: /\bdata engineer\w*\b/,
  客户服务: families.客服, 客户成功: /\bcustomer success\b/, 客户支持: families.客服, 销售代表: families.销售,
  物流: /\blogistics\b/, 采购员: families.采购, 运营经理: /\boperations? manager\b/,
  销售经理: /\b(?:sales|account) manager\b/, 市场营销: families.市场, 产品设计: /\bproduct design\w*\b/,
};

function normalize(value) {
  return text(value).normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase();
}

// 只匹配地点文本。不把未提供地点的远程岗位默认为海外，也不依据公司总部推断工作地点。
const areas = {
  中国大陆: [],
  澳大利亚: ['悉尼 sydney', '墨尔本 melbourne', '布里斯班 brisbane', '珀斯 perth', '阿德莱德 adelaide', '堪培拉 canberra', '霍巴特 hobart'],
  新加坡: ['新加坡 singapore'],
  美国: ['纽约 new york', '旧金山 san francisco', '西雅图 seattle', '奥斯汀 austin', '波士顿 boston', '洛杉矶 los angeles',
    '芝加哥 chicago', '华盛顿 washington dc', '山景城 mountain view', '圣克拉拉 santa clara', '库比蒂诺 cupertino',
    '帕萨迪纳 pasadena', '尔湾 irvine', '达拉斯 dallas', '桑尼维尔 sunnyvale', '波特兰 portland'],
  英国: ['伦敦 london', '曼彻斯特 manchester', '爱丁堡 edinburgh', '卡迪夫 cardiff', '吉尔福德 guildford'],
  加拿大: ['温哥华 vancouver', '多伦多 toronto', '蒙特利尔 montreal', '渥太华 ottawa'],
  日本: ['东京 tokyo', '大阪 osaka'],
  欧洲经济区: ['阿姆斯特丹 amsterdam', '柏林 berlin', '巴黎 paris', '斯德哥尔摩 stockholm', '都柏林 dublin', '慕尼黑 munich', '马德里 madrid', '米兰 milan'],
  瑞士: ['苏黎世 zurich', '日内瓦 geneva'],
  海外: ['首尔 seoul', '迪拜 dubai', '吉隆坡 kuala lumpur', '圣保罗 sao paulo', '马尼拉 manila', '曼谷 bangkok',
    '孟买 mumbai', '墨西哥城 mexico city', '班加罗尔 bangalore'],
  港澳台: ['香港 hong kong', '台北 taipei', '澳门 macau'],
};
const regions = {
  中国大陆: /中国大陆|中国内地|\b(?:mainland china|cn|prc)\b/,
  澳大利亚: /澳大利亚|澳洲|\b(?:australia|aus|au)\b/,
  新加坡: /新加坡|\b(?:singapore|sg)\b/,
  美国: /美国|\b(?:usa?|united states|california|texas|bothell|manteca|lancaster)\b|,\s*(?:ca|tx|ny|wa|or|ma|il|mn|dc|fl|nj|va|ga|co|nc|az)\b/,
  英国: /英国|\b(?:uk|united kingdom|england|scotland|wales)\b/,
  加拿大: /加拿大|\b(?:canada|can|british columbia|ontario|alberta|quebec)\b/,
  日本: /日本|\b(?:japan|jp)\b/,
  欧洲经济区: /欧洲经济区|德国|法国|荷兰|爱尔兰|西班牙|瑞典|意大利|\b(?:eea|eu|austria|belgium|bulgaria|croatia|cyprus|czechia|czech republic|denmark|estonia|finland|france|germany|greece|hungary|iceland|ireland|italy|latvia|liechtenstein|lithuania|luxembourg|malta|netherlands|norway|poland|portugal|romania|slovakia|slovenia|spain|sweden)\b/,
  瑞士: /瑞士|\bswitzerland\b/,
  海外: /海外|\b(?:brazil|mexico|india|bengaluru|israel|ksa|uae|saudi arabia|united arab emirates|new zealand|philippines|korea|malaysia|thailand|north america|latin america|south america|europe)\b/,
  港澳台: /台湾|香港|澳门|\b(?:taiwan|hong kong|hk|macau|macao)\b/,
};

const cities = new Map();
const cityRegions = {};
const legacyCities = [];
for (const [area, entries] of Object.entries(areas)) {
  cityRegions[area] = entries.map(entry => {
    const [zh, en] = entry.split(/ (.+)/);
    const pattern = new RegExp(zh + '|\\b' + en + '\\b');
    legacyCities.push([zh, pattern]);
    cities.set(zh, pattern);
    cities.set(en, pattern);
    return pattern;
  });
}
cities.set('三藩市', cities.get('旧金山'));
cities.set('雪梨', cities.get('悉尼'));

function normalizeLocation(value) {
  return normalize(value).replace(/ł/g,'l').replace(/ø/g,'o').replace(/đ/g,'d')
    .replace(/\bu\.s\.a?\b\.?/g, 'us').replace(/\bu\.k\./g, 'uk')
    .replace(/\blos angels\b/g, 'los angeles').replace(/\bnyc\b/g, 'new york city')
    .replace(/\bwashington, dc\b/g, 'washington dc').replace(/\bbengaluru\b/g, 'bangalore');
}

function inRegion(location, area) {
  const ids=jobCountries({location});
  if(ids.some(id=>placeArea(id)===area))return true;
  if (area === '海外' || area === 'overseas') {
    if(ids.some(id=>id!=='CN' && placeArea(id)!=='港澳台'))return true;
    return Object.keys(regions).some(key => key !== '中国大陆' && key !== '港澳台' &&
      (regions[key].test(location) || cityRegions[key].some(pattern => pattern.test(location))));
  }
  if (area === '中国大陆' && !regions.港澳台.test(location) && /中国|\bchina\b/.test(location)) return true;
  return Object.hasOwn(regions, area) &&
    (regions[area].test(location) || cityRegions[area].some(pattern => pattern.test(location)));
}

function legacyCityMatch(location, city, pattern) {
  if(city==='台北'||city==='taipei')return /台北|臺北|\btaipei\b/.test(location.replace(/\bnew taipei\b/g,''));
  return pattern ? pattern.test(location) : location.includes(city);
}

function cityMatches(location, city) {
  const mapped=indexedCityMatch(location,city);
  if(mapped!==undefined)return mapped;
  return legacyCityMatch(location, city, cities.get(city.replace(/市$/, '')));
}

// A single city list per employer location, shared across postings and filter
// changes. Keep legacy names on the normal filter path (e.g. Taipei vs New Taipei).
const jobCityCache = new Map();
export function jobCities(job) {
  const raw = job?.location;
  if (typeof raw !== 'string' || !raw) return [];
  if (!jobCityCache.has(raw)) {
    const location = normalizeLocation(raw);
    const names = [...indexedCities(location)];
    for (const [zh, pattern] of legacyCities) if (legacyCityMatch(location, zh, pattern)) names.push(zh);
    if (jobCityCache.size >= 12000) jobCityCache.clear();
    jobCityCache.set(raw, Object.freeze(names));
  }
  return jobCityCache.get(raw);
}

// Search the same translated labels that a candidate can see. Only build a
// dictionary index when a keyword needs it; never start a translator on search.
const englishIndex=new WeakMap(),placeIndex=new Map();
function localizedKeyword(job,word){
  if(/[a-z]/.test(word)&&typeof postingEnglish==='function'){
    if(!englishIndex.has(job)){
      const fields=[];
      for(const kind of ['title','company','location']){
        const source=job[kind];
        if(!source||!/[\u3400-\u9fff]/.test(source))continue;
        const target=postingEnglish(source,kind);
        if(target)fields.push(target);
      }
      englishIndex.set(job,normalize(fields.join(' ')));
    }
    return englishIndex.get(job).includes(word);
  }
  if(/[\u3400-\u9fff]/.test(word)&&/[a-z]/i.test(job.location)&&typeof postingLabel==='function'){
    if(!placeIndex.has(job.location)){
      if(placeIndex.size>=5000)placeIndex.clear();
      placeIndex.set(job.location,normalize(postingLabel(job.location,'location',false)));
    }
    return placeIndex.get(job.location).includes(word);
  }
  return false;
}
function keywordMatches(job, word, title, location) {
  if (job.sector && (word==='国企'||word==='国有企业'||normalize(job.channel).includes(word)||
      (job.sector==='central'?word==='央企'||word==='中央企业':word==='地方国企'))) return true;
  if (title.includes(word) || normalize(titleZh(job.title)).includes(word) || normalize(job.company).includes(word) || cityMatches(location, word)) return true;
  if (localizedKeyword(job,word)) return true;
  if (word === '远程' || word === '混合办公' || word === '现场办公') {
    return job.mode === ({远程: 'remote', 混合办公: 'hybrid', 现场办公: 'onsite'})[word];
  }
  if (Object.hasOwn(regions, word)) return inRegion(location, word);
  if (Object.hasOwn(keywords, word)) return keywords[word].test(title);
  // 组合词（如“高级后端工程师”）比宽泛的岗位族更具体。
  const parts = word.match(/高级|资深|初级|实习生|工程师|开发|软件|前端|后端|全栈|产品|项目|数据|运营|销售|技术|分析师|经理|设计师/g);
  if (!parts || parts.join('') !== word) return false;
  return parts.every(part => {
    if (part === '高级' || part === '资深') return /\b(?:senior|sr|staff|principal)\b/.test(title);
    if (part === '初级') return /\b(?:junior|jr|entry level)\b/.test(title);
    return keywords[part].test(title);
  });
}

export function matchesJob(job, filters = {}) {
  const {role, mode, region} = filters;
  const city = normalize(filters.city === 'other' ? filters.otherCity : filters.city);
  const title = normalize(job.title);
  const location = normalizeLocation(job.location);
  if (mode && !mode.startsWith('不限') && job.mode !== mode) return false;
  if (role && !role.startsWith('不限')) {
    if (role === '其他') {
      if (Object.values(families).some(pattern => pattern.test(title))) return false;
    } else if (!(Object.hasOwn(keywords, role) ? keywords[role].test(title) : title.includes(normalize(role)))) return false;
  }
  const area = region === '大陆' ? '中国大陆' : region;
  if (area && !area.startsWith('不限') && !inRegion(location, area)) return false;
  if (city === 'remote' || city === '远程') {
    if (job.mode !== 'remote') return false;
  } else if (city === 'overseas' || city === '海外') {
    if (!inRegion(location, '海外')) return false;
  } else if (city && !city.startsWith('不限') && !cityMatches(location, city)) return false;
  return normalize(filters.keyword).split(' ').every(word => keywordMatches(job, word, title, location));
}

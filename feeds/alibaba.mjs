// Alibaba Group's public social recruitment directory. The anonymous form and
// its CSRF cookie are scoped to one refresh and never stored in the data feed.
const origin = 'https://talent.alibaba.com';
const url = origin + '/off-campus/position-list';
const template = origin + '/off-campus/position-detail?positionId={id}';
const mainland = new Set(('三亚 上海 东莞 中卫 中山 临沂 义乌 乌兰察布 九江 佛山 保定 兰州 北京 南京 南充 南宁 南昌 南通 南阳 厦门 台州 合肥 吉林 周口 呼和浩特 咸阳 哈尔滨 唐山 嘉兴 嘉善县 嘉峪关 大理 大连 天津 太原 威海 娄底 宁波 安康 宜宾 宝鸡 宿迁 常州 常熟 广州 庆阳 廊坊 延安 张家口 张掖 徐州 德阳 惠州 成都 扬州 揭阳 无锡 昆明 晋城 景德镇 杭州 桂林 榆林 武威 武汉 汉中 汕头 沈阳 沧州 泉州 泰州 洛阳 济南 济宁 海口 淄博 淮安 深圳 温州 湖州 湛江 潍坊 玉溪 珠海 白银 益阳 盐城 石家庄 福州 绍兴 苏州 莆田 衡阳 西宁 西安 贵阳 连云港 邯郸 郑州 郴州 酒泉 重庆 金昌 银川 长春 长沙 青岛 韶关 黔东南 黔南 齐齐哈尔').split(' '));
const other = new Map([['东京','东京，日本'],['森尼韦尔','森尼韦尔，美国'],['西雅图','西雅图，美国']]);
function place(names) {
  const cities = new Set((names || []).filter(Boolean).map(s => s.trim()).filter(Boolean));
  return Array.from(cities, city => mainland.has(city.replace(/市$/, '')) ? city + '，中国大陆' : other.get(city) || city).join('; ');
}
function parse(job) {
  const id = String(job.id);
  if (!/^\d+$/.test(id) || !job.positionUrl || !job.name?.trim()) return;
  const detail = new URL(job.positionUrl, origin);
  if (detail.origin !== origin || detail.pathname !== '/off-campus/position-detail' || detail.searchParams.get('positionId') !== id) return;
  const location = place(job.workLocations);
  if (!location || /人才储备|储备人才|人才库|简历池|勿投|禁止投递|仅供测试/.test(job.name)) return;
  const timestamp = job.modifyTime || job.publishTime;
  const updated = Number.isSafeInteger(timestamp) && timestamp > 0 ? new Date(timestamp).toISOString() : '';
  return [id,job.name.trim(),location,updated,'',''];
}
export async function collect(token) {
  if (token && token !== 'alibaba') return [];
  const options = {redirect:'error',signal:AbortSignal.timeout(25000)};
  const page = await fetch(url,options);
  if (!page.ok) throw Error('无法打开阿里巴巴社会招聘页面');
  const csrf = (await page.text()).match(/__token__\s*:\s*"([^"]+)"/)?.[1];
  const cookie = page.headers.getSetCookie().map(s => s.split(';',1)[0]).join('; ');
  if (!csrf || !cookie) throw Error('阿里巴巴职位查询表单不可用');
  const pages = [];
  async function fetchPage(pageIndex) {
    const body = {channel:'group_official_site',language:'zh',categories:'',unifiedSearchCategories:'',key:'',pageIndex,pageSize:200,regions:'',subCategories:'',deptCodes:[],circleCodes:[]};
    const response = await fetch(origin + '/position/search?_csrf=' + encodeURIComponent(csrf), {
      ...options,method:'POST',headers:{cookie,'Content-Type':'application/json'},body:JSON.stringify(body)
    });
    if (!response.ok) throw Error('阿里巴巴职位列表请求失败');
    const {success,content} = await response.json();
    if (!success || content?.currentPage !== pageIndex || !Array.isArray(content.datas) || !content.datas.length) throw Error('阿里巴巴职位列表不可用');
    pages[pageIndex-1] = content.datas.map(parse).filter(Boolean);
    return Math.ceil(content.totalCount/content.pageSize);
  }
  const count = await fetchPage(1);
  if (!Number.isSafeInteger(count) || count < 1 || count > 48) throw Error('阿里巴巴分页信息异常');
  let next = 2;
  async function worker() {
    while (next <= count) await fetchPage(next++);
  }
  await Promise.all([worker(),worker(),worker()]);
  const rows = [...new Map(pages.flat().map(row => [row[0],row])).values()];
  if (!rows.length) throw Error('阿里巴巴未返回可用职位');
  return [{token:'alibaba',name:'阿里巴巴',url,template,rows}];
}

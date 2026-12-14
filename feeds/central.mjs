// Public employer-branded 2027 campus campaigns on Zhaopin. The organisation
// numbers are published by their corresponding recruiting sites. Restrict each
// feed to the employer ID and the direct job URL returned by that campaign.
const definitions = [
  ['unicom27','中国联通','zglt','scjobs','105347','联通'],
  ['dongfang27','东方电气','dongfang2027','jobs','101340','东方电气'],
  ['crcebg27','中国铁建电气化局','crccdqh','job','105686','中国铁建'],
  ['sumec27','苏美达','2027sumec','comlist','105775','苏美达'],
  ['powerhubei27','中国电建湖北工程','powerhubei','jobs','105556','中国电建'],
  ['sinomach27','国机精工','gjjgjt','jobs','105960','国机'],
  ['crchem27','华润化学材料','crcchem','jobs','107534','华润']
];
export const centralBoards = definitions.map(([token,name,host,path]) => ({
  token,name,url:'https://'+host+'.zhaopin.com/'+path+'/index.html',
  template:'https://xiaoyuan.zhaopin.com/job/{id}' + (host==='zglt'||host==='crccdqh'?'?srccode=448002':'')
}));
const mainland = new Set('万宁 三亚 三明 三门峡 上海 上饶 东莞 中卫 中山 临夏 临沧 丽江 乌鲁木齐 乐东 乐山 九江 云浮 五指山 仙桃市 伊犁 佛山 保亭 保定 保山 信阳 儋州 克孜勒苏柯尔克孜 克拉玛依 六盘水 兰州 内江 凉山 北京 北海 十堰 南京 南充 南宁 南平 南昌 南阳 博尔塔拉 厦门 合肥 吉安 吐鲁番 吴忠 周口 呼和浩特 和田 咸宁 咸阳 哈密 哈尔滨 唐山 商丘 商洛 喀什 嘉峪关 固原 塔城 大理 天水 天津 太原 娄底 孝感 宁德 安康 安阳 安顺 定安 定西 宜宾 宜昌 宜春 宝鸡 屯昌 山南 岳阳 崇左 巴中 巴音郭楞 常州 常德 平凉 平顶山 广元 广安 广州 庆阳 廊坊 延安 开封 张家口 张家界 张掖 德宏 德州 德阳 怀化 怒江 恩施 惠州 成都 扬州 承德 抚州 拉萨 揭阳 攀枝花 文山 文昌 新乡 新余 无锡 日喀则 昆明 昌吉 昌江 昌都 昭通 普洱 景德镇 曲靖 来宾 杭州 林芝 果洛 柳州 株洲 桂林 梅州 梧州 楚雄 榆林 武威 武汉 毕节 永州 汉中 汕头 汕尾 江门 沧州 河池 河源 泉州 泰州 泸州 洛阳 济南 济源市 海东 海口 海西 深圳 清远 渭南 湖州 湘潭 湘西 湛江 漯河 漳州 潮州 濮阳 烟台 焦作 玉林 玉树 玉溪 珠海 琼中 琼海 甘南 甘孜 白沙 百色 益阳 眉山 石嘴山 石家庄 石河子市 福州 秦皇岛 红河 绵阳 肇庆 自贡 茂名 荆州 荆门 莆田 萍乡 衡水 衡阳 襄阳 西双版纳 西安 许昌 贵港 贵阳 贺州 资阳 赣州 达州 迪庆 遂宁 遵义 邢台 那曲 邯郸 邵阳 郑州 郴州 鄂州 酒泉 重庆 金昌 钦州 铜仁 铜川 银川 长春 长沙 防城港 阳江 阿克苏 阿勒泰 阿坝 阿拉尔市 阿里 陵水 随州 雄安新区 雅安 韶关 驻马店 鹤壁 鹰潭 黄冈 黄南 黄石 黔东南 黔南 黔西南 龙岩'.split(' '));
function locationFor(city) {
  if (city === '香港') return '中国香港';
  if (city === '全国') return '全国，中国大陆';
  return mainland.has(city) ? city + '，中国大陆' : '';
}
function normalize({company,job},org,board,brand) {
  if (String(company?.companyId) !== org || job?.positionSourceType !== 2) return;
  const id = job.jobNumber;
  if (!/^CC[A-Z0-9]+J\d+$/.test(id) || job.url !== 'https://xiaoyuan.zhaopin.com/job/'+id) return;
  const title = job.title?.trim();
  const location = locationFor(job.cityName?.trim());
  const unit = company.campusOrgName?.trim();
  if (!title || !location || !unit || /(?:已截止|已结束|已关闭|仅供测试|勿投|内推专用|人才库|人才储备|202[0-6]届)/.test(title)) return;
  const department = unit.includes(brand) ? unit : board.name + ' · ' + unit;
  const updated = Number(job.modifiedTime);
  const date = Number.isSafeInteger(updated) && updated > 0 ? new Date(updated).toISOString() : '';
  // This search feed publishes modification dates, not application deadlines.
  return [id,title,location,date,'',department,''];
}
async function directory(board) {
  const [, , , , org, brand] = definitions.find(([id]) => id === board.token);
  const signal = AbortSignal.timeout(22000);
  const pages = [];
  async function load(pageIndex) {
    const response = await fetch('https://fe.zhaopin.com/grace/api/dsc/search-job-list', {
      method:'POST',headers:{'Content-Type':'application/json'},signal,redirect:'error',
      body:JSON.stringify({pageIndex,pageSize:100,orgNumbers:[org],jobSource:2})
    });
    if (!response.ok) throw Error('校招职位列表请求失败');
    const {code,data} = await response.json();
    if (code !== 200 || data?.pageInfo?.pageIndex !== pageIndex || !Array.isArray(data.jobList) || !data.jobList.length) {
      throw Error('未获取有效校招职位');
    }
    pages[pageIndex-1] = data.jobList.map(item => normalize(item,org,board,brand)).filter(Boolean);
    return data.pageInfo.totalPage;
  }
  const count = await load(1);
  if (!Number.isSafeInteger(count) || count < 1 || count > 40) throw Error('校招分页信息异常');
  let next = 2;
  async function worker() {
    while (next <= count) await load(next++);
  }
  await Promise.all([worker(),worker(),worker()]);
  const rows = [...new Map(pages.flat().map(row => [row[0],row])).values()];
  if (!rows.length) throw Error('没有有效的校招详情链接');
  return {...board,rows};
}
export async function collect(token) {
  if (token) {
    const board = centralBoards.find(item => item.token === token);
    return board ? [await directory(board)] : [];
  }
  const boards = [];
  for (const board of centralBoards) {
    try { boards.push(await directory(board)); }
    catch { console.warn('未能刷新校招专区',board.token); }
  }
  return boards;
}

import { mainlandCities } from './mainland.js';
import { intlCities } from './intlCities.js';

// Keep display names separate from the original identifiers used by job filters.
const places = {
  中国大陆:'Mainland China',中国:'China',港澳台:'Hong Kong, Macao & Taiwan',香港:'Hong Kong',澳门:'Macao',
  中国香港:'Hong Kong',中国澳门:'Macao',中国台湾:'Taiwan',香港特别行政区:'Hong Kong SAR',
  英国:'United Kingdom',美国:'United States',韩国:'South Korea',阿联酋:'UAE',捷克:'Czechia',
  巴勒斯坦:'Palestine',未明确国家:'Unspecified',科索沃:'Kosovo',欧洲经济区:'EEA',
  海外:'Overseas',国际:'Global',北美和欧洲:'North America & Europe',直辖市:'Municipalities',
  北京:'Beijing',天津:'Tianjin',河北:'Hebei',山西:'Shanxi',内蒙古:'Inner Mongolia',辽宁:'Liaoning',
  吉林:'Jilin',黑龙江:'Heilongjiang',上海:'Shanghai',江苏:'Jiangsu',浙江:'Zhejiang',安徽:'Anhui',
  福建:'Fujian',江西:'Jiangxi',山东:'Shandong',河南:'Henan',湖北:'Hubei',湖南:'Hunan',广东:'Guangdong',
  广西:'Guangxi',海南:'Hainan',重庆:'Chongqing',四川:'Sichuan',贵州:'Guizhou',云南:'Yunnan',西藏:'Tibet',
  陕西:'Shaanxi',甘肃:'Gansu',青海:'Qinghai',宁夏:'Ningxia',新疆:'Xinjiang',西安:"Xi’an",
  乌鲁木齐:'Urumqi',呼和浩特:'Hohhot',鄂尔多斯:'Ordos',拉萨:'Lhasa',日喀则:'Shigatse',林芝:'Nyingchi',
  昌都:'Chamdo',那曲:'Nagqu',喀什:'Kashgar',吐鲁番:'Turpan',克拉玛依:'Karamay',阿里:'Ngari',伊犁:'Ili',
  呼伦贝尔:'Hulunbuir',乌兰察布:'Ulanqab',巴彦淖尔:'Bayannur',锡林郭勒:'Xilingol',雄安新区:"Xiong’an",
  悉尼:'Sydney',墨尔本:'Melbourne',布里斯班:'Brisbane',珀斯:'Perth',阿德莱德:'Adelaide',堪培拉:'Canberra',
  霍巴特:'Hobart',新加坡:'Singapore',纽约:'New York',旧金山:'San Francisco',西雅图:'Seattle',
  奥斯汀:'Austin',波士顿:'Boston',洛杉矶:'Los Angeles',芝加哥:'Chicago',华盛顿:'Washington',
  山景城:'Mountain View',圣克拉拉:'Santa Clara',库比蒂诺:'Cupertino',帕萨迪纳:'Pasadena',
  尔湾:'Irvine',达拉斯:'Dallas',桑尼维尔:'Sunnyvale',波特兰:'Portland',伦敦:'London',
  曼彻斯特:'Manchester',爱丁堡:'Edinburgh',卡迪夫:'Cardiff',吉尔福德:'Guildford',温哥华:'Vancouver',
  多伦多:'Toronto',蒙特利尔:'Montréal',渥太华:'Ottawa',东京:'Tokyo',大阪:'Osaka',阿姆斯特丹:'Amsterdam',
  柏林:'Berlin',慕尼黑:'Munich',巴黎:'Paris',斯德哥尔摩:'Stockholm',都柏林:'Dublin',马德里:'Madrid',
  米兰:'Milan',苏黎世:'Zurich',日内瓦:'Geneva',首尔:'Seoul',迪拜:'Dubai',吉隆坡:'Kuala Lumpur',
  圣保罗:'São Paulo',马尼拉:'Manila',曼谷:'Bangkok',孟买:'Mumbai',班加罗尔:'Bengaluru',
  墨西哥城:'Mexico City',台北:'Taipei',
};
if(typeof Intl.DisplayNames==='function'){
  const cn=new Intl.DisplayNames('zh-CN',{type:'region',fallback:'none'});
  const en=new Intl.DisplayNames('en',{type:'region',fallback:'none'});
  for(const a of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')for(const b of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'){
    const name=cn.of(a+b);
    if(name&&en.of(a+b))places[name]??=en.of(a+b);
  }
}
const englishName=value=>value.replace(/\b[a-z]/g,c=>c.toUpperCase());
for(const [name,key] of mainlandCities){
  places[name]??=englishName(key);
  if(!name.endsWith('市'))places[name+'市']=places[name];
}
for(const rows of Object.values(intlCities))for(const [name,,,key] of rows){
  const english=englishName(key);
  places[name]??=english;
  places[name+' · '+english]=english;
}
for(const [name,key] of Object.entries({
  东城:'Dongcheng',西城:'Xicheng',朝阳:'Chaoyang',丰台:'Fengtai',石景山:'Shijingshan',海淀:'Haidian',
  门头沟:'Mentougou',房山:'Fangshan',通州:'Tongzhou',顺义:'Shunyi',昌平:'Changping',大兴:'Daxing',
  怀柔:'Huairou',平谷:'Pinggu',密云:'Miyun',延庆:'Yanqing'
}))places['北京市'+name+'区']=key+', Beijing';

const sources={
  腾讯:'Tencent','腾讯 Tencent':'Tencent',网易:'NetEase','网易游戏 NetEase Games':'NetEase Games',
  字节跳动:'ByteDance','字节跳动 Seed 中国':'ByteDance Seed China','字节跳动 Seed 海外':'ByteDance Seed Global',
  '字节跳动 TikTok':'ByteDance TikTok',阿里巴巴:'Alibaba',华为:'Huawei',华为国内:'Huawei China',
  华为德国研究中心:'Huawei Research Germany',华为芬兰研发中心:'Huawei R&D Finland',华为瑞典研发中心:'Huawei R&D Sweden',
  美团:'Meituan',京东:'JD.com',百度:'Baidu','百度美国 Baidu USA':'Baidu USA',小米:'Xiaomi',哔哩哔哩:'Bilibili',
  'CASETiFY 中国香港':'CASETiFY Hong Kong',小红书:'Xiaohongshu',大疆:'DJI',携程:'Trip.com',
  '携程集团 Trip.com':'Trip.com Group',比亚迪:'BYD','比亚迪欧洲 BYD':'BYD Europe','比亚迪北美 BYD':'BYD North America',
  小鹏汽车:'XPeng','小鹏汽车 XPENG':'XPeng',米哈游:'miHoYo','米哈游 miHoYo':'miHoYo',
  中国移动:'China Mobile',招商银行:'China Merchants Bank',快手:'Kuaishou',中国联通:'China Unicom',
  东方电气:'Dongfang Electric',中国铁建电气化局:'CRCC Electrification Bureau',苏美达:'SUMEC',
  中国电建湖北工程:'PowerChina Hubei Engineering',国机精工:'Sinomach Precision',华润化学材料:'China Resources Chemical Materials',
  粤海集团:'Guangdong Holdings',广西北投集团:'Guangxi Beibu Gulf Investment Group',
  浙江省海港集团:'Zhejiang Seaport Group',北京电控:'Beijing Electronics Holdings',
  亿纬锂能:'EVE Energy',隆基绿能:'LONGi',远东控股集团:'Far East Holding Group',中国一汽:'FAW',
  中国汽研:'CAERI',华润电力:'China Resources Power',歌尔股份:'Goertek',曙光数创:'Sugon Data Energy',
  中车青岛四方:'CRRC Qingdao Sifang',柳工:'LiuGong',金田铜业:'Jintian Copper',益海嘉里:'Yihai Kerry',
  老百姓大药房:'LBX Pharmacy',创维集团:'Skyworth Group',澳优乳业:'Ausnutria Dairy',科伦药业:'Kelun Pharmaceutical',
  山东京博控股集团:'Shandong Chambroad Holding Group',生益电子:'Shengyi Electronics',山东得益乳业:'Shandong Deyi Dairy',
  华恒集团:'Huaheng Group',安徽合力:'Anhui Heli',武汉精测电子:'Wuhan Jingce Electronic',风华高科:'Fenghua Advanced Technology',
  绿城中国:'Greentown China',正大康地:'Chia Tai Conti',厦门国际银行:'Xiamen International Bank',
  雨润控股集团:'Yurun Holding Group',中信保诚人寿:'CITIC Prudential Life',新华保险:'New China Life',
  智通直聘:'Job5156',龙岩人才网:'Longyan Talent Network',国家大学生就业服务平台:'National Graduate Employment Service',
  国聘:'Guopin',BOSS直聘:'BOSS Zhipin',智联招聘:'Zhaopin',北京市人社局:'Beijing Human Resources and Social Security Bureau',
  'SEEK 澳大利亚':'SEEK Australia','Jobstreet 新加坡':'Jobstreet Singapore',
};
const hiring={校招:'Graduates',社招:'Experienced hires',社会招聘:'Experienced hires',校园招聘:'Graduates',
  公开招聘:'Open recruitment',实习生招聘:'Internships',校招及实习:'Graduates & interns'};
const sourceLabel=value=>{
  if(Object.hasOwn(sources,value))return sources[value];
  const m=/^(.+?)\s*(?:(\d{4}) )?（?(校招及实习|社招|校招|公开招聘|社会招聘|校园招聘|实习生招聘)）?$/.exec(value);
  return m&&Object.hasOwn(sources,m[1])?sources[m[1]]+' · '+(m[2]?m[2]+' ':'')+hiring[m[3]]:value;
};
const tags={
  ...hiring,行政人事:'Admin & HR',招聘:'Recruiting',运营:'Operations',综合管理:'Management',财务会计:'Finance & Accounting',
  审计:'Audit',合规风控:'Risk & Compliance',文控:'Document Control',客服:'Customer Service',销售:'Sales',市场:'Marketing',
  产品:'Product',项目管理:'Project Management',技术:'Technology',数据:'Data',供应链:'Supply Chain',采购:'Procurement',
  设计:'Design',公共服务:'Public Service',其他:'Other',现场办公:'On-site',混合办公:'Hybrid',远程:'Remote',
  事业单位:'Public institutions',云计算:'Cloud',人工智能:'AI',企业官网:'Company site',全职:'Full-time',
  公共就业服务:'Employment services',兼职:'Part-time',内容:'Content',制造:'Manufacturing',国企央企:'State enterprises',
  国际业务:'International business',实习:'Internships',应届:'New graduates',开发:'Development',影像:'Imaging',微信:'WeChat',
  手机:'Mobile',搜索:'Search',旅游:'Travel',无人机:'Drones',智能硬件:'Smart devices',本地生活:'Local services',
  机器人:'Robotics',欧洲跨境就业:'Work in Europe',汽车:'Automotive',游戏:'Gaming',物流:'Logistics',电商:'E-commerce',
  电池:'Batteries',短视频:'Short video',研发:'R&D',社区:'Community',综合招聘:'General recruitment',美术:'Art',
  自动驾驶:'Autonomous driving',芯片:'Chips',视频:'Video',通信:'Telecom',配送:'Delivery',酒店:'Hotels',
  金融科技:'Fintech',银行:'Banking',音乐:'Music',驻外:'Overseas assignments',
};

export const localeJobs={
  ...places,...sources,...tags,
  全球职位地图:'Global job map',全球职位:'Global Jobs',可申请职位:'Open jobs',公务员:'Civil service',我的申请:'Applications',邮箱回执:'Email receipts',
  职位和申请记录:'Jobs and applications',招聘体系:'Employer type',全部企业:'All employers',中国企业:'Chinese companies',外企与国际:'International',
  地区:'Region',城市:'City',自定义城市:'Custom city',输入城市或地区:'Enter a city or region',其他城市:'Other city',
  不限城市:'Any city',不限地区:'Any region',不限岗位:'All roles',不限方式:'Work mode',更多筛选:'More filters',
  搜索职位:'Search jobs',招聘站点:'Job board',岗位方向:'Job category',工作方式:'Work setup',重置条件:'Reset',
  各地招聘:'Regional jobs',全部国企:'State-owned',央企:'Central SOEs',地方国企:'Local SOEs',
  '按招聘来源筛选，数字为该类岗位总数':'Filter by source. Counts show total jobs per category.',
  '按企业或平台筛选，数字为来源岗位总数':'Filter by employer or board. Counts show jobs per source.',
  查询实时职位:'Find jobs',取消查询:'Cancel',刷新实时职位:'Refresh',重试查询:'Retry',查看岗位:'View jobs',
  '更新中…':'Updating…',等待查询:'Ready to search',职位结果:'Job results',实时职位结果:'Live job results',全部地点:'All locations',
  清空职位收藏:'Clear saved jobs',只看已收藏职位:'Saved jobs only',每页职位数量:'Jobs per page',连续浏览:'Continuous scroll',
  '回到筛选 ↑':'Back to filters ↑','导出筛选结果 CSV':'Export CSV',查看失败站点的快照:'Load snapshots for unavailable sites',
  '如 数据分析 或 Sales':'Title or keyword','例如，数据分析师':'e.g. Data Analyst','例如，Business Analyst':'e.g. Business Analyst',
  '请填写自定义城市。':'Enter a city.', '输入职位关键词，或选择具体城市、岗位族和工作方式。':'Enter keywords or select a city, role or work setup.',
  '当前结果里没有收藏的职位，取消「只看已收藏职位」可查看全部。':'No saved jobs in these results. Turn off “Saved jobs only” to see all jobs.',
  '没有符合条件的职位。可切换国家、清除筛选或刷新职位。':'No matching jobs. Choose another country, clear filters or refresh.',
  '已取消本次查询，原有结果保留。':'Search canceled. Previous results are still available.',
  '浏览器限制了存储，请检查本机记录。':'Browser storage is restricted. Check your local records.',
  '已清空企业职位收藏。':'Saved company jobs cleared.', '浏览器限制本地存储，本次收藏可能无法保留。':'Storage is restricted. This job may not stay saved.',
  '已收藏此职位编号。':'Job saved.', '已取消收藏。':'Removed from saved items.', '已收藏此职位。':'Job saved.',
  '暂时无法连接，请稍后再试。':'Cannot connect. Try again later.', '查询过于频繁，请稍后再试。':'Too many requests. Try again later.',
  '职位数据格式异常，请前往招聘官网查看。':'Unexpected listing format. Check the hiring site.',
  '不支持此招聘来源。':'Unsupported job source.', '已取消查询。':'Search canceled.', '查询超时，请稍后再试。':'Search timed out. Try again later.',
  官网暂时无法访问:'Site unavailable',职位数据不完整:'Incomplete listing data',
  '没有取得职位数据。请检查网络、重试查询或查看内置快照。':'No listings received. Check your connection, retry or open a snapshot.',
  '点击查询实时职位，获取所选招聘站点的岗位。':'Select “Find jobs” to search these sites.',
  '当前为内置快照，职位可能变化，请到招聘官网确认。':'Showing saved listings. Check the hiring site for availability.',
  查看招聘来源与查询说明:'Sources and search details',通过:'Sources include the ', 'Greenhouse 公开招聘接口':'Greenhouse Job Board API',
  '、企业官网和公开招聘平台查询。部分来源有缓存或仅覆盖部分地区与招聘类型。英文职位附中文参考译名，具体职责与职级以招聘原文为准。搜索条件和简历内容留在设备上。':', employer websites and public job boards. Some results are cached or cover only selected regions or roles. Check the original posting for duties and seniority. Search filters and resume text stay on your device.',
  '岗位方向根据职位名称匹配。仅在原文能明确判断时标注工作方式，地区与远程资格请以原职位要求为准。更新时间和查询时间均按本机时区显示。收藏仅保存职位编号，重新查询时只显示仍在结果中的收藏。':'Categories are based on job titles. Work setup appears only when specified. Verify location and remote eligibility in the posting. Times use your local time zone. Saved jobs store only IDs and appear when still listed in the results.',
  '地图采用 Natural Earth 边界数据，按职位中标明的工作地点归类。地名有歧义时可能误分，边界仅用于筛选示意。':'The map uses Natural Earth boundaries for filtering. Locations come from job postings. Ambiguous place names may be misclassified.',
  上一页:'Previous',下一页:'Next',页码:'Page',收藏:'Save',已收藏:'Saved',收藏职位:'Save job',为此岗位优化简历:'Tailor resume',
  来源未提供更新时间:'Update date unavailable','查看与申请 ↗':'View & apply ↗',记录申请:'Track application',
  按工作地点浏览全球职位:'Browse jobs by location',定位到我:'Locate me',取消定位:'Cancel',重新定位:'Locate again',清除定位:'Clear location',
  '定位后直接查看本市职位。JobWin 不上传或保存坐标。':'See jobs in your city. JobWin never uploads or saves coordinates.',
  坐标仅在本页使用:'Location stays on this page','世界职位分布。点击地块或在国家列表中选择工作地点。':'Job map. Select a country on the map or from the list.',
  国家和地区:'Countries & regions',搜索国家或地区:'Search countries or regions','搜索国家或地区，支持中文、英文或国家代码':'Search in English, Chinese or by country code',
  全部国家:'All countries',少:'Fewer',多:'More',暂无职位:'No jobs',缩小地图:'Zoom out',放大地图:'Zoom in',恢复世界范围:'Reset map',
  隐藏标签:'Hide labels',显示标签:'Show labels',点击国家查看当地职位:'Choose a country to see jobs','1,000 个职位以上':'1,000+ jobs',
  '正在获取位置，请在浏览器中允许定位…':'Allow location access in your browser…',
  未获得定位权限:'Permission denied',暂时无法获取位置:'Location unavailable',定位超时:'Location timed out',
  当前浏览器不支持定位:'Location unsupported','请通过 HTTPS 打开网站后定位':'Use HTTPS for location',
  无法准确判断所在地区:'Location unclear',没有匹配的国家或地区:'No matching countries or regions',
  当前条件下没有可定位的职位:'No jobs with known locations', '当前数据和筛选下暂无职位。':'No jobs match these filters.',
  '仅标明大区、远程或未能定位，请核对原文。':'Remote, regional or unspecified location. Check the posting.',
  '可清除部分筛选条件，或选择其他国家。':'Clear a filter or select another country.',
  个本地职位:'local jobs',个招聘站点:'sources',个职位:'jobs',个国家和地区:'countries & regions',
  招聘类型:'Hiring type','招聘官网 ↗':'Careers ↗',打开招聘平台:'Open site ↗',复制关键词:'Copy keywords',生成搜索词:'Build search',
  职位搜索词:'Search terms','复制后打开下方平台，在搜索框粘贴。若平台有单独的地点或办公方式筛选，可拆开填写。':'Paste the terms into a job board below. You can enter location and work setup separately if the site has filters.',
  '其他招聘平台 ↓':'More job boards ↓',招聘平台:'Job boards',搜索平台或招聘类型:'Find boards or hiring types',仅显示已收藏:'Saved only',
  '搜索平台或类型，如国聘、实习':'Search boards or categories','搜索平台或类型，如 SEEK、远程':'Search boards or categories',
  '当前条件下没有已收藏的招聘平台。':'No saved job boards match these filters.', '没有符合条件的平台。可调整地区，或用平台名称搜索。':'No matching boards. Change the region or search by name.',
  '搜索词已复制。':'Search terms copied.', '已选中搜索词，可用设备的复制功能复制。':'Terms selected. Use your device’s copy command.',
  查看国内岗位:'Jobs in China',查看海外岗位:'Overseas jobs',查看北美和欧洲岗位:'Jobs in North America & Europe',查看美国岗位:'US jobs',查看校招岗位:'Graduate jobs',
  '面向高校学生和毕业生，提供职位信息、专场招聘和就业指导。':'Job listings, hiring events and career guidance for students and graduates.',
  '可查看国企央企等单位的招聘公告、校园招聘和社会招聘。':'Announcements and jobs at state-owned employers for graduates and experienced candidates.',
  '按职位、公司或城市查找机会。海外岗位有单独入口，与招聘方沟通时可能需要登录。':'Search by job, company or city. Overseas roles have a separate section. Messaging may require sign-in.',
  '可按城市和职位查找机会，也可从校招、政企或驻外入口浏览。':'Browse by city, role, graduate program, public sector or overseas posting.',
  '可查看北京各事业单位发布的招聘公告，按公告核对报名时间、岗位和材料。':'Check Beijing public institutions’ listings for roles, dates and required materials.',
  '可浏览不同职能的岗位与实习机会。部分搜索和申请功能需要登录。':'Browse jobs and internships. Some search and application features require sign-in.',
  '可按关键词、行业和澳大利亚城市或地区查找职位。':'Find jobs by keyword, industry, city or region in Australia.',
  '可按关键词、职位分类和新加坡地区查找岗位，并查看实习入口。':'Find jobs and internships in Singapore by keyword, category or area.',
  '提供欧洲跨境求职信息、招聘活动和就业服务。':'Cross-border jobs, hiring events and employment services in Europe.',
  '按职能浏览远程岗位。请逐条核对用工地区和时区要求。':'Browse remote jobs by function. Check location and time zone requirements.',
  '可在 Google 招聘官网按职位、技能和地点查找团队机会。':'Search Google jobs by role, skill and location.',
  '提供英格兰、苏格兰和威尔士的招聘入口。北爱尔兰职位另有专门链接。':'Find work in England, Scotland and Wales. Northern Ireland has a separate portal.',
  '收录 Seed 团队以及部分校招和社招职位，涵盖人工智能、产品设计和电商运营等方向。':'Seed roles and selected graduate and professional jobs in AI, product design and e-commerce.',
  '集团社会招聘岗位，涵盖技术、产品、销售、运营等方向，可按城市筛选。':'Filter technology, product, sales and operations roles by city.',
  '可在站内查看中国大陆社招、应届生和实习岗位。欧洲研究中心岗位可在招聘站点中单独筛选。':'Browse professional, graduate and intern roles in mainland China. Filter European research centers by job board.',
  '快手校园招聘，涵盖研发、产品、运营与职能类岗位。':'Graduate openings in research, product, operations and corporate functions.',

  准备投递:'Planning',已申请:'Applied',面试中:'Interviewing',已录用:'Offer',未通过:'Rejected',已撤回:'Withdrawn',
  职位:'Job',中文译名:'Chinese title',公司:'Company',地点:'Location',申请进度:'Status',申请日期:'Applied on',职位链接:'Job link',备注:'Notes',
  补录申请:'Add application','导出全部 CSV':'Export CSV',申请清单:'Applications',
  '只显示你在当前浏览器保存的记录。申请进度需手动更新。':'Only records saved in this browser are shown. Update statuses manually.',
  按申请进度筛选:'Filter by status','搜索职位、公司、地点或备注':'Search jobs, companies, locations or notes',搜索申请记录:'Search applications',申请排序:'Sort applications',
  最近修改优先:'Recently updated',最近申请优先:'Recently applied',职位与公司:'Job & company',操作:'Actions',全部:'All',编辑:'Edit',打开岗位简历:'Open resume',
  还没有申请记录:'No applications yet','在职位旁点击「记录申请」，或用「补录申请」添加其他渠道的职位。':'Choose “Track application” on a job or “Add application” for jobs from elsewhere.',
  '打开职位链接不会自动提交申请或更改进度。':'Opening a listing will not submit an application or update its status.',
  清除筛选:'Clear filters','未找到符合条件的申请记录。':'No applications match these filters.',
  '浏览器未能保存本次更改，关闭页面后可能丢失。请先导出申请清单。':'Could not save your changes. Export your applications before closing this page.',
  '已删除这条申请记录。':'Application record deleted.',编辑申请:'Edit application',关闭:'Close','职位链接（选填）':'Job URL (optional)',
  职位名称:'Job title',公司名称:'Company','地点（选填）':'Location (optional)','例如，下次面试时间、需要准备的材料':'Next interview, documents to prepare, etc.',
  保存记录:'Save',取消:'Cancel',删除记录:'Delete record','申请日期（选填）':'Application date (optional)','备注（选填）':'Notes (optional)',
  '只记录进度。实际投递请在招聘方官网完成。':'Track progress here. Submit your application on the employer’s site.',
  '请填写职位和公司名称。':'Enter a job title and company.', '请填写有效的 HTTPS 职位链接，或留空。':'Enter a valid HTTPS job URL or leave it blank.',
  '已经记录过这个职位，请在「我的申请」中编辑原记录。':'Already tracked. Edit the existing record in Applications.',
  选择本机投递记录:'Select a local application file',选择投递记录:'Choose file',立即清除:'Clear now',
  '选择本机的「我的投递记录.xlsx」，只读查看已投递和待核对的记录。':'Choose “我的投递记录.xlsx” to view applications and records awaiting review. The file stays read-only.',
  '搜索公司、职位、来源或备注':'Search companies, jobs, sources or notes',重置筛选:'Reset filters',关键词:'Keywords',首封年份:'First email year',最近进展:'Latest status',
  已投递:'Applied',待核对:'To review',按回执类别查看:'Filter email receipts',
  '文件在本机读取，离开「职位申请」就会清除。点击原信链接时才会打开 Gmail。':'Files are read locally and cleared when you leave this page. Gmail opens only when you follow a message link.',
  首封原信:'First email',进展原信:'Latest email',职位未注明:'Job unspecified',企业未注明:'Company unspecified',
  日期不详:'Date unknown',来源未注明:'Unknown source',进展未注明:'Status unknown',
  '当前条件下没有记录，可重置筛选后查看。':'No matching records. Try resetting filters.', '这一类暂无记录。':'No records in this category.',
  '正在本机读取投递记录…':'Reading applications locally…',全部年份:'All years',全部进展:'All statuses',重新选择:'Choose another file',
  '无法读取文件，请选择「我的投递记录.xlsx」。':'Cannot read file. Choose “我的投递记录.xlsx”.','已清除本页回执。原文件保留在本机。':'Receipts cleared. The original file stays on your device.',
  '请选择本次提供的「我的投递记录.xlsx」。':'Choose the original “我的投递记录.xlsx”.','文件超过 6 MB，请选择原始投递记录表。':'File exceeds 6 MB. Choose the original spreadsheet.',
  '无法识别投递记录。请选择原始的「我的投递记录.xlsx」，或直接用 Excel 查看。':'Unrecognized file. Select the original “我的投递记录.xlsx” or open it in Excel.',
  公务员招录:'Civil service jobs',公务员招录职位:'Civil service openings',招录批次:'Hiring round',
  '正在读取招录批次…':'Loading hiring rounds…',报名已结束:'Closed',报名未开始:'Not yet open',报名期内:'Open',
  '查看公告与申请方式 ↗':'See how to apply ↗','报名已结束 · 查看公告 ↗':'Closed · View notice ↗',
  '暂时无法读取招录批次。':'Could not load hiring rounds.',重试:'Retry',
  '各岗位单独申请，截止时间按香港时间显示。公告未列明招聘人数。':'Apply separately for each job. Deadlines use Hong Kong time. Headcounts are unspecified.',
  '官方公告 ↗':'Official notice ↗',本批次链接:'Link to this round','原始职位表 ↗':'Original table ↗','官方申请办法 ↗':'How to apply ↗','招考简章转载页 ↗':'Notice mirror ↗',
  '未能加载职位表，可查看上方原表或重试。':'Could not load jobs. Open the original table or retry.',
  不限:'Any',职位或机关:'Job or agency','职位、部门、城市或代码':'Job, agency, city or code',专业要求:'Field of study',专业名称或专业代码:'Subject or code',
  工作地区:'Location','学历要求（原文）':'Education',职位类别:'Category',只看本批次收藏:'Saved in this round',
  '保存失败，请检查当前登录状态。':'Save failed. Check your sign-in status.',专业及报考要求:'Fields of study & eligibility',
  专业:'Field of study',学位:'Degree',职位简介:'Description',政治面貌:'Political affiliation',基层工作最低年限:'Minimum local service',
  服务基层项目经历:'Local service experience',考试类别:'Exam category',落户地点:'Registered residence',
  '完整条件与限制见本批次招录文件。':'See the notice for full terms and restrictions.',
  '没有符合条件的收藏。':'No saved jobs match.', '没有匹配的职位，请更换关键词或清除筛选。':'No matching jobs. Change your search or clear filters.',招录职位页码:'Civil service page number',
  香港特区:'Hong Kong',香港特区政府公务员:'Hong Kong civil service',香港特别行政区政府公务员招聘:'Hong Kong Government civil service jobs',
  '香港特区实行独立的公务员招录制度。除另有指明外，获聘时须为香港特别行政区永久性居民。须满足语言及《基本法及香港国安法》测试等要求，具体资格以职位公告为准。':'Hong Kong has a separate hiring system. Permanent residency at appointment is generally required. Check each notice for residency, language, Basic Law and National Security Law test requirements.',
  '本批次单独统计，不计入可申请职位。含参照公务员法管理的职位，完整报考条件见招考简章。':'Counted separately from open jobs. Includes equivalent public roles. See the official notice for eligibility.',
  '本批次单独统计，不计入可申请职位。依据机构性质字段区分公务员和参公，含定向招录等五张工作表。':'Counted separately from open jobs. Five tables include targeted recruitment. Agency type distinguishes equivalent public roles.',
  '本批次单独统计，不计入可申请职位。附件1含六张工作表。县级以上机关表未逐项标明是否参公，按公务员及参公合并列示。地区根据招考单位和职位确定，不使用考区推测工作地。':'Counted separately from open jobs. Annex 1 has six tables. County and higher roles include equivalent public roles. Locations follow the agency and role, not exam districts.',
  '本批次单独统计，不计入可申请职位。公告所附二维码指向的附件1，职位性质按表内公务员、人民警察列示。':'Counted separately from open jobs. Annex 1 from the notice lists civil service and police jobs.',
  仅限博士研究生:'Doctorate only',仅限大专:'Associate only',仅限本科:'Bachelor’s only',仅限硕士研究生:'Master’s only',
  大专及以上:'Associate or higher',大专或本科:'Associate or bachelor’s',本科及以上:'Bachelor’s or higher',本科或硕士研究生:'Bachelor’s or master’s',硕士研究生及以上:'Master’s or higher',
  '大专、本科':'Associate or bachelor’s',大专以上:'Associate or higher',本科:'Bachelor’s',本科以上:'Bachelor’s or higher',研究生:'Postgraduate',专科:'Associate',
  学士学位或同等学历:'Bachelor’s or equivalent','相关学士学位、同等学历或符合指定条件的专业资格':'Relevant bachelor’s, equivalent or eligible professional credential',
  '相关证书或同等学历，也可凭符合条件的技工经验或学徒训练申请':'Relevant certificate or equivalent, eligible trade experience or apprenticeship',
  小学六年级或同等学历:'Primary 6 or equivalent',
  中央党群机关:'Central Party and public organizations',中央党群机关参照公务员法管理事业单位:'Central Party and public institutions under civil service rules',
  中央国家行政机关参照公务员法管理事业单位:'Central administrative institutions under civil service rules',中央国家行政机关省级以下直属机构:'Provincial and local branches of central agencies',
  '中央国家行政机关（本级）':'Central government agencies',群团机关:'Public organizations',
  参公:'Equivalent public roles',公务员及参公:'Civil service & equivalent',人民警察:'Police',乡镇级:'Township',县区级:'County',地市级:'City',自治区级:'Regional',
  普通职位:'General',特殊职位:'Special',面向乡村振兴协理员等服务基层项目人员职位:'Local service program participants',面向残疾人职位:'Applicants with disabilities',面向退役大学生士兵职位:'College veterans',
  乡镇机关:'Township offices',公安:'Public security',检察院:'Prosecutors',法院:'Courts',监狱戒毒:'Corrections',县级以上机关:'County agencies and above',
};

// Interpolate only known interface phrases. Job descriptions and entered values
// stay in the language supplied by the employer or the applicant.
const term=value=>Object.hasOwn(localeJobs,value)?localeJobs[value]:sourceLabel(value);
const location=value=>value.split('，').map(place=>term(place)).join(', ');
const label=value=>value.split(' · ').map(part=>location(part)).join(' · ');
const count=n=>n+(n==='1'?' job':' jobs');
const range=value=>value.replace(' 至 ',' – ');
function jobStatus(value){
  return value
    .replace('当前为内置快照，职位可能变化，请到招聘官网确认。',localeJobs['当前为内置快照，职位可能变化，请到招聘官网确认。'])
    .replace(/^联网更新 (\d+) 个站点，另有 (\d+) 个站点使用内置快照。/,'$1 live sources and $2 snapshots.')
    .replace(/^已更新 (\d+) \/ (\d+) 个站点，时间为本机时区。/,'Updated $1 of $2 sources. Times are local.')
    .replace(/^(企业及招聘平台快照|官网职位快照) · (.*?)。请在职位详情页确认招聘状态。/,(_,kind,time)=>'Snapshot · '+range(time)+'. Check the posting for availability.')
    .replace(/ 其中 (\d+) 个来源仅提供快照。/,' Snapshot-only sources · $1.')
    .replace(/ 部分岗位未注明截止日期，请以招聘详情页的投递状态为准。/,' Some deadlines are missing. Check the original posting.')
    .replace(/。? ([^。]*?) 更新失败，已保留上次结果。$/,(_,names)=>' Showing previous results for '+names.split('、').map(label).join(', ')+'.');
}

export const jobsPatterns=[
  [/^我的申请 \((\d+)\)$/,'Applications ($1)'],[/^更多筛选 \((\d+)\)$/,'More filters ($1)'],
  [/^全部 (\d+) 个招聘站点$/,'$1 sources'],[/^每页 (\d+) 条$/,'$1 per page'],
  [/^(\d+–\d+) 个职位$/,'$1 jobs'],[/^([\d,]+) 个职位$/,(_,n)=>count(n)],
  [/^(.+)，([\d,]+) 个职位$/,(_,name,n)=>term(name)+', '+count(n)],
  [/^(.+) · ([\d,]+) 个职位$/,(_,name,n)=>label(name)+' · '+count(n)],
  [/^来自 (\d+) 个招聘站点，按更新时间排列$/,'$1 sources · Recently updated first'],
  [/^查看全部 ([\d,]+) 个职位 ↓$/,(_,n)=>'See all '+count(n)+' ↓'],
  [/^继续显示 · 还剩 ([\d,]+) 个职位$/,'Load more · $1 left'],[/^\/ (\d+) 页$/,'/ $1'],
  [/^查看(.+)全部职位$/,(_,place)=>'All jobs in '+term(place)],
  [/^只看(.+) · ([\d,]+)$/,(_,city,n)=>term(city)+' only · '+n],
  [/^(.+) 暂无符合条件的职位。$/,(_,city)=>'No matching jobs in '+term(city)+'.'],
  [/^可放宽筛选条件，或查看(.+)全部职位。$/,(_,place)=>'Broaden your search or see all jobs in '+term(place)+'.'],
  [/^(.+) ×$/,(_,place)=>term(place)+' ×'],
  [/^已定位到(.+?)，未能确定城市，可在「更多筛选」中选择$/,(_,region)=>term(region)+' · Select a city in More filters.'],
  [/^已定位到(.+?)(附近)?$/,(_,place,near)=>(near?'Near ':'Location · ')+label(place)],
  [/^(.+)，可重试或手动选择国家和地区。$/,(_,why)=>term(why)+'. Retry or choose a country or region.'],
  [/^更新于 (.+)$/,'Updated $1'],[/^截止 (.+)$/,'Closes $1'],
  [/^职位快照 · (.*)$/,(_,dates)=>'Snapshot · '+range(dates)],
  [/^混合来源 · 含快照 (.*)$/,(_,dates)=>'Live & saved · '+range(dates)],
  [/^已联网 · (.+)$/,'Live · $1'],
  [/^(?:当前为内置快照|联网更新 \d|已更新 \d|企业及招聘平台快照 · |官网职位快照 · ).+$/,jobStatus],
  [/^正在查询 (\d+) \/ (\d+) 个站点(?:，完成后更新地图与职位列表。)?$/,'Checking source $1 of $2…'],
  [/^(\d+) 个招聘站点暂时无法更新，已从本次结果排除。$/,'Unavailable sources excluded from these results · $1'],
  [/^已请求下载 ([\d,]+) 条职位，包含所有符合条件的页面。$/,'Downloading all $1 matching jobs.'],
  [/^可刷新 (\d+) 个招聘站点。快照来自.+$/,'$1 sources support live updates. Snapshots come from employers and public job boards. Confirm availability before applying. Jobs in multiple countries count once globally. Check “Unspecified” for unknown locations.'],
  [/^在(?:职位详情页|招聘官网)查看与申请 (.+)（新标签页）$/,'View and apply for $1 (new tab)'],
  [/^打开职位原页 (.+)（新标签页）$/,'Open listing for $1 (new tab)'],
  [/^打开 (.+)（新标签页）$/,(_,name)=>'Open '+term(name)+' (new tab)'],
  [/^收藏 (.+)$/,(_,name)=>'Save '+term(name)],
  [/^(收藏职位|已收藏|记录申请|编辑申请|为此岗位优化简历) (.+)$/,(_,action,title)=>term(action)+' · '+title],
  [/^编辑申请，当前(\S+) (.+)$/,(_,stage,title)=>'Edit application · '+term(stage)+' · '+title],
  [/^显示 (\d+) \/ (\d+) 条$/,'Showing $1 of $2'],
  [/^显示 (\d+) \/ (\d+) 条 · 待核对记录未计入已投递$/,'Showing $1 of $2 · Pending records excluded from applications'],
  [/^已保存到「我的申请」，当前进度为「(.+)」。$/,(_,stage)=>'Saved to Applications · '+term(stage)],
  [/^已请求下载全部 (\d+) 条记录，文件包含备注，请妥善保管。$/,'Downloading all $1 records, including notes. Keep the file secure.'],
  [/^关联简历 · (.+)$/,'Linked resume · $1'],[/^首封 (.+)$/,(_,date)=>'First email · '+term(date)],
  [/^(已投递|待核对) \((\d+)\)$/,(_,stage,n)=>term(stage)+' ('+n+')'],
  [/^(\d+) 个招聘平台(?: 当前浏览器无法保存收藏。)?$/,text=>text.replace(' 个招聘平台',' job boards').replace('当前浏览器无法保存收藏。','Cannot save in this browser.')],
  [/^(.+)官方招聘入口，关注(.+)等方向的招聘信息。$/,(_,name,topics)=>term(name)+' careers in '+topics.split('、').map(v=>term(v)).join(', ')+'.'],
  [/^(\d+) 个职位报名中$/,(_,n)=>count(n)+' open'],
  [/^([\d,]+) 个职位\s+·\s+招录 ([\d,]+) 人$/,'$1 roles · $2 openings'],
  [/^([\d,]+) 个匹配职位(?: · 招录 ([\d,]+) 人)?$/,(_,n,seats)=>n+' matches'+(seats?' · '+seats+' openings':'')],
  [/^招录 ([\d,]+) 人$/,(_,n)=>n+(n==='1'?' opening':' openings')],
  [/^报名时间（北京时间） (.+) 至 (.+)$/,'Apply $1 – $2 (Beijing time)'],
  [/^截止时间 (.+)（香港时间）$/,'Closes $1 (Hong Kong time)'],
  [/^部门代码 (.+)\s职位代码 (.+)$/,'Department $1 · Job code $2'],[/^职位代码 (.+)$/,'Job code $1'],
  [/^正在读取 (.+) 职位表…$/,'Loading jobs…'],
  [/^(\d{4}) 国考$/,'National $1'],[/^(\d{4}) (北京|广东|西藏)$/,(_,year,region)=>term(region)+' '+year],
  [/^中央机关及其直属机构 (\d{4}) 年度考试录用公务员$/,'National civil service recruitment $1'],
  [/^(北京|广东|西藏)(?:市各级机关|省|自治区)(\d{4})年度?(?:高校毕业生公开考录|考试录用)公务员$/,(_,region,year)=>term(region)+' civil service recruitment '+year],
  [/^(广东省|西藏自治区)(.{1,10}市|阿里地区)?$/,(_,province,city='')=>[term(city.replace('阿里地区','阿里')),term(province.replace(/省|自治区/,''))].filter(Boolean).join(', ')],
  [/^(.+) · 全部岗位$/,(_,name)=>label(name)+' · All jobs'],
  [/^(.+) · 快照$/,(_,name)=>label(name)+' · Snapshot'],
  [/^(.+) ↗$/,(_,name)=>label(name)+' ↗'],
  [/^(.+)(?:校招及实习|社招|校招|公开招聘|社会招聘|校园招聘|实习生招聘)）?$/,sourceLabel],
  [/^.+，中国大陆$/,label],
  [/^(中国大陆、海外|欧洲经济区、瑞士)$/,value=>value.split('、').map(term).join(', ')],
  [/^(.+?) · .+$/,(all,first)=>Object.hasOwn(sources,first)||Object.hasOwn(places,first)||
    ['公务员','参公','公务员及参公','人民警察'].includes(first)?label(all):all],
];

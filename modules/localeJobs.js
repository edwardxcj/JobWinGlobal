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


// Public-sector terminology is kept separate from general job-board copy.
// Full fields take precedence over translated fragments (which can be ambiguous).
const publicPosts={
  '公务员及参公 · 县级以上机关':'Civil service and equivalent posts · County-level agencies and above',
  '公务员 · 乡镇机关':'Civil service · Township authorities',
  '公务员 · 普通职位':'Civil service · General recruitment',
  '公务员 · 公安':'Civil service · Public security',
  '公务员 · 法院':'Civil service · Courts',
  '参公 · 普通职位':'Equivalent public service · General recruitment',
  '公务员 · 检察院':'Civil service · Prosecutors’ offices',
  '公务员 · 乡镇级':'Civil service · Township level',
  '公务员 · 监狱戒毒':'Civil service · Prisons and drug rehabilitation centers',
  '公务员 · 县区级':'Civil service · County and district level',
  '公务员 · 地市级':'Civil service · Prefecture and city level',
  '公务员 · 自治区级':'Civil service · Autonomous region level',
  '公务员 · 特殊职位':'Civil service · Specialized roles',
  '人民警察 · 地市级':'Police · Prefecture and city level',
  '人民警察 · 县区级':'Police · County and district level',
  '人民警察 · 乡镇级':'Police · Township level',
  '验船主任（船舶）':'Surveyor of Ships (Ship)',
  '验船主任（轮机及船舶）':'Surveyor of Ships (Marine Engineer and Ship)',
  海事处:'Marine Department',二级监工:'Works Supervisor II',二级工人:'Workman II',
  政府物流服务署:'Government Logistics Department',
  '造船或相关科技，另须相应的专业会员资格和经验。':'Naval architecture or a related technical field. Relevant professional membership and experience are also required.',
  '机械、轮机工程等，另有适任证书与相关经验要求。':'Mechanical engineering, marine engineering or a related field. Additional certification and relevant experience are required.',
  '需要符合公告列明的中英文沟通、读写等要求。':'Applicants must meet the spoken and written Chinese and English requirements in the official notice.',
  老干部局:'Retired Officials Bureau',文字综合岗:'Policy Writing and Correspondence Officer',
  '经济金融类（不含统计、国际商务、资产评估、经济与贸易类、国际贸易等专业）':'Economics and Finance (excluding Statistics, International Business, Asset Valuation, Economics and Trade, International Trade and related majors)',
  '经济金融类（不含统计、国际商务、资产评估、经济与贸易类、国际贸易等专业）或会计学':'Economics and Finance (excluding Statistics, International Business, Asset Valuation, Economics and Trade, International Trade and related majors), or Accounting',
  '法学、管理学及相关专业':'Law, Management and related fields',
  '乡镇机关一级科员':'Township Government · Staff Member (Grade 1)',
  '报名时请在专业栏中同时填写专业名称和专业代码':'Enter both the name and code of your major in the field of study section.',
};
for(const [group,prefix] of [['公务员','Civil service'],['参公','Equivalent public service']]){
  for(const [key,term] of Object.entries({
    面向退役大学生士兵职位:'College-educated veterans',
    面向残疾人职位:'Applicants with disabilities',
    面向乡村振兴协理员等服务基层项目人员职位:'Participants in community service programs, including rural revitalization assistants'
  }))publicPosts[group+' · '+key]=prefix+' · '+term;
}

const duties={
  从事税务相关工作:'Handle tax administration and related duties.',
  从事税收相关工作:'Handle tax collection and related duties.',
  综合税费管理:'Oversee the administration of taxes and fees.',
  '从事基层税务机关税收征收管理、纳税服务、行政管理等工作':'Administer tax collection, assist taxpayers and handle daily operations at a local tax office.',
  '主要从事金融非现场监管、现场检查及其他金融监管工作':'Monitor financial institutions remotely, conduct on-site inspections and carry out other regulatory duties.',
  '主要从事金融非现场监管、现场检查及其他金融监管综合工作':'Monitor financial institutions remotely, conduct on-site inspections and coordinate related regulatory work.',
  '从事税费征收管理、纳税服务及相关行政工作':'Administer taxes and fees, assist taxpayers and handle related administrative work.',
  负责税费征收相关工作:'Collect taxes and fees and handle related tasks.',
  '主要从事货币政策、金融稳定、金融服务、外汇管理、综合管理等工作':'Support monetary policy, financial stability, financial services, foreign exchange administration and day-to-day operations.',
  '主要从事税收征管、纳税服务和行政事务工作':'Administer tax collection, assist taxpayers and perform administrative duties.',
  '从事税收、社会保险费和非税收入征管工作':'Administer the collection of taxes, social insurance contributions and non-tax revenue.',
  从事税费分析和风险管理工作:'Analyze tax and fee data and manage collection risks.',
  '从事税费征收管理、纳税服务及相关工作':'Administer the collection of taxes and fees and provide taxpayer services.',
  从事税费征收管理及相关工作:'Administer the collection of taxes and fees.',
  '主要从事税收征收管理、纳税服务、行政管理等工作':'Oversee tax collection, provide taxpayer services and support daily operations.',
  从事税务征收管理工作:'Administer tax collection.',
  从事税费征管和执法工作:'Collect taxes and fees and enforce the relevant regulations.',
  '主要从事金融科技建设和管理、综合管理等工作':'Develop and manage financial technology systems and support general operations.',
  '从事基层税务分局（所）税收、社会保险费和有关非税收入的征收、检查、服务、基础事项管理及其风险应对工作':'Handle collections, inspections, public inquiries, routine administration and risk management at a local tax office. The role covers taxes, social insurance contributions and related non-tax revenue.',
  '从事税费征收管理、纳税服务、行政管理等工作':'Oversee the collection of taxes and fees, assist taxpayers and support daily operations.',
  '主要从事会计财务、会计核算、综合管理等工作':'Manage finances, maintain accounting records and provide administrative support.',
  主要从事金融监管法律法规事务工作:'Handle legal and regulatory matters related to financial supervision.',
  '主要从事相关金融法律法规事务、综合管理等工作':'Handle matters involving financial laws and regulations and support daily operations.',
  主要从事内部财会管理工作及相关监管工作:'Manage internal finance and accounting and carry out related oversight duties.',
  '从事一线入户调查、数据处理、统计分析、统计研究等工作':'Conduct household surveys, process data and carry out statistical analysis and research.',
  '主要从事金融信息科技风险监管、电子设备软硬件管理及信息系统运行维护等工作':'Monitor IT risks in the financial sector, manage hardware and software, and maintain information systems.',
  '在办税服务厅从事税收、社会保险费和非税收入的征收、服务工作':'Collect taxes, social insurance contributions and non-tax revenue, and assist visitors at a taxpayer service center.',
  基层税收管理:'Administer taxes at a local tax office.',
  '从事基层税务机关税收、社会保险费和有关非税收入征收管理服务等':'Handle collections and public inquiries on taxes, social insurance contributions and related non-tax revenue at a local tax office.',
  '主要从事经济金融信息统计分析、综合管理等工作':'Analyze economic and financial data and provide administrative support.',
  主要从事基层海事执法工作:'Enforce maritime regulations in the field.',
  基层海事执法:'Enforce maritime regulations in the field.',
  从事海关口岸一线监管工作:'Carry out customs inspections at ports of entry.',
  '主要从事内部综合管理、文字材料撰写等工作':'Coordinate internal operations and draft official documents.',
  从事海关口岸一线监管及智慧海关建设工作:'Carry out inspections at ports of entry and help modernize customs systems.',
  '从事税务纪检、办公室、组织人事、党建等工作':'Support internal discipline reviews, office operations, personnel management and Party affairs at a tax authority.',
  '从事税费征收管理、纳税服务、行政管理等相关工作':'Oversee the collection of taxes and fees, assist taxpayers and handle related administrative work.',
  从事税务稽查工作:'Conduct tax audits.',
  '从事纳税人、缴费人日常税收相关工作':'Help taxpayers and fee payers with routine tax matters.',
  '从事税收风险管理、税务评估、基础税源管理和纳税服务以及社会保险费、非税收入征管等工作':'Assess tax liabilities, monitor compliance risks and the local tax base, assist taxpayers, and administer social insurance contributions and non-tax revenue.',
  '从事税收、社会保险费和有关非税收入征收管理等工作':'Manage the collection of taxes, social insurance contributions and related non-tax revenue.',
  '从事基层税务系统税收征管、纳税服务、行政管理等工作':'Administer tax collection, provide taxpayer services and support local tax authorities.',
  税费征收与服务:'Collect taxes and fees and provide taxpayer services.',
  从事税务稽查相关工作:'Conduct tax audits and related reviews.',
  '从事税务机关行政管理、党建等工作':'Handle administration and Party affairs at a tax authority.',
  主要从事金融监管数据统计分析工作:'Compile and analyze financial regulatory data.',
  '从事基层税务机关税收征管、纳税服务、行政管理、信息化建设等工作':'Administer tax collection, assist taxpayers, handle daily operations and improve IT systems at a local tax office.',
  从事矿山安全监察执法工作:'Inspect mines for safety and enforce mining regulations.',
  '从事基层税费征收管理、纳税服务及行政综合事务等工作':'Administer taxes and fees, assist taxpayers and manage administrative tasks at a local office.',
  税收政策执行:'Implement tax policy.',
  从事税收信息化管理工作:'Manage IT systems for tax administration.',
  从事综合业务管理工作:'Coordinate day-to-day operations.',
  '主要从事文字材料撰写、综合管理等工作':'Draft official documents and provide administrative support.',
  从事海关一线监管工作:'Perform frontline customs inspections.',
  主要从事税务稽查相关工作:'Conduct tax audits and related reviews.',
  主要从事海事综合管理工作:'Coordinate maritime administration.',
  邮政行业监督管理:'Monitor and regulate the postal sector.',
  主要从事基层海事执法或综合管理工作:'Enforce maritime regulations locally or handle general administrative duties.',
  从事党务工作:'Handle Party affairs.',
  从事财政监管业务工作:'Oversee public finances.',
  从事国家审计工作:'Audit public funds and government activities.'
};


const fieldsOfStudy={
  研究生:'Postgraduate',本科:'Undergraduate',专科:'Associate degree',大专:'Associate degree',
  不限:'Any field',限制:'Restrictions',硕士研究生:'Master’s',博士研究生:'Doctoral',
  以研究生专业报考:'Applying with a postgraduate degree',以本科专业报考:'Applying with a bachelor’s degree',
  财政学:'Public Finance',经济学:'Economics',金融学:'Finance',财会审计:'Accounting and Auditing',法学:'Law',计算机:'Computing',
  统计学:'Statistics',经济与贸易:'Economics and Trade',数学:'Mathematics',电子信息:'Electronic Information Engineering',
  中国语言文学:'Chinese Language and Literature',计算机科学与技术:'Computer Science and Technology',
  新闻传播学:'Journalism and Communication',工商管理:'Business Administration',会计学:'Accounting',社会保障:'Social Security',
  管理科学与工程:'Management Science and Engineering',公共管理:'Public Administration',财务管理:'Financial Management',
  软件工程:'Software Engineering',电子商务:'E-commerce',审计:'Auditing',法律:'Law',审计学:'Auditing',
  马克思主义理论:'Marxist Theory',土木工程:'Civil Engineering',网络空间安全:'Cybersecurity',信息与通信工程:'Information and Communication Engineering',
  电子科学与技术:'Electronic Science and Technology',政治学:'Political Science',新闻学:'Journalism',英语:'English',
  信息管理与信息系统:'Information Management and Information Systems',外国语言文学:'Foreign Languages and Literature',
  自动化:'Automation',应用经济学:'Applied Economics',资产评估:'Asset Valuation',机械:'Mechanical Engineering',建筑学:'Architecture',建筑:'Architecture',
  国际商务:'International Business',数据科学与大数据技术:'Data Science and Big Data Technology',
  智能科学与技术:'Intelligent Science and Technology',英语相关专业:'English and related fields',能源动力:'Energy and Power Engineering',
  城乡规划学:'Urban and Rural Planning',人工智能:'Artificial Intelligence',城乡规划:'Urban and Rural Planning',网络工程:'Network Engineering',
  社会学:'Sociology',机械工程:'Mechanical Engineering',食品科学与工程:'Food Science and Engineering',电气:'Electrical Engineering',
  汉语言文学:'Chinese Language and Literature',知识产权:'Intellectual Property',信息安全:'Information Security',
  农业经济管理:'Agricultural Economics and Management',环境科学与工程:'Environmental Science and Engineering',
  计算机技术:'Computer Technology',工程管理:'Engineering Management',哲学:'Philosophy',金融:'Finance',会计:'Accounting',
  大数据技术与工程:'Big Data Technology and Engineering',教育学:'Education',工学:'Engineering',化学:'Chemistry',土地资源管理:'Land Resource Management',
  经济法学:'Economic Law',电子信息工程:'Electronic Information Engineering',临床医学:'Clinical Medicine',诉讼法学:'Procedural Law',
  '法律（法学）':'Law (for law graduates)','法律（非法学）':'Law (for non-law graduates)',宪法学与行政法学:'Constitutional and Administrative Law',
  公安学:'Public Security Studies',安全科学与工程:'Safety Science and Engineering',应用统计:'Applied Statistics',
  水利工程:'Water Resources Engineering',心理学:'Psychology',海关稽查:'Customs Auditing',海关管理:'Customs Administration',
  海关检验检疫安全:'Customs Inspection and Quarantine Safety',农学:'Agriculture',通信工程:'Communications Engineering',
  图书情报与档案管理:'Library, Information and Archival Management',材料:'Materials Science',
  刑法学:'Criminal Law',管理学:'Management',交通运输:'Transportation',电子与计算机工程:'Electronic and Computer Engineering',
  理学:'Natural Sciences',植物保护:'Plant Protection',大数据管理与应用:'Big Data Management and Applications',
  水利水电工程:'Water Resources and Hydropower Engineering',化工与制药:'Chemical and Pharmaceutical Engineering',矿业:'Mining',
  测绘:'Surveying and Mapping',社会工作:'Social Work',行政管理:'Public Administration',公共管理学:'Public Administration',
  物理学:'Physics',电气工程:'Electrical Engineering',新闻与传播:'Journalism and Communication',产业经济学:'Industrial Economics',
  交通运输工程:'Transportation Engineering',食品质量与安全:'Food Quality and Safety',工程造价:'Construction Cost Management',
  材料科学与工程:'Materials Science and Engineering',应用统计学:'Applied Statistics',林学:'Forestry',数字经济:'Digital Economy',
  信息工程:'Information Engineering',经济统计学:'Economic Statistics',动力工程及工程热物理:'Power Engineering and Engineering Thermophysics',
  核科学与技术:'Nuclear Science and Technology',风景园林:'Landscape Architecture',园林:'Landscape Gardening',
  园林植物与观赏园艺:'Landscape Plants and Ornamental Horticulture',专业硕士:'Professional master’s degree',
  信息与计算科学:'Information and Computing Science',数学与应用数学:'Mathematics and Applied Mathematics',税收学:'Taxation',新闻传播:'Journalism and Communication',
  经济金融:'Economics and Finance',文秘:'Secretarial Studies',财政:'Public Finance',计算机应用技术:'Computer Applications',
  计算机软件与理论:'Computer Software and Theory',计算机系统结构:'Computer Architecture',教育:'Education',国际贸易学:'International Trade',
  经济法:'Economic Law',财务会计:'Financial Accounting',会计与审计:'Accounting and Auditing',财务会计教育:'Accounting Education',
  '法学、管理学及相关专业':'Law, Management and related fields'
};
const programs={
  大学生村官:'College Graduate Village Officials Program',
  农村义务教育阶段学校教师特设岗位计划:'Special Teaching Posts Program for Rural Schools',
  '“三支一扶”计划':'Three Supports and One Assistance Program',
  大学生志愿服务西部计划:'College Volunteers for Western China Program',
  '在军队服役5年（含）以上的高校毕业生退役士兵':'College graduates who completed at least 5 years of military service'
};
const conditions={
  '报名时请在专业栏中同时填写专业名称和专业代码':'Enter the full name and code of your major on the application',
  '专业考试信息参见《2027年度国家金融监督管理总局招考职位专业科目笔试考试大纲》':'See the National Financial Regulatory Administration’s 2027 written examination syllabus for specialist roles',
  '专业考试信息参见《2027年度国家金融监督管理总局招考职位专业科目笔试大纲》':'See the National Financial Regulatory Administration’s 2027 written examination syllabus for specialist roles',
  '职位要求专业条件为报考者最高学历对应专业':'The major for your highest qualification must meet the listed requirements',
  '高等学历教育各阶段均需同时取得相应学历学位':'Both a graduation certificate and a degree are required for each level of higher education completed',
  '高等学历教育各阶段均需取得相应学历和学位':'Both a graduation certificate and a degree are required for each level of higher education completed',
  '限应届高校毕业生报考':'Open only to new university graduates',
  '请在备注栏中注明本人具有应届高校毕业生身份':'State in the remarks section that you are a new university graduate',
  '请在备注栏中注明本人具有2027届高校毕业生身份':'State in the remarks section that you are a 2027 university graduate',
  现场一线岗位:'Frontline role involving fieldwork',
  考生必须具备与填报学历及专业相应的学位:'You must hold a degree matching the level and field of study on your application',
  考生须具备与填报学历及专业相应的学位:'You must hold a degree matching the level and field of study on your application',
  本职位所指专业为具体专业名称:'The listed fields refer to specific majors',
  '身体条件须符合《公务员录用体检特殊标准（试行）》':'Applicants must meet the provisional special medical standards for civil service recruitment',
  '父母、配偶或子女已移居国（境）外的，不得报考':'Applicants whose parents, spouse or children have emigrated are ineligible',
  '非公派原因，曾六个月以上在国（境）外留学、工作、生活的，不得报考':'Applicants who have studied, worked or lived overseas for six months or more other than on an official assignment are ineligible',
  '具有《公安机关录用人民警察政治考察工作办法》第八条、第九条情形的，不得报考':'The exclusions in Articles 8 and 9 of the political vetting rules for police recruitment apply',
  '符合公安部网站补充公告有关要求':'Applicants must meet the additional requirements published by the Ministry of Public Security',
  '按照招录人民警察要求开展体能测评':'A physical fitness test is required under police recruitment standards',
  '需24小时倒班':'Rotating shifts provide 24-hour coverage',
  '考生报名前，请查看海事局官网www.msa.gov.cn人事信息专栏中有关本次公务员招考的具体说明':'Before applying, check the personnel section of www.msa.gov.cn for instructions from the Maritime Safety Administration',
  '住宿自理':'Applicants must arrange their own accommodation',
  '职位要求专业为职位要求最低学历及以上各学历阶段对应专业之一即可':'A qualifying major at the minimum education level or any higher level is sufficient',
  '工作强度大、任务重':'This role involves a demanding workload',
  '按《公务员录用考察办法（试行）》《公安机关录用人民警察政治考察工作办法》开展考察':'Vetting follows the provisional civil service recruitment rules and the political vetting rules for police recruitment',
  '按《公安机关录用人民警察体能测评项目和标准》进行体能测评':'The physical fitness test follows police recruitment standards',
  '请按照“移民管理警察招考小助手”微信小程序发布的《报名信息填报指南》规范填写报名信息':'Follow the application instructions in the immigration police recruitment mini program on WeChat',
  '按《公务员录用体检特殊标准（试行）》进行体检，对《公务员录用体检特殊标准（试行）》未作规定的项目，按《公务员录用体检通用标准（试行）》执行，视力标准可询招录单位':'Special civil service medical standards apply. The general standards cover items outside their scope. Contact the hiring agency for vision requirements',
  服从处内二次分配:'Applicants must accept reassignment within the division',
  须服从二次分配:'Applicants must accept reassignment',
  '专业能力测试安排，详见海关总署网站（www.customs.gov.cn）':'See www.customs.gov.cn for the skills assessment schedule',
  本单位不提供宿舍:'Staff housing is unavailable',
  '请在外语水平栏注明已获得的英语等级证书及成绩':'List your English qualifications and scores in the language section',
  '报名时请写明大学英语级别和具体分数':'Include your CET level and score on the application',
  '要求具有2年以上基层工作经历，请在简历栏中注明相关经历':'At least 2 years of grassroots work experience are required. Include this experience in the résumé section',
  '有固定的探亲假和休假安排':'Annual leave and home visits follow a fixed schedule',
  '非应届高校毕业生报考，应具有2年以上商业性金融机构、经济部门或相关专业工作经历':'Applicants other than new graduates need at least 2 years of experience with a commercial financial institution, an economic affairs department or a related field',
  '应具有2年以上商业性金融机构、经济部门或相关专业工作经历':'At least 2 years of experience with a commercial financial institution, an economic affairs department or a related field are required',
  '须以最高学历所学主修专业报考':'Apply using the major for your highest qualification',
  '毕业证书和学位证书上的专业名称要求一致':'Your graduation and degree certificates must show the same major',
  '现场一线岗位，须节假日值班及倒班工作，室外作业，条件艰苦':'This frontline role requires shift work, holiday duty and outdoor work in challenging conditions',
  '落户需符合当地有关政策，单位无法办理集体户口':'Local household registration rules apply. The employer cannot arrange collective household registration',
  '报名时请写明各阶段专业准确名称':'Enter the exact name of your major at each education level',
  '研究生学历报考者须同时具有本科和研究生学历学位':'Postgraduate applicants must hold both graduation and degree certificates at undergraduate and postgraduate levels',
  '掌握一定的党内法规知识，有较强的专业素养、文字表达能力和组织协调能力':'Applicants should be familiar with internal Party regulations and have strong professional, writing and coordination skills',
  '个人经历填写要求连续准确、没有断档（待业请注明）':'Provide a complete and accurate activity history, including any periods of unemployment',
  '工资待遇按人民警察标准执行':'Police pay scales apply',
  '享受加班补贴和值勤岗位津贴':'Overtime and duty allowances are provided',
  '单位提供食宿':'Meals and accommodation are provided',
  '每年有固定探亲假和休假安排':'Annual leave and home visits follow a fixed schedule each year'
};


function civilClause(text){
  const line=text.replace(/^专业考试信息请参见/,'专业考试信息参见');
  if(conditions[line])return conditions[line];
  let match;
  if((match=/^限?(20\d\d)?届?高校毕业生(?:报考)?$/.exec(line))&&match[1])return 'Open to the university graduating class of '+match[1];
  if(/^限?应届高校毕业生(?:报考)?$/.test(line))return 'Open only to new university graduates';
  if((match=/^限?(20\d\d)届毕业生(?:报考)?$/.exec(line)))return 'Open to the graduating class of '+match[1];
  if((match=/^限?([男女])性(?:报考)?$/.exec(line)))return match[1]==='男'?'Male applicants only':'Female applicants only';
  if((match=/^(?:在?本(?:单位|职位|岗位))?(?:最低服务(?:年限|期)|服务期至少)为?(\d+|五)年(（含试用期）)?$/.exec(line))){
    const years=match[1]==='五'?'5':match[1];
    return 'Minimum service commitment of '+years+(years==='1'?' year':' years')+(match[2]?', including probation':'');
  }
  if((match=/^(?:咨询|联系)电话[：:]\s*([\d /,，-]+)$/.exec(line)))return 'Contact number '+match[1].replace(/，/g,', ');
  if((match=/^有(\d+)年及以上与职位简介相关的工作经历$/.exec(line)))return 'At least '+match[1]+' years of work experience related to the listed duties are required';
  if((match=/^专业能力测试的内容为对党的大政方针的理解把握能力和相应专业能力，占综合成绩的(\d+)%$/.exec(line)))return 'The assessment covers your understanding of major Party policies and your professional skills. It accounts for '+match[1]+'% of the overall score';
  if((match=/^(?:要求)?(本科生|研究生|全国)?大学英语([四六])级(?:考试)?(?:成绩达到|成绩在)?(\d+)分及以上$/.exec(line))){
    const group=match[1]==='本科生'?' for undergraduate applicants':match[1]==='研究生'?' for postgraduate applicants':'';
    return 'Minimum CET-'+(match[2]==='四'?4:6)+' score of '+match[3]+group;
  }
  if((match=/^大学英语([四六])级60分（100分制）或425分（710分制）及以上（雅思成绩在6.5分及以上或托福成绩在90分及以上符合），并在外语水平一栏注明已获得的英语等级证书及成绩$/.exec(line))){
    return 'Minimum CET-'+(match[1]==='四'?4:6)+' score of 60/100 or 425/710. IELTS 6.5 or TOEFL 90 also meets the minimum. List your English qualifications and scores in the language section';
  }
  if((match=/^要求大学英语([四六])级成绩在425分及以上（雅思成绩在6分及以上、托福成绩在80分及以上、取得英语专业四级或专业八级合格证书亦可），请在外语水平栏注明已获得的英语等级证书及成绩$/.exec(line))){
    return 'Minimum CET-'+(match[1]==='四'?4:6)+' score of 425. Alternatives include IELTS 6 or above, TOEFL 80 or above, or a pass in TEM-4 or TEM-8. Include your qualifications and scores in the language section';
  }
  return '';
}
function civilSubject(value){
  const key=value.replace(/类$/,'');
  if(fieldsOfStudy[key])return fieldsOfStudy[key];
  const professional=/^(.+?)(硕士)?[（(]专业硕士[）)]$/.exec(key);
  if(professional&&fieldsOfStudy[professional[1]])return 'Professional Master’s in '+fieldsOfStudy[professional[1]];
  return '';
}

// Never infer eligibility from partial fragments. Keep codes, grade levels,
// dates, percentages and qualifiers from the original text in the same order.
export function civilEnglish(text,lookup){
  const clean=text.trim().replace(/[。；]+$/,'');
  if(publicPosts[text])return publicPosts[text];
  if(duties[clean])return duties[clean];
  const eligible=clean.split('、');
  if(eligible.every(part=>programs[part]))return eligible.map(part=>programs[part]).join(' · ');
  const subject=civilSubject(clean);
  if(subject)return subject;
  function fragment(raw){
    const original=raw.trim();
    if(!original)return '';
    if(!/[\u3400-\u9fff]/.test(original))return original;
    const direct=civilSubject(original)||civilClause(original);
    if(direct)return direct;
    const pieces=original.split(/([A-Za-z]?\d[\d.\-]*(?:[A-Za-z](?![A-Za-z]))?)/);
    const result=[];
    for(const piece of pieces){
      const block=piece.trim();
      if(!block)continue;
      if(!/[\u3400-\u9fff]/.test(block)){result.push(block);continue;}
      const key=block.replace(/^[， ,（()）\s。]+|[， ,（()）\s。]+$/g,'');
      const target=civilSubject(key)||civilClause(key)||lookup(key);
      if(!target)return '';
      result.push(block.replace(key,()=>target.replace(/^Category(?: of|:)\s*/i,'')));
    }
    return result.join(' ').replace(/（/g,' (').replace(/）/g,')').replace(/，/g,', ')
      .replace(/([a-z])\(/gi,'$1 (').replace(/\s+([,)%])/g,'$1').replace(/\(\s+/g,'(').replace(/\. \./g,'.').replace(/\s+/g,' ').trim();
  }
  function section(raw){
    const line=raw.trim();
    if(!line)return '';
    const numbering=/^(\d+)[.、](?=[^0-9])/.exec(line);
    const actual=numbering?line.slice(numbering[0].length).trim():line;
    const prefix=numbering?numbering[1]+'. ':'';
    let translated=civilClause(actual)||duties[actual]||publicPosts[actual];
    if(!translated&&actual.includes('，')){
      const clauses=actual.split('，').map(civilClause);
      if(clauses.every(Boolean))translated=clauses.join('. ');
    }
    if(!translated){
      const parts=actual.split(/([、：:,])/);
      const labels=[];
      for(const part of parts){
        if(!part)continue;
        const separators={'、':', ','：':': ',':':': ',',':', '};
        const label=separators[part]||fragment(part);
        if(!label)return '';
        labels.push(label);
      }
      translated=labels.join('').replace(/([)])\s*(?=Postgraduate|Undergraduate|Master’s|Doctoral|Associate degree)/g,'$1\n');
    }
    return prefix+translated;
  }
  const chunks=clean.split(/[。；;\n]/).map(s=>s.trim()).filter(Boolean);
  const translated=chunks.map(section);
  if(!translated.length||!translated.every(Boolean))return '';
  const output=translated.join('\n');
  if((text.match(/\d{2,}/g)||[]).some(id=>!output.includes(id)))return '';
  return output;
}


export const localeJobs={
  '岗位详细说明':'Job description','正在读取岗位说明…':'Loading job description…',
  '暂时无法读取岗位说明，请点「查看与申请」查看招聘原文。':'The description is unavailable here. Select “View & apply” to read the original posting.',
  '查看招聘原文':'Show original','查看译文':'Show translation','岗位要求译文':'Job description in English',
  '译文仅供参考。编辑和分析使用上方原文。':'This translation is for reference. Edits and analysis use the original text above.',
  '岗位职责':'Responsibilities','岗位职责：':'Responsibilities','职位职责':'Responsibilities','工作职责':'Responsibilities',
  '任职要求':'Qualifications','任职要求：':'Qualifications','职位要求':'Qualifications','岗位要求':'Job requirements',
  '工作内容':'What you’ll do','岗位描述':'Job description','加分项':'Preferred qualifications',
  '工作地点':'Location','岗位亮点':'Role highlights','申请条件':'Eligibility','福利待遇':'Benefits',
  '本科及以上学历':'Bachelor’s degree or higher','工作经验不限':'No prior experience required',

  ...publicPosts,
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
  专业:'Field of study',学位:'Degree',职位简介:'Responsibilities',政治面貌:'Political affiliation',基层工作最低年限:'Minimum grassroots work experience',
  服务基层项目经历:'Eligible community service programs',考试类别:'Exam category',落户地点:'Household registration location',
  '完整条件与限制见本批次招录文件。':'See the notice for full terms and restrictions.',
  '没有符合条件的收藏。':'No saved jobs match.', '没有匹配的职位，请更换关键词或清除筛选。':'No matching jobs. Change your search or clear filters.',招录职位页码:'Civil service page number',
  香港特区:'Hong Kong',香港特区政府公务员:'Hong Kong civil service',香港特别行政区政府公务员招聘:'Hong Kong Government civil service jobs',
  '香港特区实行独立的公务员招录制度。除另有指明外，获聘时须为香港特别行政区永久性居民。须满足语言及《基本法及香港国安法》测试等要求，具体资格以职位公告为准。':'Hong Kong has a separate hiring system. Permanent residency at appointment is generally required. Check each notice for residency, language, Basic Law and National Security Law test requirements.',
  '本批次单独统计，不计入可申请职位。含参照公务员法管理的职位，完整报考条件见招考简章。':'Counted separately from open jobs. Includes equivalent public roles. See the official notice for eligibility.',
  '本批次单独统计，不计入可申请职位。依据机构性质字段区分公务员和参公，含定向招录等五张工作表。':'Counted separately from open jobs. Five tables include targeted recruitment. Agency type distinguishes equivalent public roles.',
  '本批次单独统计，不计入可申请职位。附件1含六张工作表。县级以上机关表未逐项标明是否参公，按公务员及参公合并列示。地区根据招考单位和职位确定，不使用考区推测工作地。':'Counted separately from open jobs. Annex 1 has six tables. County and higher roles include equivalent public roles. Locations follow the agency and role, not exam districts.',
  '本批次单独统计，不计入可申请职位。公告所附二维码指向的附件1，职位性质按表内公务员、人民警察列示。':'Counted separately from open jobs. Annex 1 from the notice lists civil service and police jobs.',
  安徽快丫网络科技有限公司:'Anhui Kuaiya Network Technology Co., Ltd.',
  档案管理岗:'Records Management Officer',综合文字岗:'General Correspondence Officer',
  '综合业务处室一级主任科员及以下职位10':'General Affairs Division · Principal Staff Member (Grade 1 or below), Position 10',
  中共党员:'Member of the Communist Party of China',中共党员或共青团员:'Member of the CPC or the Communist Youth League',
  与最高学历相对应的学位:'A degree corresponding to your highest qualification',硕士:'Master’s',学士:'Bachelor’s',博士:'Doctorate',
  无要求:'None required',无限制:'No restriction',一年:'1 year',二年:'2 years',三年:'3 years',五年以上:'5 years or more',
  中央机关及其省级直属机构综合管理类:'General administration in central agencies and their provincial branches',
  行政执法类:'Administrative law enforcement','市（地）级及以下直属机构综合管理类':'General administration in local branches at prefecture level or below',
  大学生村官:'Graduate village officials','“三支一扶”计划':'Three Supports and One Assistance program',
  大学生志愿服务西部计划:'College Volunteers for Western China program',
  农村义务教育阶段学校教师特设岗位计划:'Special teaching posts in rural compulsory education',
  '在军队服役5年（含）以上的高校毕业生退役士兵':'College graduates with at least five years of military service who have left service',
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

// Interpolate interface labels without changing the values used for filters.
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
  [/^([\d,]+) 个职位\s+·\s+招录 ([\d,]+) 人$/,(_,n,seats)=>n+(n==='1'?' role':' roles')+' · '+seats+(seats==='1'?' opening':' openings')],
  [/^([\d,]+) 个匹配职位(?: · 招录 ([\d,]+) 人)?$/,(_,n,seats)=>n+(n==='1'?' match':' matches')+(seats?' · '+seats+(seats==='1'?' opening':' openings'):'')],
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

// Public posting locations have mixed Chinese and English formats. These labels
// are never written to job.location, search controls, application records or links.
const jobPlaces={
  ...places,
  格里尔:'Greer',亨德森维尔:'Hendersonville',普罗维登司:'Providence',圣克劳德:'St. Cloud',
  卡拉马祖:'Kalamazoo',埃尔克格罗夫:'Elk Grove',萨利纳斯:'Salinas',常熟:'Changshu',克孜勒苏柯尔克孜:'Kizilsu',
  海西州:'Haixi',巴音郭楞州:'Bayingolin',海西:'Haixi',巴音郭楞:'Bayingolin',格尔木市:'Golmud',
  察哈尔右翼中旗:'Qahar Right Middle Banner',察哈尔右翼前旗:'Qahar Right Front Banner',察哈尔右翼后旗:'Qahar Right Rear Banner',
  东乡族自治县:'Dongxiang Autonomous County',鄂温克族自治旗:'Ewenki Autonomous Banner',西盟佤族自治县:'Ximeng Autonomous County',
  乌鲁木齐市:'Urumqi',南宁市:'Nanning',重庆市:'Chongqing',长春市:'Changchun',长乐区:'Changle District',
  全国:'Nationwide',其他:'Other',国外:'Overseas',利雅得:'Riyadh',科威特城:'Kuwait City',多哈:'Doha',
  麦纳麦:'Manama',广岛:'Hiroshima',名古屋:'Nagoya',札幌:'Sapporo',福冈:'Fukuoka',开罗:'Cairo',莫斯科:'Moscow',
  延布:'Yanbu',吉达:'Jeddah',达曼:'Dammam',森尼韦尔:'Sunnyvale',弗里蒙特:'Fremont',太阳城:'Sun City',
  卡森:'Carson',格林维尔:'Greenville',圣迭戈:'San Diego',阿波普卡:'Apopka',博伊西:'Boise',萨克拉门托:'Sacramento',
  波蒂奇县:'Portage County',肖特山:'Short Hills',坦帕:'Tampa',肖尼:'Shawnee',
  广西壮族自治区:'Guangxi',宁夏回族自治区:'Ningxia',新疆维吾尔自治区:'Xinjiang',
  内蒙古自治区:'Inner Mongolia',西藏自治区:'Tibet',広島市:'Hiroshima',名古屋市:'Nagoya',札幌市:'Sapporo',福岡市:'Fukuoka',
  浦东新区:'Pudong New Area',滨海新区:'Binhai New Area',两江新区:'Liangjiang New Area',
  工业园区:'Industrial Park',东湖新技术开发区:'Donghu High-tech Zone',东湖高新区:'Donghu High-tech Zone',
  朝阳区:'Chaoyang District',厦门市:'Xiamen',厦门:'Xiamen',惠城区:'Huicheng District',龙泉驿区:'Longquanyi District',
  长洲区:'Changzhou District',长丰县:'Changfeng County',长汀县:'Changting County',长安区:"Chang’an District",
  闵行区:'Minhang District',新罗区:'Xinluo District',鱼峰区:'Yufeng District',江北区:'Jiangbei District',
  伊金霍洛旗:'Ejin Horo Banner',东城区:'Dongcheng District',西城区:'Xicheng District',黄埔区:'Huangpu District',
  黑龙江:'Heilongjiang',东莞:'Dongguan',海淀区:'Haidian District',雄安新区:"Xiong’an New Area",
  印度尼西亚:'Indonesia',马尼拉:'Manila',雅加达:'Jakarta',波哥大:'Bogotá',波哥大首都区:'Bogotá D.C.',
  纽瓦克:'Newark',贝尔维尤:'Bellevue',古尔冈:'Gurugram',英格兰:'England',门洛帕克:'Menlo Park',
  华沙:'Warsaw',里斯本:'Lisbon',帕洛阿尔托:'Palo Alto',开普敦:'Cape Town',绍斯菲尔德:'Southfield',
  阿卜杜拉国王经济城:'King Abdullah Economic City',赫兹利亚:'Herzliya',法兰克福:'Frankfurt',杜塞尔多夫:'Düsseldorf',
  巴塞罗那:'Barcelona',卡里:'Cary',沃尔瑟姆:'Waltham',奥罗拉:'Aurora',布宜诺斯艾利斯:'Buenos Aires',
  巴兰基亚:'Barranquilla',麦德林:'Medellín',贝塞斯达:'Bethesda',赫尔辛基:'Helsinki',布达佩斯:'Budapest',
  韦斯特莱克:'Westlake',伦顿:'Renton',布拉格:'Prague',海得拉巴:'Hyderabad',贝尔格莱德:'Belgrade',
  汉堡:'Hamburg',卡利:'Cali',观塘:'Kwun Tong',圣迭戈市:'San Diego',哥本哈根:'Copenhagen',
  旧金山湾区:'San Francisco Bay Area',金奈:'Chennai',古德伊尔:'Goodyear',默瑟岛:'Mercer Island',
  约翰内斯堡:'Johannesburg',密西沙加:'Mississauga',特拉维夫区:'Tel Aviv District',卡尔弗城:'Culver City',
  特拉维夫:'Tel Aviv',海兰帕克:'Highland Park',哈里亚纳邦:'Haryana',布加勒斯特:'Bucharest',
  诺瓦托:'Novato',奥克兰:'Auckland',安大略省:'Ontario',不列颠哥伦比亚省:'British Columbia',
  魁北克省:'Quebec',艾伯塔省:'Alberta',新南威尔士州:'New South Wales',萨克森安哈尔特州:'Saxony-Anhalt',
  纽约市:'New York City',华盛顿特区:'Washington DC',哥伦比亚特区:'District of Columbia',
  远程:'Remote',混合办公:'Hybrid',居家办公:'Home based',现场办公:'Office based',全球:'Worldwide',
  欧洲:'Europe',美洲:'Americas',拉丁美洲:'Latin America',亚太地区:'APAC',欧洲中东和非洲:'EMEA',
};
const toZh=new Map();
for(const [zh,en] of Object.entries(jobPlaces)){
  if(!zh.includes(' · ')&&!toZh.has(en.toLowerCase()))toZh.set(en.toLowerCase(),zh);
}
for(const [zh,en] of mainlandCities)toZh.set(en.toLowerCase(),zh);
const states='AL 阿拉巴马 Alabama|AK 阿拉斯加 Alaska|AZ 亚利桑那 Arizona|AR 阿肯色 Arkansas|CA 加利福尼亚 California|CO 科罗拉多 Colorado|CT 康涅狄格 Connecticut|DE 特拉华 Delaware|FL 佛罗里达 Florida|GA 佐治亚 Georgia|HI 夏威夷 Hawaii|ID 爱达荷 Idaho|IL 伊利诺伊 Illinois|IN 印第安纳 Indiana|IA 艾奥瓦 Iowa|KS 堪萨斯 Kansas|KY 肯塔基 Kentucky|LA 路易斯安那 Louisiana|ME 缅因 Maine|MD 马里兰 Maryland|MA 马萨诸塞 Massachusetts|MI 密歇根 Michigan|MN 明尼苏达 Minnesota|MS 密西西比 Mississippi|MO 密苏里 Missouri|MT 蒙大拿 Montana|NE 内布拉斯加 Nebraska|NV 内华达 Nevada|NH 新罕布什尔 New Hampshire|NJ 新泽西 New Jersey|NM 新墨西哥 New Mexico|NY 纽约 New York|NC 北卡罗来纳 North Carolina|ND 北达科他 North Dakota|OH 俄亥俄 Ohio|OK 俄克拉何马 Oklahoma|OR 俄勒冈 Oregon|PA 宾夕法尼亚 Pennsylvania|RI 罗得岛 Rhode Island|SC 南卡罗来纳 South Carolina|SD 南达科他 South Dakota|TN 田纳西 Tennessee|TX 得克萨斯 Texas|UT 犹他 Utah|VT 佛蒙特 Vermont|VA 弗吉尼亚 Virginia|WA 华盛顿 Washington|WV 西弗吉尼亚 West Virginia|WI 威斯康星 Wisconsin|WY 怀俄明 Wyoming';
const stateCodes={};
for(const state of states.split('|')){
  const [,code,zh,en]=/^(\w+) (\S+) (.+)$/.exec(state);
  stateCodes[code]=zh+'州';
  if(!toZh.has(en.toLowerCase()))toZh.set(en.toLowerCase(),zh+'州');
}
const aliases={
  "agu":"阿瓜斯卡连特斯州","am":"亚马孙州","amer":"美洲","atl":"亚特兰大",
  "africa":"非洲","aguascalientes":"阿瓜斯卡连特斯","alexandria":"亚历山大","all location":"所有地点",
  "allen":"艾伦","allentown":"阿伦敦","alpharetta office":"阿尔法利塔办公室","andover":"安多弗",
  "ann arbor":"安娜堡","anywhere in ireland":"爱尔兰境内均可","anzoategui":"安索阿特吉","aracaju":"阿拉卡茹",
  "argentina.":"阿根廷","arlington":"阿灵顿","ashburn":"阿什本","ashdod":"阿什杜德",
  "asia & pacific":"亚太地区","atlanta metropolitan area":"亚特兰大都会区","atlanta warehouse":"亚特兰大仓库","atlantic city":"大西洋城",
  "auckland region":"奥克兰大区","austin tx":"得克萨斯州奥斯汀","australian capital territory":"澳大利亚首都领地","bcn":"下加利福尼亚州",
  "baden-württemberg":"巴登-符腾堡州","bagdad":"巴格达","bahir dar":"巴赫达尔","bali":"巴厘岛",
  "baltic region":"波罗的海地区","bangalore office":"班加罗尔办公室","battery road":"百得利路","bavaria":"巴伐利亚州",
  "belem":"贝伦","belen":"贝伦","benalillo":"伯纳利欧","bend":"本德",
  "bentonville":"本顿维尔","bergamo":"贝加莫","berlin and munich":"柏林和慕尼黑","beverly hills":"比佛利山庄",
  "birkirkara":"比尔基卡拉","bitstamp":"Bitstamp","bjuv":"比尤夫","bloomington":"布卢明顿",
  "boca raton":"博卡拉顿","bogota d.c.":"波哥大首都区","bothell":"博塞尔","brampton":"布兰普顿",
  "brandon":"布兰登","brasil":"巴西","brighton":"布赖顿","brighton beach":"布赖顿海滩",
  "brisbane office":"布里斯班办公室","brookings":"布鲁金斯","brooklyn":"布鲁克林","brownsville":"布朗斯维尔",
  "brussel":"布鲁塞尔","bruxelles":"布鲁塞尔","buckhead":"巴克海德","buena park":"布埃纳帕克",
  "burlingame":"伯灵格姆","burlington":"伯灵顿","ca-toronto":"加拿大多伦多","ca. usa":"美国加州",
  "ce":"塞阿拉州","chh":"奇瓦瓦州","cairo. egypt":"埃及开罗","camp naico de venezuela":"委内瑞拉 Naico 营地",
  "campbell":"坎贝尔","campina grande":"大坎皮纳","canada hybrid":"加拿大混合办公","canada-toronto":"加拿大多伦多",
  "cancun":"坎昆","canoga park":"卡诺加公园","canton":"坎顿","capital region of denmark":"丹麦首都大区",
  "capital regiondenmark":"丹麦首都大区","carlsbad":"卡尔斯巴德","cascavel":"卡斯卡韦尔","central asia & south caucasus":"中亚和南高加索",
  "central europe & balkans":"中欧与巴尔干地区","central world office":"中央世界办公室","champaign":"尚佩恩","chandler":"钱德勒",
  "chapel hill":"教堂山","charleston":"查尔斯顿","charlottesville":"夏洛茨维尔","chesapeake":"切萨皮克",
  "chicago warehouse":"芝加哥仓库","chihuahua":"奇瓦瓦","chiyoda":"千代田","ciudad de méxico":"墨西哥城",
  "clearwater":"克利尔沃特","clinic & clinic":"诊所","coldwater":"科尔德沃特","columbia":"哥伦比亚市",
  "coney island":"康尼岛","conshohocken":"康舍霍肯","continental us + hawaii":"美国本土及夏威夷","continental us + hawaii + canada only":"仅限美国本土、夏威夷及加拿大",
  "coolidge":"柯立芝","corrales":"科拉莱斯","corte madera":"科尔特马德拉","cote d'ivoire":"科特迪瓦",
  "cote d'lvoire":"科特迪瓦","czech republic":"捷克","de-greenville":"特拉华州格林维尔","df":"联邦区",
  "dnu":"DNU","dallas-fort worth":"达拉斯-沃思堡","dayton":"代顿","dearborn":"迪尔伯恩",
  "debre brehan":"德布雷伯尔汉","deliveroo":"Deliveroo","denton":"丹顿","des moines":"得梅因",
  "dubai united arab emirates":"阿联酋迪拜","east africa":"东非","east coast":"东海岸","east houston":"休斯敦东部",
  "edinburg":"爱丁堡","edison & princeton":"爱迪生和普林斯顿","erie":"伊利","essonne":"埃松省",
  "eugene":"尤金","evansville":"埃文斯维尔","everett":"埃弗里特","fl jacksonville":"佛罗里达州杰克逊维尔",
  "fl-jacksonville":"佛罗里达州杰克逊维尔","fairfield":"费尔菲尔德","fargo":"法戈","fayetteville":"费耶特维尔",
  "fayettville":"费耶特维尔","field-based":"外勤","firenze":"佛罗伦萨","fl 2":"二楼",
  "forest hills":"森林小丘","fortaleza":"福塔莱萨","framingham":"弗雷明汉","frankfurt am main":"美因河畔法兰克福",
  "fredericksburg":"弗雷德里克斯堡","gbr":"英国","go":"戈亚斯州","gsp prestons":"GSP 普雷斯顿斯",
  "gua":"瓜纳华托州","garden city":"加登城","genova":"热那亚","gilbert":"吉尔伯特",
  "glendale":"格伦代尔","goiania":"戈亚尼亚","gondar":"贡德尔","granger":"格兰杰",
  "great britain":"英国","greater chicago":"大芝加哥地区","greater detroit metropolitan area":"底特律都会区","greater philadelphia":"大费城地区",
  "guanajuato":"瓜纳华托","guoco":"国浩","gurgaon based only!":"仅限古尔冈","guwahati":"古瓦哈提",
  "göteborg":"哥德堡","he":"黑森州","hkri centre one":"兴业太古汇一座","hayward":"海沃德",
  "hempstead":"亨普斯特德","henderson":"亨德森","hermosillo":"埃莫西约","hesse":"黑森州",
  "ho chi minh_remote":"胡志明市远程","home office":"居家办公","il & new york":"伊利诺伊州及纽约","il area":"伊利诺伊州地区",
  "in-bengaluru":"印度班加罗尔","india and the philippines":"印度与菲律宾","indonesia-regional":"印度尼西亚区域","internal candidates":"内部候选人",
  "ivory coast":"科特迪瓦","jal":"哈利斯科州","jarkarta_remote":"雅加达远程","jeju":"济州",
  "jersey city":"泽西市","jersey city and rahway":"泽西市和拉威","jimma":"吉马","joinville":"茹安维尔",
  "joliet":"乔利埃特","joplin":"乔普林","ke":"肯尼亚","ksa":"沙特阿拉伯",
  "katy":"凯蒂","kfar saba":"卡法萨巴","kirkland office":"柯克兰办公室","košice":"科希策",
  "kuala lumpur office":"吉隆坡办公室","latam":"拉丁美洲","location":"地点未注明","la porte":"拉波特",
  "lake zurich":"苏黎世湖","lawrence":"劳伦斯","le bourget du lac":"勒布尔热迪拉克","leominster":"莱明斯特",
  "leon":"莱昂","levittown":"莱维敦","limpopo":"林波波省","linden":"林登",
  "lisses":"利斯","lombard":"隆巴德","london paddington":"伦敦帕丁顿","london united kingdom":"英国伦敦",
  "london- united kingdom":"英国伦敦","london-uk":"英国伦敦","long island":"长岛","los angeles metropolitan area":"洛杉矶都会区",
  "los angels":"洛杉矶","los lunas":"洛斯卢纳斯","lower saxony":"下萨克森州","lower silesian voivodeship":"下西里西亚省",
  "lunenburg":"卢嫩堡","lynnfield":"林菲尔德","lynnwood":"林伍德","mena-us ops":"中东及北非／美国运营",
  "mex":"墨西哥州","mg":"米纳斯吉拉斯州","mx- mexico city":"墨西哥城","macomb":"马科姆",
  "maharashtra":"马哈拉施特拉邦","makati":"马卡蒂","malaysia-regional":"马来西亚区域","mall of america":"美国购物中心",
  "manassas":"马纳萨斯","manaus":"马瑙斯","manhattan":"曼哈顿","manitoba":"马尼托巴省",
  "manteca":"曼特卡","maringa":"马林加","marsa":"马尔萨","mason":"梅森",
  "mcallen":"麦卡伦","medford":"梅德福","media":"米迪亚","melbourne office":"墨尔本办公室",
  "merrick":"梅里克","mesa":"梅萨","metuchen":"梅塔钦","metz":"梅斯",
  "middlebury":"米德尔伯里","monterey":"蒙特雷","montgomery":"蒙哥马利","more london":"伦敦 More London",
  "moselle":"摩泽尔省","mount laurel":"劳雷尔山","mountain view ca":"加州山景城","mountain view ca usa":"美国加州山景城",
  "mountain view-onsite":"山景城现场办公","mumbai office":"孟买办公室","mwanza":"姆万扎","mönchengladbach":"门兴格拉德巴赫",
  "nc-charlotte":"北卡罗来纳州夏洛特","nle":"新莱昂州","nw":"北莱茵-威斯特法伦州","ny-new york":"纽约州纽约市",
  "nyc metropolitan area":"纽约都会区","nyc-based":"常驻纽约市","nyc-privy":"纽约市 Privy","napa":"纳帕",
  "naperville":"内珀维尔","natal":"纳塔尔","natick":"内蒂克","neu-isenburg":"新伊森堡",
  "new cairo":"新开罗","new taipei city":"新北市","new york city metropolitan area":"纽约都会区","new york metro":"纽约都会区",
  "new york metropolitan area":"纽约都会区","new york privy hq":"纽约 Privy 总部","new-york":"纽约","newburgh":"纽堡",
  "newport beach":"纽波特比奇","no relocation provided":"不提供搬迁支持","norfolk":"诺福克","north fremantle":"北弗里曼特尔",
  "north west":"西北部","novi":"诺维","ntmaru":"Ntmaru","nuevo leon":"新莱昂州",
  "oak brook":"奥克布鲁克","oakland":"奥克兰市","oakville":"奥克维尔","ocean city":"大洋城",
  "office only":"仅限现场办公","oh":"俄亥俄州","oldanyati":"Oldanyati","one bangkok":"曼谷 One Bangkok",
  "one bangkok office":"曼谷 One Bangkok 办公室","open to candidates located in ga":"面向佐治亚州候选人","orange county":"橙县","oromia":"奥罗米亚",
  "osaki":"大崎","osijek":"奥西耶克","p.r. china":"中国","pa area":"宾夕法尼亚州地区",
  "pb":"帕拉伊巴州","pe":"伯南布哥州","perm":"长期职位","pr":"巴拉那州",
  "pt":"葡萄牙","pue":"普埃布拉州","palawan":"巴拉望","paralimni":"帕拉利姆尼",
  "patalganga plant":"帕塔尔甘加工厂","patras":"帕特雷","pensacola":"彭萨科拉","perugia":"佩鲁贾",
  "pflugerville":"普弗卢格维尔","phenix city":"菲尼克斯城","philippines-regional":"菲律宾区域","plano":"普莱诺",
  "playa vista":"普拉亚维斯塔","pleasant prairie":"普莱森特普雷里","pleasonton":"普莱森顿","pomona":"波莫纳",
  "port klang":"巴生港","port melbourne":"墨尔本港","prattville":"普拉特维尔","prince georges county":"乔治王子县",
  "princeton":"普林斯顿","pune & kuala lumpur":"浦那与吉隆坡","péronne":"佩罗讷","que":"克雷塔罗州",
  "queens":"皇后区","queensland":"昆士兰州","querétaro":"克雷塔罗","rn":"北里奥格兰德州",
  "rw":"卢旺达","ramat gan":"拉马特甘","redwood city":"雷德伍德城","regional office":"区域办公室",
  "rehovot":"雷霍沃特","remote in canada":"加拿大远程","remote in us":"美国远程","richmond":"里士满",
  "rift region":"裂谷地区","rijeka":"里耶卡","rio rancho":"里奥兰乔","riviera beach":"里维埃拉比奇",
  "riyad":"利雅得","riyadh saudi arabia":"沙特阿拉伯利雅得","roanoke":"罗阿诺克","rocklin":"罗克林",
  "rondonopolis":"龙多诺波利斯","roselle":"罗塞尔","roseville":"罗斯维尔","round rock":"朗德罗克",
  "roxbury":"罗克斯伯里","royal oak":"皇家橡树","rukanga":"鲁坎加","rutherford":"卢瑟福",
  "s.amer":"南美洲","se":"塞尔希培州","sf bay area":"旧金山湾区","sf-hq":"旧金山总部",
  "sf-san francisco. tx-frisco":"旧金山、得克萨斯州弗里斯科","sister clinic post":"关联诊所岗位","son":"索诺拉州","ssf":"南旧金山",
  "sagana":"萨加纳","salem":"塞勒姆","samut sakorn":"龙仔厝府","san bernardino warehouse":"圣贝纳迪诺仓库",
  "san francisco bay":"旧金山湾","san francisco ca usa":"美国加州旧金山","san francsico":"旧金山","san fransisco":"旧金山",
  "san rafael":"圣拉斐尔","san ġwann":"圣瓜恩","sandusky":"桑达斯基","santa fe":"圣菲",
  "santa monica":"圣莫尼卡","santiago de chile":"智利圣地亚哥","sao jose do rio preto":"圣若泽杜里奥普雷图","sao luis":"圣路易斯",
  "saudia arabia":"沙特阿拉伯","savski venac":"萨夫斯基韦纳茨","scarsdale":"斯卡斯代尔","schiller park":"席勒公园",
  "seattle and remote":"西雅图和远程","shanghai office":"上海办公室","sheepshead bay":"羊头湾","sibiu":"锡比乌",
  "silvassa plant":"锡尔瓦萨工厂","singapore guoco":"新加坡国浩","singapore office":"新加坡办公室","singapore-regional":"新加坡区域",
  "sioux falls":"苏福尔斯","sittard":"锡塔德","sittensen":"锡滕森","skåne":"斯科讷",
  "solna":"索尔纳","sonoma":"索诺马","south austin":"奥斯汀南部","south moravian":"南摩拉维亚",
  "south padre island":"南帕德里岛","south san francisco hq":"南旧金山总部","southwest":"西南部","split":"斯普利特",
  "springfield":"斯普林菲尔德","st. charles":"圣查尔斯","stamford":"斯坦福德","stamford and waterbury":"斯坦福德与沃特伯里",
  "state":"州","staunton":"斯汤顿","suite 111":"111 室","suite 1650":"1650 室",
  "suite 30":"30 室","suite a":"A 室","sydney office":"悉尼办公室","sydney or mebourne":"悉尼或墨尔本",
  "syracuse":"锡拉丘兹","søborg":"瑟堡","tor":"多伦多","tx area":"得克萨斯州地区",
  "tz":"坦桑尼亚","taichung city":"台中市","taipei city":"台北市","tangerang":"丹格朗",
  "tel aviv 1":"特拉维夫 1","tel aviv-yafo":"特拉维夫-雅法","telangana":"特伦甘纳邦","the woodlands":"伍德兰兹",
  "to be updated":"待更新","toledo":"托莱多","toro":"Toro","toronto canada":"加拿大多伦多",
  "torrance":"托兰斯","trnava":"特尔纳瓦","troy":"特洛伊","turku":"图尔库",
  "u.s.a":"美国","ug":"乌干达","us ca":"美国加州","us hybrid":"美国混合办公",
  "us-rem":"美国远程","us-sf-hq":"美国旧金山总部","us-west-remote":"美国西部远程","ut-cottonwood heights":"犹他州科顿伍德高地",
  "united states.":"美国","unites states":"美国","vac":"考卡山谷省","ver":"韦拉克鲁斯州",
  "vancouver-onsite":"温哥华现场办公","varanasi":"瓦拉纳西","vermillion":"弗米利恩","victoria":"维多利亚州",
  "virginia beach":"弗吉尼亚比奇","wa- seattle":"华盛顿州西雅图","warminster":"沃明斯特","warren & florham park":"沃伦与弗洛勒姆帕克",
  "warren and florham park":"沃伦与弗洛勒姆帕克","washington dc metro area":"华盛顿特区都会区","washington dc-metro area":"华盛顿特区都会区","wayne":"韦恩",
  "west bengal":"西孟加拉邦","west hartford":"西哈特福德","west palm beach":"西棕榈滩","western":"西部",
  "western australia":"西澳大利亚州","white plains":"怀特普莱恩斯","whittier":"惠蒂尔","wien":"维也纳",
  "wilmington":"威尔明顿","worcester":"伍斯特","worksite in modesto":"莫德斯托工作地点","wrocław":"弗罗茨瓦夫",
  "xalapa":"哈拉帕","york":"约克","youngstown":"扬斯敦","na":"未注明",
  'united states of america':'美国',usa:'美国',us:'美国','u.s.':'美国','u.s.a.':'美国',uk:'英国','u.k.':'英国',
  'united arab emirates':'阿联酋','hong kong sar':'香港',taiwan:'台湾','the netherlands':'荷兰',
  'south korea':'韩国',korea:'韩国',bangalore:'班加罗尔','sao paulo':'圣保罗',bogota:'波哥大',
  montreal:'蒙特利尔',gurgaon:'古尔冈',munchen:'慕尼黑',münchen:'慕尼黑',dusseldorf:'杜塞尔多夫',medellin:'麦德林',
  nyc:'纽约市',sf:'旧金山',cdmx:'墨西哥城',dc:'华盛顿特区','d.c.':'华盛顿特区','washington d.c.':'华盛顿特区',
  'remote-friendly':'支持远程办公','multiple locations':'多个地点',blank:'地点未注明','n/a':'未注明','select locations':'指定地点',
  'travel required':'需要出差','travel-required':'需要出差',on:'安大略省',bc:'不列颠哥伦比亚省',ab:'艾伯塔省',
  'or ns only':'或仅限新斯科舍省',sp:'圣保罗州',sea:'西雅图','san francisco bay area':'旧金山湾区',
  'greater london':'大伦敦地区',hiring:'招聘',deliveroo:'Deliveroo',central:'中环',or:'或',and:'及',
  es:'西班牙',ch:'瑞士',ie:'爱尔兰',jp:'日本',gb:'英国',mx:'墨西哥',sg:'新加坡',can:'加拿大',usca:'美国加州',
  'west coast':'西海岸',northeast:'东北部',southeast:'东南部','cottonwood heights':'科顿伍德高地',
  hoofddorp:'霍夫多普',nürnberg:'纽伦堡',kista:'希斯塔',irving:'欧文',karnataka:'卡纳塔克邦',
  'autonomous city of buenos aires':'布宜诺斯艾利斯自治市','on-site':'现场办公',onsite:'现场办公',
  'north holland':'北荷兰省',verden:'费尔登',niedersachsen:'下萨克森州',warszawa:'华沙','masovian voivodeship':'马佐夫舍省',
  'remote in the us':'美国远程',ventura:'文图拉','pune yerwada commerzone campus':'浦那耶尔沃达 Commerzone 园区',
  derby:'德比',cambridge:'剑桥',zürich:'苏黎世',hilversum:'希尔弗瑟姆','north america':'北美',
  'bangkok based':'常驻曼谷',mclean:'麦克莱恩','the philippines':'菲律宾','republic of ireland':'爱尔兰',
  scottsdale:'斯科茨代尔','malaysia-local':'马来西亚本地',frisco:'弗里斯科',chi:'芝加哥',tempe:'坦佩',
  turkey:'土耳其',corsicana:'科西卡纳','all locations':'所有地点','park avenue':'公园大道',
  'bosnia and herzegovina':'波斯尼亚和黑塞哥维那',roswell:'罗斯韦尔','costa mesa':'科斯塔梅萨',millbrae:'米尔布雷',
  'tamil nadu':'泰米尔纳德邦',courbevoie:'库尔布瓦',hounslow:'豪恩斯洛',burnaby:'本拿比',pangbourne:'潘伯恩',
  cmx:'墨西哥城',cun:'昆迪纳马卡省',sweetwater:'斯威特沃特',uxbridge:'阿克斯布里奇','king of prussia':'普鲁士王市',
  tysons:'泰森斯','ca usa':'美国加州','offenbach am main':'美因河畔奥芬巴赫',lund:'隆德',lancaster:'兰开斯特',
  taguig:'塔吉格',reykjavík:'雷克雅未克','st. louis':'圣路易斯',delhi:'德里','rio grande do sul':'南里奥格兰德州',
  'phillipsburg warehouse':'菲利普斯堡仓库',københavn:'哥本哈根','anywhere in the united states':'美国境内任意地点',
  bleiswijk:'布莱斯韦克','south holland':'南荷兰省',plainview:'普莱恩维尤','mission viejo':'米申维耶霍',
  longueuil:'隆格伊',woodinville:'伍丁维尔','south san francisco':'南旧金山','remote locations':'远程地点',
  kraków:'克拉科夫',alpharetta:'阿尔法利塔','north sydney':'北悉尼',kirkland:'柯克兰','guildford onsite':'吉尔福德现场办公',
  'republic of korea':'韩国','nova scotia':'新斯科舍省','ho chi minh':'胡志明市',columbus:'哥伦布',
  birmingham:'伯明翰',antwerpen:'安特卫普','dallas warehouse':'达拉斯仓库','city of london':'伦敦金融城',barleben:'巴尔莱本',
  witten:'维滕','lake mary':'玛丽湖',scotland:'苏格兰','singapore-guoco midtown':'新加坡国浩时代城',
  'tokyo prefecture':'东京都',aichi:'爱知县',hokkaido:'北海道',fukuoka:'福冈',hiroshima:'广岛',
};
for(const [en,zh] of Object.entries(aliases))toZh.set(en,zh);

// Syllables for counties and districts appearing in the public hiring tables.
// Common exceptions use the full place name above, ahead of transliteration.
const reading=new Map();
for(const group of 'a=阿|ai=埃爱|an=安岸庵鞍|ao=敖|ba=八坝巴霸鲅|bai=拜柏白百|ban=版|bang=蚌|bao=保包堡宝|bei=北碑贝|ben=本|bi=壁毕濞璧碧|bian=边|bie=别|bin=宾彬滨|bing=兵|bo=亳伯勃博播波|bu=埔埠布步部|cai=彩蔡|cang=仓沧苍藏|cao=曹草|ce=册策|cen=岑|ceng=曾|cha=察查茶|chai=柴|chan=瀍禅|chang=场常昌|chao=巢朝潮|che=车|chen=辰郴陈|cheng=呈城成承澄称|chi=池茌赤|chong=充冲崇|chou=畴|chu=楚滁|chuan=川船|chun=春淳|ci=慈次磁|cong=丛从枞|cui=翠|cun=村|cuo=措错|da=大达|dai=代傣岱戴|dan=丹儋单郸|dang=党宕当砀|dao=刀岛稻道|de=地得德|deng=灯登磴等邓|di=坻底棣蒂迪|dian=垫店淀甸|diao=调|die=叠迭|ding=丁定顶鼎|dong=东侗峒洞|dou=都|du=度杜渡独|duan=端|dun=敦顿|duo=多掇|e=峨鄂额|en=恩|er=二儿尔洱|fa=发法|fan=樊烦番繁范|fang=坊房放方防|fei=妃肥费|fen=分汾芬|feng=丰凤奉封峰锋风|fu=佛复夫富府弗扶抚浮涪福符罘芙阜附|ga=嘎噶|gai=改盖|gan=干感甘赣|gang=冈岗港钢|gao=皋藁高|ge=个仡各哥戈格葛阁革|gen=根|geng=耿|gong=公共宫工巩弓恭拱珙贡|gou=沟|gu=古固姑故沽谷鼓|guan=关冠官灌管莞观馆|guang=光广|gui=归桂贵|guo=国果郭|ha=哈|hai=海|han=含寒汉涵罕邗邯韩|hang=杭|hao=浩|he=何合和河禾荷菏贺赫鹤|hei=黑|heng=亨恒横衡|hong=宏洪红虹|hou=侯后|hu=互呼壶湖祜胡葫虎鄠|hua=化华桦滑花骅|huai=怀槐淮|huan=桓环|huang=凰晃湟潢煌皇黄|hui=会回徽惠汇辉|hun=浑珲|huo=获霍|ji=冀即吉基技暨极济矶积稷绩蓟集鸡|jia=伽佳加嘉夹家架贾郏|jian=剑尖建涧犍监碱简箭间|jiang=姜将江疆绛|jiao=交椒焦胶蕉蛟角郊|jie=介揭界节街解|jin=晋津缙进金锦|jing=井京旌景泾竞精经荆镜靖静|jiu=九旧酒鸠|ju=句居巨莒|juan=鄄|jue=觉|jun=峻浚|ka=卡喀|kai=凯开|kang=康|kao=考|ke=克岢柯科|ken=垦|kong=崆|kou=口|ku=库|kuan=宽|kuang=矿|kui=奎|kun=坤昆|la=喇拉腊|lai=来涞莱赉|lan=兰岚栏澜蓝|lang=廊朗浪蒗郎阆|lao=佬劳崂老|le=乐|lei=勒耒雷|leng=冷棱楞|li=丽傈利力历李栗梨溧澧犁理礼离立荔蠡醴里鲤黎|lian=廉涟濂联莲连|liang=两凉梁良|liao=聊辽|lie=烈|lin=临林蔺邻麟|ling=令凌岭灵陵零|liu=六柳流浏留|long=陇隆龙|lou=娄楼|lu=卢吕庐旅泸渌潞炉禄绿芦路陆鲁鹿|luan=栾滦|lun=仑伦轮|luo=洛漯罗萝|ma=玛马麻|mai=迈麦|man=曼满|mang=芒茫|mao=毛茂茅|mei=梅湄眉美|men=们门|meng=勐孟梦盟蒙|mi=密弥汨泌米|mian=冕勉棉渑绵|miao=苗|min=岷敏民闵闽|ming=名明鸣|mo=墨磨莫谟默|mou=牟谋|mu=仫木牡牧穆|na=纳那|nai=乃奈|nan=南|nang=囊|nao=淖|ne=讷|nei=内|nen=嫩|ni=尼|nian=年碾|ning=宁|niu=牛纽|nong=农|nu=怒|ou=瓯|pa=帕|pai=牌|pan=攀潘盘磐|pei=沛|peng=彭蓬|pi=皮邳郫陂|pian=偏|piao=票|ping=凭坪屏平萍|po=坡泊鄱颇|pu=仆普浦濮莆蒲谱|qi=七启奇岐旗杞栖淇祁綦耆蕲麒齐|qia=恰|qian=乾前千潜迁铅阡黔|qiang=强羌|qiao=巧桥谯|qin=勤沁秦钦|qing=庆晴清箐青|qiong=琼|qiu=丘邱酋|qu=区曲朐渠衢|quan=全劝圈权泉|que=确|rang=让|rao=饶|ren=仁任|ri=日|rong=容榕荣蓉融|rou=柔|ru=乳如汝|rui=瑞芮|run=润|ruo=若|sa=撒萨|sai=塞赛|san=三|sang=桑|se=色|sen=森|sha=厦沙莎|shan=善山杉汕鄯陕|shang=上商尚|shao=绍邵韶|she=射歙涉畲社|shen=什审沈深神莘|sheng=圣嵊盛省胜|shi=十始市师施氏浉狮石|shou=寿手首|shu=墅曙术树沭熟疏舒蜀|shuang=双|shui=水|shun=顺|shuo=朔硕|si=司四寺思斯泗|song=嵩松淞|su=僳宿肃苏|sui=濉睢穗绥遂随|sun=孙|ta=塔|tai=台太泰|tan=坛坦滩潭覃郯|tang=唐堂塘汤|tao=桃洮陶|te=特|teng=滕腾藤|ti=提|tian=天田|tie=铁|ting=亭汀|tong=同桐潼通铜|tou=头|tu=吐图土徒涂突|tuan=团|tun=屯|tuo=托拖脱陀|wa=佤洼瓦|wai=外|wan=万宛湾|wang=旺望汪王|wei=为伟卫围圩威尉尾巍微未渭潍维蔚魏|wen=文汶温闻|weng=翁|wo=卧斡沃涡|wu=乌五伍务吴吾婺巫悟无梧武舞芜|xi=习喜息昔浠淅溪细西锡隰|xia=下夏峡霞|xian=仙县咸献贤鲜|xiang=乡厢向响湘相祥翔芗襄象镶项香|xiao=孝小猇肖萧霄|xie=谢|xin=信心忻新辛|xing=兴星杏荥行邢陉|xiong=雄|xiu=休修岫秀|xu=叙徐溆盱许|xuan=宣玄|xue=穴薛|xun=寻循旬浔逊|ya=亚崖牙雅鸭|yan=偃兖堰岩延彦晏沿炎烟焉盐研砚鄢雁|yang=央扬杨洋漾羊阳|yao=姚尧瑶耀要遥|ye=业冶叶掖邺野|yi=义仪伊依夷宜峄弋彝易沂猗益眙翼谊邑驿黟|yin=殷荫鄞银阴音|ying=应盈英营蓥迎颍鹰|yong=埇永邕雍|you=友右尤攸油游犹邮酉|yu=于余宇屿峪榆渝玉盂禹禺舆虞裕隅雨鱼|yuan=元原园垣沅源苑袁远|yue=岳月约越|yun=云匀筠运郓郧|zai=载|zan=赞|zao=枣|ze=则泽|zeng=增|zha=扎|zhai=寨|zhan=沾湛站|zhang=张彰樟漳章长|zhao=召招昭照肇诏赵|zhe=柘浙|zhen=圳振浈真贞镇|zheng=征政正蒸郑|zhi=峙志指枝植沚治织脂至芝芷陟|zhong=中仲忠重钟|zhou=周州洲舟|zhu=主助柱株珠祝竹诸驻|zhuang=壮庄|zhun=准|zhuo=卓涿|zi=子孜梓淄滋秭紫自资|zong=宗|zou=邹|zu=族祖足|zui=嘴|zun=遵|zuo=作左'.split('|')){
  const [pinyin,chars]=group.split('=');
  for(const c of chars)reading.set(c,pinyin);
}
const suffixes={
  自治县:'Autonomous County',自治旗:'Autonomous Banner',自治州:'Autonomous Prefecture',新区:'New Area',地区:'Prefecture',
  特别行政区:'SAR',街道:'Subdistrict',开发区:'Development Zone',工业园区:'Industrial Park',
  省:'Province',市:'City',区:'District',县:'County',旗:'Banner',盟:'League',镇:'Town',乡:'Township',村:'Village'
};
const ethnic=/(?:哈尼族|白族|彝族|藏族|苗族|土家族|壮族|傣族|朝鲜族|回族|布依族|哈萨克|蒙古族?|侗族|羌族|瑶族|傈僳族|维吾尔|拉祜族|纳西族|黎族|仡佬族|水族|景颇族|锡伯|满族|佤族|布朗族|鄂温克族|达斡尔族|普米族|独龙族|怒族|土族|东乡族|撒拉族|保安族|裕固族|柯尔克孜|塔吉克)+(?=自治[州县旗]$)/;
function locality(name){
  if(Object.hasOwn(jobPlaces,name))return jobPlaces[name];
  const clean=name.replace(ethnic,'');
  const suffix=Object.keys(suffixes).find(k=>clean.endsWith(k));
  if(!suffix)return '';
  const stem=clean.slice(0,-suffix.length);
  if(Object.hasOwn(jobPlaces,stem)&&/^(?:市|省|自治州|地区|盟)$/.test(suffix))return jobPlaces[stem];
  const parts=Array.from(stem,c=>reading.get(c));
  if(!parts.length||parts.some(x=>!x))return '';
  const roman=parts.map((x,i)=>i&&/^[aeo]/.test(x)?'’'+x:x).join('');
  return roman[0].toUpperCase()+roman.slice(1)+' '+suffixes[suffix];
}
function englishPlace(name){
  const value=name.trim();
  if(!/[\u3400-\u9fff]/.test(value))return value;
  if(Object.hasOwn(jobPlaces,value))return jobPlaces[value];
  const pair=/^[\u3400-\u9fff]+ ([A-Z].*)$/.exec(value);
  if(pair)return pair[1];
  const regions=[];
  for(let block of value.split(/[-－]/)){
    const match=block.match(/^(.{2,3}省|.{2,7}自治区|广西|宁夏|新疆|内蒙古|西藏)(?=.{2,})/);
    if(match){
      regions.push(match[0]);
      block=block.slice(match[0].length);
    }
    const subdivision=block.match(/^(.{2,}?(?:自治州|地区|盟|市))(?=.{2,})/);
    if(subdivision){
      regions.push(subdivision[0]);
      block=block.slice(subdivision[0].length);
    }
    regions.push(block);
  }
  const converted=regions.map(locality);
  return converted.some(x=>!x)?'':converted.reverse().join(', ');
}
function chinesePlace(value){
  const name=value.trim();
  if(!/[A-Za-z]/.test(name))return name;
  // Street addresses are intentionally kept as supplied for map and postal use.
  if(/^\d+[\d-]* [A-Za-z0-9]/.test(name))return name;
  const postal=/^([A-Z]{2}) (\d{5})$/.exec(name);
  if(postal&&Object.hasOwn(stateCodes,postal[1]))return stateCodes[postal[1]]+' '+postal[2];
  if(Object.hasOwn(stateCodes,name))return stateCodes[name];
  const found=toZh.get(name.toLowerCase());
  if(found)return found;
  const pair=/^([\u3400-\u9fff]+) [A-Z].*$/.exec(name);
  if(pair)return pair[1];
  const segments=name.includes(': ')?name.split(': '):name.split(/\s+[-–]\s+|(?<=^US)-|\s+or\s+|(?<=^Remote)[ -]|[ -](?=Remote$)/i);
  if(segments.length>1){
    const translated=segments.map(chinesePlace);
    if(translated.every(Boolean))return translated.join(/ or /i.test(name)?' 或 ':' · ');
  }
  return /^\d+$/.test(name)?name:'';
}
export function postingLabel(value,kind,en){
  if(!value||kind!=='location')return '';
  const normalized=en?value:value
    .replace(/Washington, D\.C\./gi,'Washington DC').replace(/\bN\/A\b/gi,'未注明')
    .replace(/Bogota D\.C\. \/ DC/gi,'Bogotá D.C.').replace(/Buenos Aires \/ C /g,'Buenos Aires ')
    .replace(/Munich, BY/g,'慕尼黑，巴伐利亚州').replace(/\bCA, Canada/g,'加拿大');
  const groups=normalized.split(/[;；•|]+/).map(group=>{
    const parts=group.trim().split(/[,，、/()]+/).map(x=>x.trim()).filter(Boolean).map(en?englishPlace:chinesePlace);
    if(parts.some(x=>!x))return '';
    return [...new Set(parts)].join(en?', ':'，');
  });
  if(groups.some(x=>!x))return '';
  const label=[...new Set(groups)].join(en?' • ':' · ');
  return label!==value?label:'';
}

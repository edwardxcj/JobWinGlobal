import { createCivilPanel } from './civil.js';
import { titleZh } from './titles.js';
import { createJobAtlas } from "./atlas.js";
import { createApplications } from "./applications.js";
import { parseDocx, parseReceipts } from "./docx.js";
import { parsePdf } from "./pdf.js";
import { jobBoards, fetchBoard, matchesJob } from "./live.js";
import { mainlandCities } from './mainland.js';
import { intlCities } from './intlCities.js';
import { placeArea } from './cityNames.js';

const MARKET_LABELS = {
  chinese: '中国企业',
  foreign: '外企与国际',
};

const MAINLAND_CITIES = mainlandCities.map(([name])=>name);

const PLACE_OPTIONS = {
  chinese: {
    '中国大陆': MAINLAND_CITIES,
    '港澳台': ['香港','澳门','台北'],
    '海外': ['新加坡', '东京', '吉隆坡', '悉尼', '墨尔本', '伦敦', '迪拜', '纽约', '旧金山', '西雅图', '洛杉矶', '圣克拉拉', '帕萨迪纳'],
  },
  foreign: {
    '中国大陆': MAINLAND_CITIES,
    '港澳台': ['Hong Kong','Macau','Taipei'],
    '澳大利亚': ['Sydney', 'Melbourne', 'Brisbane', 'Perth', 'Adelaide', 'Canberra', 'Hobart'],
    '新加坡': ['Singapore'],
    '美国': ['New York', 'San Francisco', 'Seattle', 'Austin', 'Boston', 'Los Angeles'],
    '英国': ['London', 'Manchester', 'Edinburgh', 'Cardiff'],
    '加拿大': ['Vancouver', 'Toronto', 'Montréal'],
    '日本': ['Tokyo', 'Osaka'],
    '欧洲经济区': ['Amsterdam', 'Berlin', 'Paris', 'Stockholm', 'Dublin', 'Munich', 'Madrid'],
    '瑞士': ['Zurich', 'Geneva'],
    '海外': [],
  },
};

// 全部企业共用地理筛选，保留两个方向各自的选项。
PLACE_OPTIONS.all = {
  ...PLACE_OPTIONS.foreign,
  美国: [...PLACE_OPTIONS.foreign.美国, 'Santa Clara', 'Pasadena'],
  海外: ['Kuala Lumpur', 'Dubai'],
};

const PLACE_EN = {
  中国大陆: 'Mainland China',
  港澳台: '',
  澳大利亚: 'Australia',
  新加坡: 'Singapore',
  美国: 'United States',
  英国: 'United Kingdom',
  加拿大: 'Canada',
  日本: 'Japan',
  欧洲经济区: 'European Economic Area',
  瑞士: 'Switzerland',
  海外: 'Overseas',
};

const ROLE_OPTIONS = [
  '行政人事', '招聘', '运营', '综合管理', '财务会计', '审计', '合规风控', '文控', '客服',
  '销售', '市场', '产品', '项目管理', '技术', '数据', '供应链', '采购', '设计', '公共服务', '其他',
];

const ROLE_EN = {
  行政人事: 'Administration and HR', 招聘: 'Recruiting', 运营: 'Operations',
  财务会计: 'Accounting', 审计: 'Audit', 合规风控: 'Compliance and risk',
  文控: 'Document control', 客服: 'Customer service', 销售: 'Sales', 市场: 'Marketing',
  产品: 'Product', 项目管理: 'Project management', 技术: 'Software engineering',
  数据: 'Data analytics', 供应链: 'Supply chain', 采购: 'Procurement',
  综合管理: 'Business administration', 公共服务: 'Public services', 设计: 'Design',
};

const WORK_MODES = {
  onsite: ['现场办公', 'On-site'],
  hybrid: ['混合办公', 'Hybrid'],
  remote: ['远程', 'Remote'],
};

const FACT_FIELDS = {
  education: '教育经历',
  experience: '工作经历',
  projects: '项目经历',
  skills: '技能',
  achievements: '成果',
  target: '目标岗位',
};

const FACT_ALIASES = {
  education: ['教育经历', '教育背景', '教育', '学历', 'education'],
  experience: ['工作经历', '工作经验', '实习经历', '职业经历', '实习经验', '工作', 'experience', 'professional experience', 'work experience', 'employment', 'employment history'],
  projects: ['项目经历', '项目经验', '项目', 'project', 'projects', 'project experience', 'selected projects'],
  skills: ['专业技能', '核心技能', '技能', 'skills', 'technical skills'],
  achievements: ['主要成果', '个人成果', '成果', '工作成果', '项目成果', '业绩', '成就', '荣誉奖项', 'achievements', 'key achievements', 'awards'],
  target: ['目标岗位', '求职意向', '目标职位', '应聘岗位', '意向岗位', '目标', 'target role', 'target position', 'job title', 'objective'],
};

const FACT_INPUT_HINTS = {
  education: '学校、专业或相关课程',
  experience: '职责、本人参与的工作和实际产出',
  projects: '项目背景、你完成的步骤及结果',
  skills: '能解释实际使用场景的工具和能力',
  achievements: '可核实的成果、交付物或反馈',
  target: '例如 业务数据分析师',
};

const GUIDE_DETAILS = {
  运营: {
    zh: '选择一次流程改进或业务支持经历，写出你跟踪的指标和调整依据。',
    en: 'Describe a process you improved, the indicator you watched, and what guided your decision.',
  },
  招聘: {
    zh: '写明岗位范围、你负责的招聘环节，以及你如何改进反馈或排期。',
    en: 'Name the roles you supported, the recruiting stages you owned, and how you improved feedback or scheduling.',
  },
  财务会计: {
    zh: '明确覆盖的业务或账期，描述对账、差异核实、复核和留痕。',
    en: 'State the reporting scope and show how you reconciled records, checked exceptions, and documented the review.',
  },
  技术: {
    zh: '交代系统或功能范围，说明你的实现、验证方式和上线结果。',
    en: 'Describe the system or feature, your implementation, how you tested it, and what shipped.',
  },
  数据: {
    zh: '说明业务问题、指标口径、分析方法，以及分析支持了哪项决定。',
    en: 'State the business question, define the metric, and explain which decision your analysis informed.',
  },
  产品: {
    zh: '选一个明确的用户问题，说明你如何验证优先级并判断改动是否有效。',
    en: 'Name a specific user problem, show how you prioritized it, and explain how you evaluated the change.',
  },
  采购: {
    zh: '写清采购品类、交付约束、供应商评估依据和你的跟进动作。',
    en: 'Describe the category, delivery constraints, supplier selection criteria, and your contribution.',
  },
  销售: {
    zh: '说明客户类型、你负责的销售阶段，以及可核实的业务进展。',
    en: 'Name the customer group and your part of the sales cycle, then give a result you can substantiate.',
  },
};

const EMPTY_FACTS = Object.fromEntries(Object.keys(FACT_FIELDS).map(key => [key, '']));
const MAX_RESUME_CHARS = 30_000;
const MAX_FILE_BYTES = 120_000;
const MAX_FACT_CHARS = 4000;

function el(tag, options = {}, ...children) {
  const element = document.createElement(tag);
  if (options.className) element.className = options.className;
  if (options.text !== undefined) element.textContent = options.text;
  for (const [name, value] of Object.entries(options.attrs ?? {})) {
    element.setAttribute(name, value);
  }
  element.append(...children.filter(child => child !== undefined));
  return element;
}

function action(text, style = 'secondary', attrs = {}) {
  return el('button', {className: 'jw-tool-button jw-tool-button--' + style, text, attrs: {type: 'button', ...attrs}});
}

function selectControl(options, id, value) {
  const select = el('select', {attrs: {id}});
  for (const item of options) {
    const [optionValue, label] = typeof item === 'string' ? [item, item] : item;
    select.append(el('option', {text: label, attrs: {value: optionValue}}));
  }
  if (value !== undefined) select.value = value;
  return select;
}

function field(label, control, hint) {
  const description = hint && el('small', {text: hint, attrs: {id: control.id + '-tip'}});
  if (description) control.setAttribute('aria-describedby', description.id);
  return el('div', {className: 'jw-tool-field'},
    el('label', {text: label, attrs: {for: control.id}}),
    control,
    description || undefined,
  );
}

function statusLine(className = '') {
  return el('div', {className: 'jw-tool-status ' + className, attrs: {role: 'status', 'aria-live': 'polite'}});
}

function viewHeading(title, description) {
  return el('header', {className: 'jw-tool-heading'},
    el('h1', {text: title}),
    el('p', {text: description}),
  );
}

function cardHeading(title, description) {
  return el('header', {className: 'jw-tool-card-heading'},
    el('h2', {text: title}),
    description && el('p', {text: description}),
  );
}

function nonBlank(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalized(text) {
  return nonBlank(text).normalize('NFKC').toLowerCase();
}

function validChannel(channel) {
  try {
    return Boolean(MARKET_LABELS[channel.market]) && new URL(channel.url).protocol === 'https:';
  } catch {
    return false;
  }
}

function makeChannelCard(channel, saved, toggle, vacancies) {
  const bookmark = action(saved ? '已收藏' : '收藏', 'secondary', {
    'aria-pressed': String(saved),
    'aria-label': '收藏 ' + channel.name,
  });
  bookmark.addEventListener('click', () => toggle(channel.id, bookmark));
  const tags = el('ul', {className: 'jw-tool-tags', attrs: {'aria-label': '招聘类型'}},
    ...(channel.tagsZh ?? []).map(tag => el('li', {text: tag})),
  );
  const link = el('a', {
    className: 'jw-tool-button jw-tool-button--'+(vacancies?'secondary':'primary'),
    text: vacancies?'招聘官网 ↗':'打开招聘平台',
    attrs: {
      href: channel.url,
      target: '_blank',
      rel: 'noopener noreferrer',
      'aria-label': '打开 ' + channel.name + '（新标签页）',
    },
  });

  return el('article', {className: 'jw-tool-channel'},
    el('div', {className: 'jw-tool-channel-header'},
      el('h3', {text: channel.name}),
      el('span', {className: 'jw-tool-channel-region', text: (channel.cities ?? channel.regionsZh ?? []).join('、')}),
    ),
    el('p', {className: 'jw-tool-description', text: channel.descriptionZh}),
    tags,
    el('div', {className: 'jw-tool-actions'}, vacancies, link, bookmark),
  );
}

// 只有用户主动查询时才联网。只请求公开列表，岗位、城市和关键词在内存中匹配。
function createLiveResults(getFilters, state, routeSignal, applications, world, snapshot, clearPlaceFilters) {
  const boards=[...jobBoards,...(snapshot.companies||[]).map(({token,name,url,template,company,asOf,snapshotOnly,sector,regional})=>({
    token, name, url, postingTemplate:template, company, asOf, snapshotOnly, sector, regional, provider:'company', market:'chinese'
  }))];
  const byToken=new Map(boards.map(b=>[b.token,b]));
  const capturedAt=b=>b.asOf||(b.token==='tencent'?'2026-12-14T11:59:39Z':snapshot.asOf);
  const board = selectControl([], 'jw-jobs-board');
  const employers=new Map();
  const alias={tencent:'腾讯',neteasegames:'网易',byd:'比亚迪',xpengmotors:'小鹏汽车',baidu:'百度',casetify:'CASETiFY'};
  const scope={携程:'海外',比亚迪:'北美和欧洲',百度:'美国',快手:'校招'};
  for(const b of boards.filter(b=>b.market==='chinese')){
    const name=b.company||alias[b.token]||b.name;
    if(!employers.has(name))employers.set(name,[]);
    employers.get(name).push(b);
  }
  const domesticHuawei=(employers.get('华为')||[]).filter(b=>['hwcampus','hwsocial'].includes(b.token));
  if(domesticHuawei.length)employers.set('华为国内',domesticHuawei);
  const employerLabel=name=>scope[name]?name+' · '+scope[name]:name;
  const employerValue=name=>employers.get(name).length===1?employers.get(name)[0].token:'company:'+name;
  const sectors=new Map([['sector:regional','各地招聘'],['sector:state','全部国企'],['sector:central','央企'],['sector:local','地方国企']]);
  const sectorStrip=el('div',{className:'atlas-sectors',attrs:{role:'group','aria-label':'按招聘来源筛选，数字为该类岗位总数'}});
  const companyStrip=el('div',{className:'atlas-employers',attrs:{role:'group','aria-label':'按企业或平台筛选，数字为来源岗位总数'}});
  const submit = action('查询实时职位', 'primary', {type:'submit'});
  const cancel = action('取消查询');
  const help = el('p',{className:'live-caption'});
  const heading = el('h2',{text:'职位结果'});
  const summary = statusLine('live-summary');
  const feedback = statusLine('live-feedback');
  const errors = el('div',{className:'live-errors'});
  const list = el('div',{className:'live-list'});
  const controls = el('div',{className:'live-pagination'});
  const emptySaved=action('清空职位收藏');
  emptySaved.classList.add('live-clear');
  const savedOnly = el('input',{attrs:{type:'checkbox',id:'jw-jobs-saved-only'}});
  const savedLabel = el('label',{className:'jw-tool-check',attrs:{for:savedOnly.id}},savedOnly,'只看已收藏职位');
  const limit = selectControl([['20','每页 20 条'],['50','每页 50 条'],['100','每页 100 条'],['all','连续浏览']], 'jw-jobs-limit', '50');
  limit.setAttribute('aria-label', '每页职位数量');
  const top = action('回到筛选 ↑');
  top.addEventListener('click', () => {
    const search = submit.closest('.jw-tool').querySelector('h1');
    search.tabIndex = -1;
    search.focus({preventScroll: true});
    search.scrollIntoView({block:'start'});
  });
  const tools = el('div', {className:'live-options'}, savedLabel,
    el('div', {className:'jw-tool-field'}, limit), top);
  const head = el('div',{className:'live-head'}, heading, tools);
  const download=action('导出筛选结果 CSV');
  download.classList.add('atlas-export');
  const note=el('div',{className:'atlas-notes'},summary,download);
  const panel = el('section',{className:'live-panel',attrs:{'aria-label':'实时职位结果',tabindex:'-1'}},
    head,note,feedback,errors,list,controls);
  const storageKey='savedJobs';
  const previous = state.get(storageKey,[]);
  const saved = new Set(Array.isArray(previous)?previous.filter(k=>typeof k==='string'):[]);
  const cache=new Map();
  const restore=action('查看失败站点的快照');
  const progress=statusLine('atlas-progress');progress.hidden=true;
  let controller,sources=[],sorted=[],matching=[],previousIndex=null,currentPage=0;
  const browse=()=>{panel.focus({preventScroll:true});panel.scrollIntoView({block:'start'});};
  const atlas=createJobAtlas(world,refresh,browse,routeSignal,clearPlaceFilters);
  download.addEventListener('click',()=>{
    if(!matching.length || controller)return;
    const csv=[[ '国家或地区','职位','中文译名','公司','工作地点','工作方式','职位更新时间','职位详情链接','数据来源','采集时间' ]];
    for(const job of matching){
      const source=cache.get(job.token);
      csv.push([atlas.countries(job),job.title,titleZh(job.title),job.company,job.location,WORK_MODES[job.mode]?.[0],
        job.updatedAt,job.url,source.snapshot?(byToken.get(job.token).regional?job.channel+' · 快照':'内置快照'):'联网查询',
        source.snapshot?capturedAt(byToken.get(job.token)):new Date(source.checked).toISOString()]);
    }
    function quote(value){
      const s=String(value??'');
      const unsafe=/^[\s\u0000-\u001f\u200b-\u200f]*[=+@-]/.test(s.normalize('NFKC'));
      return '"'+(unsafe?"'":'')+s.replaceAll('"','""')+'"';
    }
    const blob=new Blob(['\ufeff',csv.map(row=>row.map(quote).join(',')).join('\r\n'),'\r\n'],{type:'text/csv;charset=utf-8'});
    const href=URL.createObjectURL(blob);
    const place=atlas.name()||'全部地点';
    const link=el('a',{attrs:{href,download:'JobWin-'+place+'-职位清单.csv'}});
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(href),30000);
    feedback.textContent='已请求下载 '+matching.length.toLocaleString('zh-CN')+' 条职位，包含所有符合条件的页面。';
  });
  function toJobs(b,values){
    const current=(b.sector||b.regional)?values.filter(r=>!r[6]||Date.parse(r[6])>Date.now()):values;
    return current.map(([id,title,location,updatedAt,mode,company,deadline])=>({
      sector:b.sector, channel:b.name, deadline,
      id:b.token+'-'+id, token:b.token, company:company||b.name, title, location, mode, updatedAt,
      stamp:Date.parse(updatedAt)||0, url:b.postingTemplate.replaceAll('{id}',String(id))
    }));
  }
  function loadSnapshot(b){
    const values=snapshot.groups?.[b.token];
    if(Array.isArray(values))cache.set(b.token,{jobs:toJobs(b,values),snapshot:true});
  }
  boards.forEach(loadSnapshot);
  async function fetchCompany(b,signal){
    const abort=new AbortController();
    const cancel=()=>abort.abort();
    signal.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(cancel,26000);
    try{
      const response=await fetch('/jobs/china/'+b.token,{signal:abort.signal,credentials:'omit',referrerPolicy:'no-referrer'});
      if(!response.ok)throw Error('官网暂时无法访问');
      const data=await response.json();
      if(data.token!==b.token||!Array.isArray(data.rows)||!data.rows.length||
         !data.rows.every(r=>Array.isArray(r)&&(r.length===6||(b.sector&&r.length===7&&Number.isFinite(Date.parse(r[6]))))
          &&typeof r[0]==='string'&&/^[-\w]{1,180}$/.test(r[0])
          &&nonBlank(r[1])&&nonBlank(r[2])&&(!r[3]||Number.isFinite(Date.parse(r[3])))&&(b.sector?typeof r[5]==='string':!r[5])))throw Error('职位数据不完整');
      return {jobs:toJobs(b,data.rows),checked:Date.parse(data.asOf)||Date.now()};
    }finally{
      clearTimeout(timer);
      signal.removeEventListener('abort',cancel);
    }
  }
  // 每次查询只建立一份职位节点，切换筛选、分页或申请页签时复用。
  const rows = new Map();
  let inputTimer;
  panel.hidden = cancel.hidden = true;
  const dateFormat = new Intl.DateTimeFormat('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
  const external = (url,label,style='live-link') => el('a',{className:style,text:label,
    attrs:{href:url,target:'_blank',rel:'noopener noreferrer',referrerpolicy:'no-referrer'}});
  const hasCompanySaved=()=>[...saved].some(id=>!id.startsWith('civil:'));
  emptySaved.hidden=!hasCompanySaved();
  emptySaved.addEventListener('click',()=>{
    if(!window.confirm('确定清空企业职位收藏？公务员职位和招聘平台收藏将保留。')) return;
    for(const id of saved)if(!id.startsWith('civil:'))saved.delete(id);
    for (const row of rows.values()) row.style();
    const ok=saved.size?state.set(storageKey,[...saved]):state.remove(storageKey);
    savedOnly.checked=false;
    emptySaved.hidden=true;
    savedFeedback.textContent=ok===false?'浏览器限制了存储，请检查本机记录。':'已清空企业职位收藏。';
    refresh();
  });
  const savedFeedback=statusLine();
  const sourceLinks = el('div',{className:'live-links'});
  const about = el('details',{className:'jw-tool-details live-about'},
    el('summary',{text:'查看招聘来源与查询说明'}),
    sourceLinks,
    el('p',{},'通过 ',external('https://docs.greenhouse.io/job-board','Greenhouse 公开招聘接口'),
      '、企业官网和公开招聘平台查询。部分来源有缓存或仅覆盖部分地区与招聘类型。英文职位附中文参考译名，具体职责与职级以招聘原文为准。搜索条件和简历内容留在设备上。'),
    el('p',{text:'岗位方向根据职位名称匹配。仅在原文能明确判断时标注工作方式，地区与远程资格请以原职位要求为准。更新时间和查询时间均按本机时区显示。收藏仅保存职位编号，重新查询时只显示仍在结果中的收藏。'}),emptySaved,savedFeedback);
  function stop() {
    clearTimeout(inputTimer);
    controller?.abort();
    controller=null;
    cancel.hidden=true;
    board.disabled=submit.disabled=false;progress.hidden=true;
    list.removeAttribute('aria-busy');
  }
  const sectorButtons=new Map();
  function inSector(key){
    if(key==='sector:regional')return sources.filter(b=>b.regional);
    return sources.filter(b=>b.sector&&(key==='sector:state'||key==='sector:'+b.sector));
  }
  function selectSector(key,focus=false){
    board.value=key;
    changeSource();
    if(focus)browse();
  }
  for(const [key,name] of sectors){
    const button=action(name,'secondary',{'data-sector':key.slice(7)});
    const number=el('span');
    button.append(number);
    button.addEventListener('click',()=>selectSector(board.value===key?'':key,board.value!==key));
    sectorButtons.set(key,{button,number});
    sectorStrip.append(button);
  }
  function selectedSources() {
    if(sectors.has(board.value))return inSector(board.value);
    if(board.value.startsWith('company:'))return employers.get(board.value.slice(8))||[];
    return sources.filter(item=>!board.value||item.token===board.value);
  }
  function selectCompany(name,focus=false){
    board.value=name?employerValue(name):'';
    changeSource();
    if(focus)browse();
  }
  const employerButtons=new Map();
  for(const name of [...employers.keys()].filter(n=>n!=='华为'||!domesticHuawei.length).sort((a,b)=>total(b)-total(a))){
    const button=action(employerLabel(name));
    const number=el('span');
    button.append(number);
    button.addEventListener('click',()=>{
      const active=board.value===employerValue(name);
      selectCompany(active?'':name,!active);
    });
    companyStrip.append(button);
    employerButtons.set(name,{button,number});
  }
  function total(name){
    return employers.get(name).reduce((n,b)=>n+(cache.get(b.token)?.jobs?.length||0),0);
  }
  function setSources(market) {
    sources=boards.filter(item=>market==='all' || item.market===market);
    const categories=[...sectors].filter(([key])=>inSector(key).length);
    sectorStrip.hidden=!categories.length;
    companyStrip.hidden=market!=='chinese';
    const groups=market==='foreign'?[]:[...employers.keys()].filter(name=>employers.get(name).length>1)
      .map(name=>[employerValue(name),employerLabel(name)+' · 全部岗位']);
    savedOnly.checked=false;
    board.replaceChildren(...selectControl([['','全部 '+sources.length+' 个招聘站点'],...categories,...groups,...sources.map(b=>[b.token,b.name+(b.snapshotOnly?' · 快照':'')])],'').children);
    board.value='';
    sourceLinks.replaceChildren(...sources.map(b=>external(b.url,b.name+' ↗')));
    help.textContent='可刷新 '+sources.filter(b=>!b.snapshotOnly).length+' 个招聘站点。快照来自企业官网和公开招聘平台，投递前请确认仍在招聘。多国岗位归入所有明确列出的国家，全球总数只计一次。无法确认国家的岗位可在「未明确国家」中查看。';
    changeSource();
  }
  function changeSource() {
    if(controller)stop();
    refresh();
  }
  routeSignal?.addEventListener('abort',stop,{once:true});
  function row(job) {
    if (rows.has(job.id)) return rows.get(job.id).item;
    const source=byToken.get(job.token);
    const favorite=action('收藏职位','secondary',{'aria-label':'收藏职位 '+job.title});
    function style() {
      const isSaved=saved.has(job.id);
      favorite.textContent=isSaved?'已收藏':'收藏职位';
      favorite.setAttribute('aria-pressed',String(isSaved));
    }
    style();
    favorite.addEventListener('click',()=>{
      if(saved.has(job.id))saved.delete(job.id); else saved.add(job.id);
      const stored=state.set(storageKey,[...saved]);
      emptySaved.hidden=!hasCompanySaved(); savedFeedback.textContent='';
      style();
      feedback.textContent=stored===false?'浏览器限制本地存储，本次收藏可能无法保留。':
        saved.has(job.id)?'已收藏此职位编号。':'已取消收藏。';
      if(savedOnly.checked){render();savedOnly.focus();}
    });
    const record = action('记录申请', 'secondary', {'aria-haspopup':'dialog'});
    function sync() {
      const entry = applications.get(job.id);
      record.textContent = entry ? entry.status : '记录申请';
      record.classList.toggle('live-recorded', !!entry);
      record.setAttribute('aria-label', (entry ? '编辑申请，当前' + entry.status : '记录申请') + ' ' + job.title);
    }
    record.addEventListener('click', () => applications.open(job));
    sync();
    const updated=job.updatedAt?el('time',{attrs:{datetime:job.updatedAt},text:'更新于 '+(job.updatedAt.length===10?job.updatedAt:dateFormat.format(new Date(job.updatedAt)))}):
      el('span',{text:'来源未提供更新时间'});
    const open=external(job.url,'查看与申请 ↗','jw-tool-button jw-tool-button--primary');
    open.setAttribute('aria-label',(source.regional?'在职位详情页':'在招聘官网')+'查看与申请 '+job.title+'（新标签页）');
    const item = el('article', {className:'live-row'},
      el('div',{className:'live-copy'},
        el('h3',{text:job.title}),
        titleZh(job.title)?el('span',{className:'job-zh',text:titleZh(job.title)}):undefined,
        el('div',{className:'live-meta'}, job.sector?el('span',{className:'atlas-sector-tag',text:sectors.get('sector:'+job.sector)}):undefined,
          external(source.regional?job.url:source.url,job.company),
          (job.sector||source.regional)&&job.company!==source.name?el('span',{text:source.name}):undefined,
          job.deadline?el('time',{attrs:{datetime:job.deadline},text:'截止 '+dateFormat.format(new Date(job.deadline))}):undefined,
          el('span',{text:job.location}),
          job.mode ? el('span',{className:'live-mode', text:WORK_MODES[job.mode][0]}) : undefined,
          updated)),
      el('div',{className:'jw-tool-actions'}, favorite, record, open));
    rows.set(job.id, {item, sync, style});
    return item;
  }
  function applicationChanged({message, id, previousId}) {
    rows.get(id)?.sync();
    if (previousId) rows.get(previousId)?.sync();
    feedback.textContent = message;
  }
  function render() {
    const filters=getFilters(), selected=selectedSources();
    if(!sectorStrip.hidden)for(const [key,{button,number}] of sectorButtons){
      const group=inSector(key);
      button.hidden=!group.length;
      button.setAttribute('aria-pressed',String(board.value===key));
      number.textContent=group.reduce((n,b)=>n+(cache.get(b.token)?.jobs?.length||0),0).toLocaleString('zh-CN');
    }
    if(!companyStrip.hidden)for(const [name,{button,number}] of employerButtons){
      button.setAttribute('aria-pressed',String(board.value===employerValue(name)));
      number.textContent=total(name).toLocaleString('zh-CN');
    }
    const good=selected.filter(b=>cache.get(b.token)?.jobs);
    const bad=selected.map(b=>cache.get(b.token)).filter(v=>v?.reason);
    const stored=good.filter(b=>cache.get(b.token).snapshot).length;
    const online=good.length-stored;
    const index = selected.map(b=>b.token).join('/');
    if (index !== previousIndex) {
      previousIndex=index;
      sorted=good.flatMap(b=>cache.get(b.token).jobs)
        .sort((a,b)=>b.stamp-a.stamp||a.id.localeCompare(b.id));
    }
    const missingCity=filters.city==='other'&&!filters.otherCity.trim();
    const hasFilters=Object.values(filters).some(v=>!!v);
    const available=missingCity?[]:!hasFilters&&!savedOnly.checked ? sorted :
      sorted.filter(j=>(!savedOnly.checked||saved.has(j.id)) && (!hasFilters||matchesJob(j,filters)));
    const times=good.filter(b=>cache.get(b.token).snapshot).map(b=>Date.parse(capturedAt(b))).filter(Number.isFinite);
    const snapshotTime=times.length?[...new Set([Math.min(...times),Math.max(...times)].map(t=>dateFormat.format(t)))].join(' 至 '):'';
    const age = stored ? (online ? '混合来源 · 含快照 ' : '职位快照 · ')+snapshotTime :
      online ? '已联网 · '+dateFormat.format(new Date(Math.min(...good.map(b=>cache.get(b.token).checked)))) :
      '等待查询';
    matching=atlas.update(available,age);
    download.hidden=!matching.length;
    download.disabled=!!controller;
    panel.hidden=false;
    tools.hidden=!good.length;
    restore.hidden=!bad.length||!Object.keys(snapshot.groups||{}).length;
    errors.replaceChildren();
    if (bad.length) {
      const why=el('details',{className:'atlas-fail'},el('summary',{text:bad.length+' 个招聘站点暂时无法更新，已从本次结果排除。'}));
      why.append(...bad.map(f=>el('p',{},external(f.source.url,f.source.name+' ↗'),'　'+f.reason)));
      errors.append(why,restore);
    }
    if (!controller) {
      const fixed=selected.filter(b=>b.snapshotOnly);
      const onlySnapshot=fixed.length===selected.length&&fixed.length>0;
      submit.textContent=onlySnapshot?'查看岗位':good.length?'刷新实时职位':bad.length?'重试查询':'查询实时职位';
      summary.textContent=!good.length ? (bad.length?'没有取得职位数据。请检查网络、重试查询或查看内置快照。':'点击查询实时职位，获取所选招聘站点的岗位。') :
        stored ? (online?'联网更新 '+online+' 个站点，另有 '+stored+' 个站点使用内置快照。':'当前为内置快照，职位可能变化，请到招聘官网确认。') :
        '已更新 '+online+' / '+selected.length+' 个站点，时间为本机时区。';
      if(onlySnapshot)summary.textContent=(fixed.some(b=>b.regional)?'企业及招聘平台快照':'官网职位快照')+' · '+snapshotTime+'。请在职位详情页确认招聘状态。';
      else if(fixed.length)summary.textContent+=' 其中 '+fixed.length+' 个来源仅提供快照。';
      progress.hidden=true;
    }
    const fallback=good.filter(b=>cache.get(b.token).fallback);
    if(fallback.length)summary.textContent+=' '+fallback.map(b=>b.name).join('、')+' 更新失败，已保留上次结果。';
    const regionName=atlas.name()||(MAINLAND_CITIES.includes(filters.city)?filters.city:'');
    if(selected.length&&selected.every(b=>b.sector))summary.textContent+=' 部分岗位未注明截止日期，请以招聘详情页的投递状态为准。';
    const label=sectors.has(board.value)?sectors.get(board.value):board.value.startsWith('company:')?employerLabel(board.value.slice(8)):
      board.value&&selected[0]?.sector==='central'?selected[0].company+'校招':
      board.value&&selected[0]?.market==='chinese'?selected[0].name:'';
    heading.textContent=[label,regionName||(!label?'全部地点':''),matching.length.toLocaleString('zh-CN')+' 个职位'].filter(Boolean).join(' · ');
    showRows();
    if (!matching.length && good.length) {
      list.append(el('p',{className:'jw-tool-empty',text:missingCity?'请填写自定义城市。':savedOnly.checked
        ?'当前结果里没有收藏的职位，取消「只看已收藏职位」可查看全部。'
        :'没有符合条件的职位。可切换国家、清除筛选或刷新职位。'}));
    }
  }

  function showRows() {
    const perPage=limit.value==='all'?Math.max(1,matching.length):Number(limit.value);
    const pages=Math.max(1,Math.ceil(matching.length/perPage));
    currentPage=Math.min(currentPage,pages-1);
    let start=currentPage*perPage;
    if(rows.size>900)rows.clear();
    list.replaceChildren();controls.replaceChildren();
    function addBatch() {
      const amount=Math.min(200,perPage);
      const fragment=document.createDocumentFragment();
      for (const job of matching.slice(start,start+amount)) fragment.append(row(job));
      list.append(fragment);
      start+=amount;
      if (limit.value==='all') {
        controls.replaceChildren();
        if (start<matching.length) {
          const more=action('继续显示 · 还剩 '+(matching.length-start).toLocaleString('zh-CN')+' 个职位');
          more.addEventListener('click',addBatch);
          controls.append(more);
        }
      }
    }
    addBatch();
    if (pages>1) {
      const prev=action('上一页'),next=action('下一页');
      prev.disabled=currentPage===0;next.disabled=currentPage===pages-1;
      const move=i=>{currentPage=i;showRows();browse();};
      prev.addEventListener('click',()=>move(currentPage-1));
      next.addEventListener('click',()=>move(currentPage+1));
      const page=el('input',{attrs:{'aria-label':'页码',type:'number',min:1,max:pages,value:currentPage+1}});
      page.addEventListener('change',()=>{const n=Number(page.value);if(Number.isInteger(n)&&n>0&&n<=pages)move(n-1);else page.value=currentPage+1;});
      page.addEventListener('keydown',e=>{if(e.key==='Enter')page.blur();});
      controls.append(prev,page,el('span',{text:'/ '+pages+' 页'}),next);
    }
  }
  function refresh() {
    clearTimeout(inputTimer);
    currentPage=0;feedback.textContent='';render();
  }
  function onFilter(event) {
    const target=event.target;
    if(event.type==='input'&&target.tagName==='SELECT')return;
    if(target===board){changeSource();return;}
    if(event.type==='input'&&sorted.length>200) {
      clearTimeout(inputTimer);
      inputTimer=setTimeout(refresh,200);
    } else refresh();
  }
  savedOnly.addEventListener('change',refresh);
  limit.addEventListener('change',()=>{currentPage=0;showRows();});
  function cancelQuery(){
    if (!controller)return;
    stop();render();summary.textContent='已取消本次查询，原有结果保留。';
  }
  cancel.addEventListener('click',cancelQuery);
  restore.addEventListener('click',()=>{
    for(const b of selectedSources()) if(cache.get(b.token)?.reason)loadSnapshot(b);
    previousIndex=null;rows.clear();refresh();
  });
  async function query() {
    if(controller)return;
    const requested=selectedSources().filter(b=>!b.snapshotOnly), received=new Map();
    if(!requested.length){refresh();browse();return;}
    const current=new AbortController();controller=current;
    let index=0;
    board.disabled=submit.disabled=download.disabled=true;cancel.hidden=false;
    submit.textContent='更新中…';progress.hidden=false;
    function report() {
      const s='正在查询 '+received.size+' / '+requested.length+' 个站点';
      summary.textContent=s+'，完成后更新地图与职位列表。';
      progress.textContent=s;
    }
    report();
    // 限制并发请求。完成整批查询后再替换相应站点，取消时保留之前的结果。
    async function worker(){
      while(index<requested.length&&!current.signal.aborted) {
        const source=requested[index++];
        try {
          if(source.provider==='company'){
            received.set(source.token,await fetchCompany(source,current.signal));
          }else{
            const jobs=await fetchBoard(source,current.signal);
            if(current.signal.aborted)return;
            for(const j of jobs)j.stamp=Date.parse(j.updatedAt)||0;
            received.set(source.token,{jobs,checked:Date.now()});
          }
        } catch(error) {
          if(current.signal.aborted)return;
          if((source.token==='tencent'||source.provider==='company')&&snapshot.groups?.[source.token]?.length&&cache.get(source.token)?.jobs){
            received.set(source.token,{...cache.get(source.token),fallback:true});
          }else received.set(source.token,{source,reason:error.message});
        }
        report();
      }
    }
    await Promise.all(Array.from({length:Math.min(6,requested.length)},worker));
    if (current.signal.aborted)return;
    for(const [token,entry] of received)cache.set(token,entry);
    previousIndex=null;rows.clear();stop();refresh();
  }
  return {saved,board,panel,help,about,companyStrip,sectorStrip,selectSector,selectCompany,employers,scope,submit,cancel,progress,setSources,query,onFilter,applicationChanged,
    atlas:atlas.shell,cancelLocation:atlas.cancelLocation,dropLocation:atlas.dropLocation,
    resetCountry:()=>{savedOnly.checked=false;atlas.reset();}};
}

function createReceiptPanel(routeSignal) {
  const file = el('input', {attrs:{id:'jw-receipt-file', type:'file', accept:'.xlsx', hidden:'', 'aria-label':'选择本机投递记录'}});
  const choose = action('选择投递记录', 'primary');
  const clear = action('立即清除', 'secondary', {id:'jw-receipt-clear'});
  const info = statusLine('jw-receipt-info');
  const header = el('div', {className:'jw-tool-search-head'},
    cardHeading('邮箱回执', '选择本机的「我的投递记录.xlsx」，只读查看已投递和待核对的记录。'),
    el('div', {className:'jw-tool-actions'}, file, choose, clear));
  const query = el('input', {attrs:{id:'jw-receipt-search', type:'search', maxlength:150, autocomplete:'off',
    placeholder:'搜索公司、职位、来源或备注'}});
  const year = selectControl([], 'jw-receipt-year');
  const status = selectControl([], 'jw-receipt-status');
  const reset = action('重置筛选');
  const filters = el('div', {className:'jw-receipt-controls'}, field('关键词',query),
    field('首封年份',year), field('最近进展',status), reset);
  const confirmed = action('已投递', 'secondary', {id:'jw-receipt-confirmed'});
  const uncertain = action('待核对', 'secondary', {id:'jw-receipt-uncertain'});
  const summary = statusLine();
  const groups = el('div', {className:'jw-tool-search-head'},
    el('div', {className:'jw-app-filters', attrs:{role:'group','aria-label':'按回执类别查看'}}, confirmed, uncertain),
    summary);
  const list = el('div',{className:'jw-receipt-list'});
  const content = el('div',{className:'jw-receipt-content'},groups,filters,list);
  const panel = el('section', {className:'jw-tool-card jw-receipts',
    attrs:{id:'jw-receipt-panel','aria-label':'邮箱回执'}},header,
    el('p',{className:'jw-tool-muted', text:'文件在本机读取，离开「职位申请」就会清除。点击原信链接时才会打开 Gmail。'}),
    info,content);
  let records = null, selected = 'confirmed', version = 0;
  function original(value, label) {
    try {
      const url = new URL(value);
      if (url.origin !== 'https://mail.google.com' || url.username || url.password) return;
      return el('a', {className:'live-link', text:label+' ↗', attrs:{
        href:url.href, target:'_blank', rel:'noopener noreferrer', referrerpolicy:'no-referrer',
      }});
    } catch { return; }
  }
  function renderRow(item) {
    const first = original(item.url, '首封原信');
    const latest = item.latestUrl !== item.url ? original(item.latestUrl, '进展原信') : undefined;
    return el('article',{className:'jw-receipt-row'},
      el('div',{className:'jw-receipt-job'},
        el('h3',{text:item.title || '职位未注明'}),
        titleZh(item.title)?el('span',{className:'job-zh',text:titleZh(item.title)}):undefined,
        el('p',{text:item.company || '企业未注明'})),
      el('div',{className:'jw-receipt-first'},
        el('span',{text:'首封 '+(item.date || '日期不详')}),
        el('span',{text:item.channel || '来源未注明'})),
      el('div',{className:'jw-receipt-update'},
        el('span',{className:'jw-app-stage', text:item.status || '进展未注明',
          attrs:{'data-stage':item.status === '已投递' ? '已申请' : item.status}}),
        el('span',{text:item.updated || '日期不详'})),
      first || latest ? el('div',{className:'jw-receipt-links'}, first, latest) : undefined,
      item.note ? el('p',{className:'jw-receipt-note', text:'备注　'+item.note}) : undefined);
  }
  function render() {
    if (!records) return;
    confirmed.setAttribute('aria-pressed',String(selected === 'confirmed'));
    uncertain.setAttribute('aria-pressed',String(selected === 'uncertain'));
    const terms = normalized(query.value).split(/\s+/).filter(Boolean);
    const all = records[selected];
    const visible = all.filter(row => (!year.value || year.value === row.year) &&
      (!status.value || row.item.status === status.value) && terms.every(t => row.search.includes(t)));
    summary.textContent = '显示 ' + visible.length + ' / ' + all.length + ' 条' +
      (selected === 'uncertain' ? ' · 待核对记录未计入已投递' : '');
    const fragment = document.createDocumentFragment();
    for (const row of visible) {
      if (!row.node) row.node = renderRow(row.item);
      fragment.append(row.node);
    }
    if (!visible.length) fragment.append(el('p',{className:'jw-tool-empty',text:all.length ?
      '当前条件下没有记录，可重置筛选后查看。' : '这一类暂无记录。'}));
    list.replaceChildren(fragment);
  }
  function resetFilters() {
    query.value = year.value = status.value = '';
    render();
  }
  function forget() {
    version++;
    records = null;
    selected = 'confirmed';
    file.value = query.value = '';
    year.replaceChildren();
    status.replaceChildren();
    list.replaceChildren();
    content.hidden = clear.hidden = true;
    info.textContent = summary.textContent = '';
    info.classList.remove('jw-tool-warning');
    confirmed.textContent = '已投递';
    uncertain.textContent = '待核对';
    choose.textContent = '选择投递记录';
  }
  async function load(input) {
    forget();
    const now = version;
    clear.hidden = false;
    info.textContent = '正在本机读取投递记录…';
    try {
      const data = await parseReceipts(input);
      if (now !== version || routeSignal?.aborted) return;
      const index = item => ({item, year:nonBlank(item.date).match(/(?:19|20)\d{2}/)?.[0] || '',
        search:normalized([item.company,item.title,titleZh(item.title),item.channel,item.note,item.status].filter(Boolean).join(' '))});
      records = {confirmed:data.confirmed.map(index), uncertain:data.uncertain.map(index)};
      const all = [...records.confirmed,...records.uncertain];
      const years = [...new Set(all.map(row => row.year).filter(Boolean))].sort().reverse();
      const statuses = [...new Set(all.map(row => row.item.status).filter(Boolean))];
      year.replaceChildren(...selectControl([['','全部年份'],...years], '').children);
      status.replaceChildren(...selectControl([['','全部进展'],...statuses], '').children);
      confirmed.textContent = '已投递 (' + records.confirmed.length + ')';
      uncertain.textContent = '待核对 (' + records.uncertain.length + ')';
      selected = records.confirmed.length || !records.uncertain.length ? 'confirmed' : 'uncertain';
      choose.textContent = '重新选择';
      info.textContent = '';
      content.hidden = false;
      resetFilters();
    } catch (error) {
      if (now !== version || routeSignal?.aborted) return;
      forget();
      info.classList.add('jw-tool-warning');
      info.textContent = error?.message || '无法读取文件，请选择「我的投递记录.xlsx」。';
    }
  }
  choose.addEventListener('click', () => file.click());
  file.addEventListener('change', () => { if (file.files?.length) load(file.files[0]); });
  clear.addEventListener('click', () => {
    forget();
    info.textContent = '已清除本页回执。原文件保留在本机。';
    choose.focus();
  });
  confirmed.addEventListener('click', () => { selected = 'confirmed'; render(); });
  uncertain.addEventListener('click', () => { selected = 'uncertain'; render(); });
  query.addEventListener('input', render);
  year.addEventListener('change', render);
  status.addEventListener('change', render);
  reset.addEventListener('click', resetFilters);
  window.addEventListener('pagehide', forget);
  routeSignal?.addEventListener('abort', () => {
    window.removeEventListener('pagehide', forget);
    forget();
  }, {once:true});
  forget();
  return panel;
}

export function renderRecruitment(container, channels, state, defaultMarket = 'all', routeSignal, world=[], snapshot={}, employerRoute='', cityRoute='') {
  const directory = (Array.isArray(channels) ? channels : []).filter(validChannel);
  const knownBookmarks = state.get('recruitingBookmarks', []);
  const bookmarks = new Set(Array.isArray(knownBookmarks) ? knownBookmarks : []);
  let market = Object.hasOwn(MARKET_LABELS,defaultMarket) ? defaultMarket : 'all';
  const available = action('可申请职位', 'secondary', {id:'jw-available','aria-controls':'jw-vacancies'});
  const mine = action('我的申请', 'secondary', {id:'jw-my-applications','aria-controls':'jw-application-list'});
  const receipts = action('邮箱回执', 'secondary', {id:'jw-receipts','aria-controls':'jw-receipt-panel'});
  const receiptPanel = createReceiptPanel(routeSignal);
  const civilButton=action('公务员','secondary',{id:'jw-civil','aria-controls':'jw-civil-panel'});
  const civilPanel=el('section',{className:'civil-panel',attrs:{id:'jw-civil-panel','aria-label':'公务员招录职位'}});
  let civilReady=false;
  const switcher = el('div', {className:'jw-posting-tabs',attrs:{role:'group','aria-label':'职位和申请记录'}},
    available, civilButton, mine, receipts);
  function setCount() {
    mine.textContent = '我的申请 (' + applications.count() + ')';
  }
  const applications = createApplications(state, change => {
    setCount();
    live.applicationChanged(change);
  });
  applications.panel.id = 'jw-application-list';
  routeSignal?.addEventListener('abort', applications.cleanup, {once:true});
  setCount();
  const tabs = el('div', {className: 'jw-tool-segment', attrs: {role: 'group', 'aria-label': '招聘体系'}});
  const buttons = Object.entries({all:'全部企业', ...MARKET_LABELS}).map(([key, label]) => [key, action(label)]);
  const keyword = el('input', {attrs: {id: 'jw-jobs-keyword', type: 'search', maxlength: 120}});
  const region = selectControl([], 'jw-jobs-region');
  const city = selectControl([], 'jw-jobs-city');
  const otherCity = el('input', {attrs: {id: 'jw-jobs-other-city', type: 'text', maxlength: 60, placeholder: '输入城市或地区'}});
  const otherCityField = field('自定义城市', otherCity);
  const role = selectControl([['', '不限岗位'], ...ROLE_OPTIONS], 'jw-jobs-role');
  const mode = selectControl([['', '不限方式'], ...Object.entries(WORK_MODES).map(([key, labels]) => [key, labels[0]])], 'jw-jobs-mode');
  const live = createLiveResults(()=>({
    keyword:keyword.value, region:region.value, city:city.value, otherCity:otherCity.value, role:role.value, mode:mode.value,
  }),state,routeSignal,applications,world,snapshot,clearPlaceFilters);
  const more = el('details', {className: 'jw-tool-details atlas-more'},
    el('summary', {text: '更多筛选'}),
    el('div', {className: 'jw-tool-grid jw-tool-grid--two'}, field('地区',region), field('城市',city)),otherCityField,
  );

  const searchText = el('input', {attrs: {id: 'jw-jobs-search-text', readonly: '', type: 'text'}});
  const copy = action('复制关键词');
  const searchStatus = statusLine();
  const queryPanel = el('div', {className: 'jw-tool-query'},
    el('div', {className: 'jw-tool-query-body'},
      field('职位搜索词', searchText, '复制后打开下方平台，在搜索框粘贴。若平台有单独的地点或办公方式筛选，可拆开填写。'),
      copy,
    ),
    searchStatus,
  );
  queryPanel.hidden = true;

  const platformSearch = el('input', {attrs: {
    id: 'jw-jobs-channel-search', type: 'search', maxlength: 100,
  }});
  const onlySaved = el('input', {attrs: {id: 'jw-jobs-bookmarks', type: 'checkbox'}});
  const results = el('div', {className: 'jw-tool-channels'});
  const resultsStatus = statusLine();
  const generate = action('生成搜索词');
  const seeDirectory = action('其他招聘平台 ↓');
  seeDirectory.classList.add('jw-platform-scroll');
  live.about.append(live.help,
    el('p',{text:'地图采用 Natural Earth 边界数据，按职位中标明的工作地点归类。地名有歧义时可能误分，边界仅用于筛选示意。'}));
  const clearAll=action('重置条件','secondary',{type:'reset'});
  const form = el('form', {className:'atlas-form'},
    el('div',{className:'atlas-fields'},field('搜索职位',keyword),field('招聘站点',live.board),field('岗位方向',role),field('工作方式',mode),
      el('div',{className:'atlas-refresh'},live.submit,live.cancel)),
    live.progress,
    el('div',{className:'atlas-actions'},tabs,more,clearAll),
    live.sectorStrip,live.companyStrip,
    el('div',{className:'atlas-helper'},
      el('div',{className:'jw-tool-actions'},generate,seeDirectory),queryPanel),
  );
  const searchCard=el('section',{className:'atlas-search-card',attrs:{tabindex:'-1'}},form);
  function syncOptions(){
    const n=Number(!!city.value)+Number(!!region.value);
    more.querySelector('summary').textContent='更多筛选'+(n?' ('+n+')':'');
    form.classList.toggle('is-expanded',more.open);
  }
  more.addEventListener('toggle',syncOptions);
  live.sectorStrip.addEventListener('click',()=>{
    if(live.board.value==='sector:regional'){
      more.open=true;
      syncOptions();
    }
  });
  form.addEventListener('change', syncOptions);
  const directoryCard = el('section', {className: 'jw-tool-directory',attrs:{tabindex:'-1'}},
    el('div', {className: 'jw-tool-search-head'}, cardHeading('招聘平台'), resultsStatus),
    el('div', {className: 'jw-tool-directory-filter'},
      field('搜索平台或招聘类型', platformSearch),
      el('label', {className: 'jw-tool-check', attrs: {for: onlySaved.id}}, onlySaved, '仅显示已收藏'),
    ),
    results,
  );

  seeDirectory.addEventListener('click', () => {
    directoryCard.focus({preventScroll:true});
    directoryCard.scrollIntoView({block:'start'});
  });
  const groupsByProvince = new Map();
  for (const [name,,province] of mainlandCities) {
    const key=name===province?'直辖市':province;
    if (!groupsByProvince.has(key)) groupsByProvince.set(key,el('optgroup',{attrs:{label:key}}));
    groupsByProvince.get(key).append(el('option',{attrs:{value:name},text:name}));
  }
  const labels=typeof Intl.DisplayNames==='function' && new Intl.DisplayNames('zh-CN',{type:'region'});
  const extraGroups=Object.entries(intlCities).map(([id,rows])=>{
    const label=id==='TW'?'中国台湾':labels?labels.of(id):id;
    const group=el('optgroup',{attrs:{label}});
    for(const [name,,,english] of rows){
      group.append(el('option',{attrs:{value:name},text:name+' · '+english.replace(/\b[a-z]/g,s=>s.toUpperCase())}));
    }
    return {group,area:placeArea(id)};
  }).sort((a,b)=>a.group.label.localeCompare(b.group.label,'zh-CN'));
  let lastOptionGroup='';
  function updateCity() {
    const optionGroup=market+'-'+region.value;
    if(optionGroup!==lastOptionGroup){
      lastOptionGroup=optionGroup;
      const selected = city.value;
      const places = PLACE_OPTIONS[market];
      const options = [['', '不限城市'], ['other', '其他城市'], ['remote', '远程'], ['overseas', '海外']];
      const contents = [...selectControl(options, '').children];
      for(const [area,items] of Object.entries(places)) {
        if(region.value && region.value!==area)continue;
        if(area==='中国大陆')contents.push(...groupsByProvince.values());
        else if(items.length)contents.push(el('optgroup',{attrs:{label:area}},...selectControl(items,'').children));
      }
      for(const {group,area} of extraGroups){
        if(!region.value || region.value===area || (region.value==='海外'&&area!=='港澳台'))contents.push(group);
      }
      city.replaceChildren(...contents);
      city.value=selected;
      if(city.selectedIndex<0)city.value='';
    }
    otherCityField.hidden = city.value !== 'other';
  }

  function clearPlaceFilters() {
    region.value = city.value = otherCity.value = '';
    updateCity();
    syncOptions();
    if (!queryPanel.hidden) showQuery();
    showDirectory();
  }

  function setMarket(next) {
    live.cancelLocation();
    market = next;
    for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === market));
    keyword.placeholder = market === 'all' ? '如 数据分析 或 Sales' : market === 'chinese' ? '例如，数据分析师' : '例如，Business Analyst';
    platformSearch.placeholder = market === 'chinese' ? '搜索平台或类型，如国聘、实习' : '搜索平台或类型，如 SEEK、远程';
    const options = [['', '不限地区'], ...Object.keys(PLACE_OPTIONS[market])];
    region.replaceChildren(...selectControl(options, '').children);
    city.value = '';
    region.value = '';
    syncOptions();
    live.setSources(market);
    updateCity();
    if (!queryPanel.hidden) showQuery();
    showDirectory();
  }

  function showQuery() {
    const longDistance = market === 'foreign';
    const cityValue = city.value;
    const location = cityValue === 'other'
      ? nonBlank(otherCity.value)
      : cityValue === 'remote' || cityValue === 'overseas' ? '' : cityValue;
    const workMode = WORK_MODES[cityValue === 'remote' ? 'remote' : mode.value]?.[longDistance ? 1 : 0];
    const roleTerm = longDistance ? (ROLE_EN[role.value] ?? '') : (role.value === '其他' ? '' : role.value);
    const regionTerm = longDistance ? PLACE_EN[region.value] : region.value === '中国大陆' ? '' : region.value;
    const values = [
      nonBlank(keyword.value),
      roleTerm && !normalized(keyword.value).includes(normalized(roleTerm)) ? roleTerm : '',
      location || regionTerm,
      workMode,
    ];
    const needsCity = cityValue === 'other' && !location;
    searchText.value = needsCity ? '' : [...new Set(values.filter(Boolean))].join(' ');
    copy.disabled = !searchText.value;
    queryPanel.hidden = false;
    searchStatus.textContent = needsCity ? '请填写自定义城市。'
      : searchText.value ? '' : '输入职位关键词，或选择具体城市、岗位族和工作方式。';
  }

  function toggleBookmark(id, button) {
    if (bookmarks.has(id)) {
      bookmarks.delete(id);
    } else {
      bookmarks.add(id);
    }
    const saved = bookmarks.has(id);
    const result = state.set('recruitingBookmarks', [...bookmarks]);
    button.textContent = saved ? '已收藏' : '收藏';
    button.setAttribute('aria-pressed', String(saved));
    if (onlySaved.checked && !saved) {
      showDirectory();
      (results.querySelector('button') ?? onlySaved).focus();
    }
    if (result === false) resultsStatus.textContent += ' 当前浏览器无法保存收藏。';
  }

  function showDirectory() {
    const terms = normalized(platformSearch.value).split(/\s+/).filter(Boolean);
    const location = city.value === 'other' ? nonBlank(otherCity.value) : city.value;
    const targetRegion = region.value || Object.keys(PLACE_OPTIONS[market])
      .find(key => PLACE_OPTIONS[market][key].includes(location));
    const visible = directory.filter(channel => {
      const text = normalized([channel.name, channel.descriptionZh, ...(channel.regionsZh ?? []), ...(channel.tagsZh ?? []), ...(channel.cities ?? [])].join(' '));
      const regions = channel.regionsZh ?? [];
      const inRegion = !targetRegion || (targetRegion === '港澳台' && regions.includes('海外')) || regions.includes(targetRegion) || regions.includes('国际')
        || (targetRegion === '海外' && !regions.includes('中国大陆'));
      if (channel.cities && location && !channel.cities.includes(location)) return false;
      if (channel.remoteOnly && mode.value && mode.value !== 'remote') return false;
      return (market === 'all' || channel.market === market) && inRegion
        && (!onlySaved.checked || bookmarks.has(channel.id))
        && terms.every(term => text.includes(term));
    });
    if (mode.value === 'remote') visible.sort((a, b) => Number(!!b.remoteOnly) - Number(!!a.remoteOnly));
    resultsStatus.textContent = visible.length ? visible.length + ' 个招聘平台' : '';
    results.replaceChildren(...visible.map(channel => {
      const name=channel.name==='腾讯社会招聘'?'腾讯':
        channel.name==='华为'&&live.employers.has('华为国内')?'华为国内':channel.name;
      let vacancies;
      if(channel.market==='chinese'&&live.employers.has(name)){
        const label='查看'+(name==='华为国内'?'国内':live.scope[name]||'')+'岗位';
        vacancies=action(label,'primary',{'aria-label':name+' · '+label});
        vacancies.addEventListener('click',()=>{
          keyword.value=otherCity.value=role.value=mode.value='';
          live.resetCountry();
          setMarket('chinese');
          live.selectCompany(name,true);
        });
      }
      return makeChannelCard(channel, bookmarks.has(channel.id), toggleBookmark, vacancies);
    }));
    if (!visible.length) {
      const message = onlySaved.checked ? '当前条件下没有已收藏的招聘平台。' : '没有符合条件的平台。可调整地区，或用平台名称搜索。';
      results.append(el('p', {className: 'jw-tool-empty', text: message}));
    }
  }

  for (const [key, button] of buttons) {
    button.addEventListener('click', () => {
      if (key === market) return;
      platformSearch.value = '';
      setMarket(key);
    });
    tabs.append(button);
  }
  region.addEventListener('change', () => {
    live.dropLocation();
    city.value = '';
    updateCity();
    if (!queryPanel.hidden) showQuery();
    showDirectory();
  });
  city.addEventListener('change', () => {
    live.dropLocation();
    if (city.value === 'overseas') {
      region.value = '海外';
      updateCity();
    }
    if (city.value === 'remote') {
      mode.value = 'remote';
      more.open = true;
    }
    otherCityField.hidden = city.value !== 'other';
    if (!queryPanel.hidden) showQuery();
    showDirectory();
  });
  otherCity.addEventListener('input', () => {live.dropLocation();showDirectory();});
  mode.addEventListener('change', () => {
    if (mode.value !== 'remote' && city.value === 'remote') city.value = '';
    if (!queryPanel.hidden) showQuery();
    showDirectory();
  });
  platformSearch.addEventListener('input', showDirectory);
  onlySaved.addEventListener('change', showDirectory);
  form.addEventListener('input', () => { if (!queryPanel.hidden) showQuery(); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (city.value==='other'&&!otherCity.value.trim()) otherCity.focus();
    live.query();
  });
  form.addEventListener('input', live.onFilter);
  form.addEventListener('change', live.onFilter);
  generate.addEventListener('click',()=>{
    showQuery();
    if (searchText.value) searchText.focus();
    else if (city.value === 'other') otherCity.focus();
    else keyword.focus();
  });
  form.addEventListener('reset', event => {
    event.preventDefault();
    keyword.value = '';
    platformSearch.value='';
    onlySaved.checked=false;
    otherCity.value = '';
    role.value = '';
    mode.value = '';
    more.open = false;
    queryPanel.hidden = true;
    live.resetCountry();
    setMarket(market);
    keyword.focus();
  });
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(searchText.value);
      searchStatus.textContent = '搜索词已复制。';
    } catch {
      searchText.focus();
      searchText.select();
      searchStatus.textContent = '已选中搜索词，可用设备的复制功能复制。';
    }
  });

  const vacancies = el('div', {className:'jw-vacancies',attrs:{id:'jw-vacancies'}}, searchCard, live.atlas, live.panel, live.about, directoryCard);
  const views = [[available,vacancies], [civilButton,civilPanel], [mine,applications.panel], [receipts,receiptPanel]];
  function showView(active) {
    if (active !== available) live.cancelLocation();
    if(active===civilButton&&!civilReady){
      civilReady=true;
      createCivilPanel(civilPanel,state,live.saved,routeSignal,employerRoute);
    }
    const title=container.querySelector('.atlas-hero h1');
    if(title)title.textContent=active===civilButton?'公务员招录':'全球职位地图';
    for (const [button, page] of views) {
      page.hidden = active !== button;
      button.setAttribute('aria-pressed', String(active === button));
    }
  }
  for (const [button] of views) button.addEventListener('click', () => showView(button));
  container.replaceChildren(el('div', {className: 'jw-tool atlas-page'},
    el('div', {className:'jw-tool-search-head atlas-hero'},
      el('header',{className:'jw-tool-heading'},el('h1',{text:'全球职位地图'})),switcher),
    vacancies, civilPanel, applications.panel, receiptPanel,
  ));
  setMarket(market);
  const companies=new Map([['alibaba','阿里巴巴'],['bytedance','字节跳动'],['huaweicn','华为国内']]);
  const selected=companies.get(employerRoute);
  if(market==='chinese'&&employerRoute==='regional'){
    let place;
    try {place=decodeURIComponent(cityRoute);} catch { /* Use all cities on invalid links. */ }
    if(MAINLAND_CITIES.includes(place)){
      region.value='中国大陆';
      updateCity();
      city.value=place;
      showDirectory();
    }
    more.open=true;
    syncOptions();
  }
  if(market==='chinese'&&['central','local','state','regional'].includes(employerRoute))live.selectSector('sector:'+employerRoute);
  if(market==='chinese'&&live.employers.has(selected))live.selectCompany(selected);
  showView(defaultMarket === 'civil' ? civilButton : defaultMarket === 'applications' ? mine : defaultMarket === 'receipts' ? receipts : available);
}

function roleGuidance(language, role, market) {
  if (language === 'en') {
    return [
      market === 'foreign'
        ? 'Start with a target-role headline followed by relevant experience, selected projects, skills, and education.'
        : 'Keep the target job title and official English organization names consistent with the posting.',
      GUIDE_DETAILS[role]?.en ?? 'Use an action verb, name your individual contribution, and add a result you can verify.',
      'Use keywords from the job description that genuinely apply to your background.',
    ];
  }
  return [
    market === 'foreign'
      ? '首页保留目标岗位与最相关的经历。准备面试时，可把关键职位、工具和项目术语整理成中英对照。'
      : '先写目标岗位、相关经历和可核实成果。公告要求另列资格或材料时，按该公告逐项准备。',
    GUIDE_DETAILS[role]?.zh ?? '一条经历写清业务背景、你的具体行动和结果。数字请确认口径和时间范围。',
    '用职位说明里的真实技能和职责词，避免把团队整体成果写成个人成果。',
  ];
}

// 履历示例仅示范写法，与用户的练习依据分开。每对文案依次为中文、英文。
const ROLE_EXAMPLES = {
  通用: {
    keywords: ['项目协调、进度跟踪', 'Project coordination, progress tracking'],
    sample: ['整理每周项目进度表，标出延期风险，让各团队在周会前确认交付日期。', 'Combined weekly project updates into a tracker and flagged delays so teams could confirm delivery dates before the review.'],
    mistake: ['只列工作职责，没写自己做了什么、谁用了成果。', 'Listing duties without showing what you did or who used the result.'],
  },
  行政人事: {
    keywords: ['入职办理、档案管理', 'Onboarding, records management'],
    sample: ['把入职材料按负责人整理成清单，逐项核对缺件，让新员工在到岗前一次补齐。', 'Created an onboarding checklist by owner so new hires could submit all missing documents before their first day.'],
    mistake: ['罗列日常事务，遗漏交接对象和处理结果。', 'Listing routine tasks without naming the handoff or outcome.'],
  },
  招聘: {
    keywords: ['面试排期、候选人沟通', 'Interview scheduling, candidate communication'],
    sample: ['为三个运营岗位协调面试排期，每周向用人经理汇总未反馈的场次。', 'Scheduled interviews for three operations roles and sent hiring managers a weekly list of outstanding evaluations.'],
    mistake: ['把团队整体录用人数写成自己独立招到的人数。', 'Taking individual credit for every hire the team made.'],
  },
  运营: {
    keywords: ['流程优化、工单分析', 'Process improvement, ticket analysis'],
    sample: ['按问题类型复盘退回的工单，重写提交说明，让客服能在首次受理时核实缺失信息。', 'Reviewed returned tickets by issue type and rewrote the intake guide so agents could spot missing details at first contact.'],
    mistake: ['只报增长百分比，没有时间范围或对比基准。', 'Giving a growth rate without a time frame or baseline.'],
  },
  综合管理: {
    keywords: ['跨部门协调、会议督办', 'Cross-team coordination, action tracking'],
    sample: ['将例会决议拆成责任清单，按周核对进度，整理超期待办供负责人决策。', 'Turned meeting decisions into assigned tasks and reported overdue actions to department leads each week.'],
    mistake: ['只写参加会议，没说会后如何推进。', 'Mentioning attendance without explaining follow-through.'],
  },
  财务会计: {
    keywords: ['月结、对账、差异核实', 'Month-end close, reconciliations, variance analysis'],
    sample: ['月末核对应付账款明细和供应商对账单，查明两笔跨期差异并提交复核。', 'Reconciled the payables ledger against supplier statements at month-end and documented two timing differences for review.'],
    mistake: ['把发现的账面差异直接算成节约的成本。', 'Reporting accounting differences as verified cost savings.'],
  },
  审计: {
    keywords: ['抽样、证据核对、整改跟踪', 'Sampling, audit evidence, remediation'],
    sample: ['抽查差旅报销凭证，对照审批记录标出缺件，并在复查时核验补交材料。', 'Sampled travel claims, flagged missing approvals and checked the supporting records during follow-up.'],
    mistake: ['把抽样发现推广到全部业务，省略检查范围。', 'Generalizing a sample finding to every transaction.'],
  },
  合规风控: {
    keywords: ['风险识别、例外管理', 'Risk assessment, exception management'],
    sample: ['梳理采购申请中的例外情形，整理判断依据，交合规负责人复核并归档处理记录。', 'Grouped purchasing exceptions by risk, documented the rationale and logged each decision after compliance review.'],
    mistake: ['披露受限的客户信息，或混淆提出建议与最终审批。', 'Disclosing restricted information or claiming approval authority you did not hold.'],
  },
  文控: {
    keywords: ['版本控制、文件分发', 'Version control, document distribution'],
    sample: ['建立图纸版本台账，在换版前逐项核对发放记录，确保接收部门确认旧版回收。', 'Maintained a drawing register and reconciled distribution records so each department could confirm withdrawal of old versions.'],
    mistake: ['只写整理文档，没有说明如何识别有效版本。', 'Mentioning filing without showing how you identified the current version.'],
  },
  客服: {
    keywords: ['工单分流、售后跟进', 'Ticket routing, customer follow-up'],
    sample: ['将售后工单按退换原因分流，约定升级时点，让交接班同事能按期回复客户。', 'Routed returns by reason and set escalation times so the next shift could meet promised follow-ups.'],
    mistake: ['只报满意度，没有说明反馈样本和负责范围。', 'Quoting a satisfaction score without the sample or your scope.'],
  },
  销售: {
    keywords: ['客户需求、商机跟进', 'Discovery, opportunity management'],
    sample: ['访谈零售客户的门店主管，整理三项补货需求并组织演示，推动客户进入试用。', 'Interviewed retail store managers about three restocking needs and led a demo that moved the account into a trial.'],
    mistake: ['把试用意向、合同金额和已收款项混用。', 'Treating trial interest, signed contracts and payments as the same outcome.'],
  },
  市场: {
    keywords: ['渠道分析、活动复盘', 'Channel analysis, campaign reporting'],
    sample: ['按渠道比对报名和到场名单，将下次活动的提醒重点转向到场率较低的渠道。', 'Compared registrations with attendance by channel and prioritized reminders for channels with low turnout.'],
    mistake: ['把曝光量当成实际成交，遗漏转化路径。', 'Equating impressions with completed sales.'],
  },
  产品: {
    keywords: ['用户访谈、需求验证', 'User interviews, product validation'],
    sample: ['访谈首次下单失败的用户，调整地址填写提示，并通过可用性测试验证改版。', 'Interviewed users who could not complete their first order and tested revised address prompts in usability sessions.'],
    mistake: ['只列已上线的功能，没有交代解决了哪个用户问题。', 'Listing launches without identifying the problem each feature addressed.'],
  },
  项目管理: {
    keywords: ['里程碑、依赖管理', 'Milestone planning, dependency management'],
    sample: ['标出集成测试前的接口依赖，协调两支团队调整交付顺序，按计划启动联调。', 'Mapped API dependencies and negotiated a new handoff sequence with two teams so integration testing could start on time.'],
    mistake: ['只写项目规模，忽略由自己处理的风险或取舍。', 'Describing project size without showing a risk or trade-off you managed.'],
  },
  技术: {
    keywords: ['异常处理、自动化测试', 'Error handling, automated testing'],
    sample: ['为数据导出加入失败重试和错误提示，用自动化测试验证网络中断后能够恢复。', 'Added retries and error messages to the export flow and used automated tests to verify recovery after a lost connection.'],
    mistake: ['只贴技术栈，没有标明负责的功能和验证方式。', 'Listing a tech stack without explaining what you built or tested.'],
  },
  数据: {
    keywords: ['指标定义、数据清洗', 'Metric definitions, data cleaning'],
    sample: ['清理重复登录记录，统一三份周报中的活跃用户定义，让运营团队能直接比较地区数据。', 'Deduplicated sign-in records and standardized the active-user definition across three reports so operations could compare regions.'],
    mistake: ['只说做了报表，没说明指标口径和使用场景。', 'Describing a dashboard without defining the metric or how it was used.'],
  },
  供应链: {
    keywords: ['需求预测、库存调拨', 'Demand forecasting, stock transfers'],
    sample: ['对比各仓订单预测与可用库存，提出跨仓调拨方案，优先满足已确认订单。', 'Compared order forecasts with available stock and proposed warehouse transfers to prioritize confirmed orders.'],
    mistake: ['只报库存下降，未交代缺货风险和交付约束。', 'Reporting lower inventory without addressing shortages or delivery commitments.'],
  },
  采购: {
    keywords: ['供应商评估、交期管理', 'Supplier evaluation, lead times'],
    sample: ['将包装材料的报价、交期和最低起订量放入同一张比价表，支持采购经理确定试单方案。', 'Compared packaging quotes, lead times and minimum quantities to help the purchasing manager select a trial order.'],
    mistake: ['只比较单价，未说明比较的规格、数量和交期。', 'Comparing unit prices while leaving out specifications, volumes and lead times.'],
  },
  设计: {
    keywords: ['交互原型、可用性测试', 'Prototyping, usability testing'],
    sample: ['为结账流程制作两版交互原型，观察用户修改地址时的操作，确定编辑入口的位置。', 'Tested two checkout prototypes and used observed address changes to decide where to place the edit control.'],
    mistake: ['只写使用的软件，缺少设计取舍的依据。', 'Listing design tools without explaining a design decision.'],
  },
  公共服务: {
    keywords: ['窗口服务、办事指引', 'Public enquiries, service guidance'],
    sample: ['整理窗口常见的材料缺项，将补交步骤写成核对表，方便办事人员离开前逐项确认。', 'Reviewed frequent documentation gaps and wrote a checklist so visitors could confirm the next steps before leaving the service desk.'],
    mistake: ['写入服务对象的姓名或证件信息。', 'Including identifying information about service users.'],
  },
};

function sectionKey(heading) {
  const clean = normalized(heading).replace(/([一-鿿])\s+(?=[一-鿿])/g,'$1').replace(/^[#*·•\s【\[]+|[#*·•\s】\]]+$/g, '');
  return Object.keys(FACT_ALIASES).find(key => FACT_ALIASES[key].includes(clean));
}

function extractFacts(text) {
  const facts = {...EMPTY_FACTS};
  let current = '';
  for (const line of text.split(/[\r\n\u000b]+/)) {
    const clean = line.trim();
    if (!clean) continue;
    if (/^(?:个人信息|联系方式|地址|邮箱|电话|手机|姓名|证件|身份证|contact|phone|email|address)(?:\s|[：:]|$)/i.test(clean)) {
      current = '';
      continue;
    }
    const heading = clean.match(/^(.{1,35}?)[：:\t]\s*(.*)$/) ?? clean.match(/^【([^】]+)】\s*(.*)$/);
    const key = sectionKey(heading ? heading[1] : clean);
    if (key) {
      current = key;
      if (heading?.[2]) facts[current] += (facts[current] ? '\n' : '') + heading[2].trim();
    } else if (current && (current !== 'target' || !facts.target)) {
      facts[current] += (facts[current] ? '\n' : '') + clean;
    }
  }
  return facts;
}

function boundedFacts(facts) {
  return Object.fromEntries(Object.keys(FACT_FIELDS).map(key => [
    key, nonBlank(facts?.[key]).slice(0, key === 'target' ? 160 : MAX_FACT_CHARS),
  ]));
}

function safeDraft(value) {
  const draft = value && typeof value === 'object' ? value : {};
  return {
    text: nonBlank(draft.text).slice(0, MAX_RESUME_CHARS),
    facts: boundedFacts(draft.facts),
    market: draft.market === 'foreign' ? 'foreign' : 'chinese',
    language: draft.language === 'en' ? 'en' : 'zh',
    role: ROLE_OPTIONS.includes(draft.role) ? draft.role : '',
  };
}

const EVIDENCE_PREFERENCES = {
  自我介绍: ['experience', 'projects', 'education', 'skills'],
  工作经历: ['experience', 'projects', 'achievements'],
  英语面试: ['projects', 'experience', 'skills'],
  岗位能力: ['projects', 'experience', 'skills'],
  专业场景: ['projects', 'skills', 'experience'],
  职业规划: ['achievements', 'skills', 'education'],
};

const FALLBACK_QUESTIONS = {
  experience: ['请选一段与目标岗位最相关的经历，说说你具体做了什么。', 'Which experience is most relevant to this role, and what did you do?'],
  projects: ['请介绍一个你参与的项目，以及你负责的关键工作。', 'Tell me about a project you worked on and your specific responsibilities.'],
  education: ['哪段学习经历最能支持你的求职目标？', 'Which part of your education best supports your career goal?'],
  skills: ['哪项能力与目标岗位最相关？请举例说明你如何使用它。', 'Which of your skills is most relevant to this role, and how have you used it?'],
  achievements: ['请分享一项成果，并说明你的个人贡献。', 'Tell me about an achievement and your personal contribution to it.'],
};

// 英文目标职位及国内常用简称只用于匹配候选题，不对用户经历补充推断。
const ROLE_ALIASES = {
  行政人事: ['行政', '人事', '人力资源', 'human resources', 'hr', 'administrative', 'office manager'],
  招聘: ['recruiter', 'recruitment', 'talent acquisition'],
  运营: ['operations', 'ops'], 综合管理: ['business coordinator'],
  财务会计: ['财务', '会计', '出纳', 'accountant', 'accounting', 'finance', 'financial analyst'],
  审计: ['auditor', 'audit'], 合规风控: ['合规', '风控', '风险管理', 'compliance', 'risk manager'],
  文控: ['document controller'], 客服: ['客户支持', 'customer service', 'customer support', 'customer success'],
  销售: ['客户经理', 'sales', 'account manager'], 市场: ['营销', 'marketing'],
  产品: ['product manager', 'product owner', '用户研究'], 项目管理: ['项目经理', '项目协调', 'project', 'program manager'],
  技术: ['开发', '软件', '前端', '后端', '测试', '运维', 'developer', 'software engineer', 'qa engineer'],
  数据: ['data', 'business intelligence', 'business analyst'], 设计: ['designer', 'ux', 'ui'],
  供应链: ['计划专员', 'supply chain', 'demand planner'], 采购: ['procurement', 'buyer', 'purchasing'],
  公共服务: ['图书馆', 'public service'],
};

function matchesRole(target, family) {
  return [family, ...(ROLE_ALIASES[family] ?? [])].filter(Boolean).some(term =>
    /^[a-z ]+$/.test(term) ? (' ' + target.replace(/[^a-z]+/g, ' ') + ' ').includes(' ' + term + ' ')
      : target.includes(term));
}

function chooseQuestions(banks, profile, facts) {
  const target = normalized(facts.target);
  const role = profile.role;
  const ranked = [];
  for (const item of banks) {
    if (item.market !== profile.market || !item.questionZh) continue;
    const families = item.roleFamily === '供应链与采购' ? ['采购', '供应链'] : [item.roleFamily];
    const position = normalized(item.position);
    const relatedPosition = target.length >= 2 && position && (target.includes(position) || position.includes(target));
    const positionRank = target === position && position ? 30 : relatedPosition ? 12 : 0;
    const targetMatch = families.some(family => matchesRole(target, family));
    const familyMatch = role && families.includes(role);
    if (!positionRank && !targetMatch && !familyMatch) continue;
    const roleRank = positionRank + (targetMatch ? 5 : 0) + (familyMatch ? 4 : 0);
    const topic = normalized([item.title, item.position, item.questionZh, item.questionEn].join(' '));
    const terms = new Set(topic.match(/[a-z]{5,}/g) ?? []);
    for (const word of topic.match(/[\u4e00-\u9fff]+/g) ?? []) {
      for (let i = 1; i < word.length; i++) terms.add(word.slice(i - 1, i + 1));
    }
    const preferences = EVIDENCE_PREFERENCES[item.module] ?? [];
    for (const fact of Object.keys(FALLBACK_QUESTIONS)) {
      if (!facts[fact]) continue;
      const evidence = normalized(facts[fact]);
      const shared = [...terms].filter(term => evidence.includes(term)).length;
      const rank = roleRank + Math.min(shared, 4) + (preferences.includes(fact) ? 0.5 : 0);
      ranked.push({item, fact, rank});
    }
  }
  ranked.sort((a, b) => b.rank - a.rank);
  const selections = [];
  const usedEvidence = new Set();
  const usedModules = new Set();
  for (const {item, fact} of ranked) {
    if (usedModules.has(item.module) || usedEvidence.has(fact)) continue;
    selections.push({item, fact});
    usedModules.add(item.module);
    usedEvidence.add(fact);
    if (selections.length === 3) return selections;
  }
  for (const [fact, [questionZh, questionEn]] of Object.entries(FALLBACK_QUESTIONS)) {
    if (!facts[fact] || usedEvidence.has(fact)) continue;
    selections.push({item: {questionZh, questionEn}, fact});
    if (selections.length === 3) break;
  }
  return selections;
}

function answerCard(selection, facts, language) {
  const {item, fact} = selection;
  const evidence = facts[fact].slice(0, 560);
  const prompt = {
    experience: ['我在[工作场景]中遇到的难点是[问题]。', 'In my previous role, the challenge was [problem].'],
    projects: ['我负责[项目任务]，当时需要解决[约束]。', 'I was responsible for [task] on a project where [constraint].'],
    education: ['在[课程或学习经历]中，我学会了[方法]。', 'In [course], I learned how to [method].'],
    skills: ['我曾用[工具或技能]处理[具体问题]。', 'I used [skill] to address [problem].'],
    achievements: ['我参与了[成果]，其中我负责[具体任务]。', 'I contributed to [result] by taking ownership of [task].'],
  }[fact];
  const scenario = /情景|案例|无领导/.test(item.format ?? '');
  const zhAnswer = scenario
    ? '我会先核实[关键事实]，再根据[约束]选择[行动]。我会用[指标或反馈]检验结果。'
    : prompt[0] + '我的做法是[个人行动]，结果是[可核实结果]。';
  const englishAnswer = scenario
    ? 'I would first check [key fact]. Given [constraint], I would [action] and use [measure] to check the result.'
    : prompt[1] + ' I [action], which led to [verified result].';
  const answerOrder = language === 'en' ? ['en', 'zh'] : ['zh', 'en'];
  const cards = answerOrder.map(lang => el('div', {},
    el('h4', {text: lang === 'en' ? '英文句式' : '中文句式'}),
    el('p', {text: lang === 'en' ? englishAnswer : zhAnswer, attrs: {lang}}),
  ));
  const source = item.id ? MARKET_LABELS[item.market] + '题库 · ' + item.position : '通用练习 · ' + FACT_FIELDS[fact];
  return el('article', {className: 'jw-tool-practice'},
    el('p', {className: 'jw-tool-source', text: source}),
    el('h3', {text: item.questionZh}),
    item.questionEn ? el('p', {className: 'jw-tool-muted', text: item.questionEn, attrs: {lang: 'en'}}) : undefined,
    el('div', {className: 'jw-tool-evidence'},
      el('h4', {text: '简历依据 · ' + FACT_FIELDS[fact]}),
      el('blockquote', {text: evidence}),
      facts[fact].length > evidence.length ? el('p', {className: 'jw-tool-muted', text: '仅展示该栏前 560 个字符。'}) : undefined,
    ),
    el('p', {text: '围绕「' + facts.target + '」练习，' +
      (item.structureZh?.length ? '可以按以下顺序组织回答。' : '说明这段' + FACT_FIELDS[fact] + '与岗位职责的联系。')}),
    item.structureZh?.length ? el('ol', {className: 'jw-tool-guide'}, ...item.structureZh.map(text => el('li', {text}))) : undefined,
    el('div', {className: 'jw-tool-grid jw-tool-grid--two'}, ...cards),
    item.id ? el('div', {className: 'jw-tool-actions'},
      el('a', {className: 'jw-tool-button', text: '查看参考回答与追问 ↗',
        attrs: {href: '#' + item.market + '/' + item.id, target: '_blank', rel: 'noopener noreferrer',
          'aria-label': '在新标签页查看' + item.title + '的参考回答与追问'}}),
    ) : undefined,
  );
}

export function renderResume(container, state, banks = [], defaultMarket, routeSignal) {
  const stored = state.get('resumeDraft', null);
  const draft = safeDraft(stored);
  const initialMarket = Object.hasOwn(MARKET_LABELS, defaultMarket) ? defaultMarket : draft.market;
  const market = selectControl(Object.entries(MARKET_LABELS), 'jw-resume-market', initialMarket);
  const language = selectControl([['zh', '中文'], ['en', 'English']], 'jw-resume-language', draft.language);
  const role = selectControl([['', '通用岗位'], ...ROLE_OPTIONS], 'jw-resume-role', draft.role);
  const guide = el('ul', {className: 'jw-tool-guide'});
  const example = el('blockquote', {className: 'jw-tool-guide-example'});
  const keywords = el('span');
  const mistake = el('span');
  const structure = el('span');
  const resume = el('textarea', {attrs: {
    id: 'jw-resume-text', rows: 6, maxlength: String(MAX_RESUME_CHARS), autocomplete: 'off', spellcheck: 'false',
    placeholder: '粘贴简历，用「目标岗位」「教育经历」「工作经历」「项目经历」「技能」「成果」等小标题分段。也可使用英文标题。',
  }});
  resume.value = draft.text;
  const file = el('input', {attrs: {id: 'jw-resume-file', type: 'file', accept: '.txt,.pdf,.docx,text/plain,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document'}});
  let currentImport=null;
  const cancel=action('取消读取');
  cancel.hidden=true;
  const extractionStatus = statusLine('import-status');
  const dropZone=el('div',{className:'import-box'},
    el('div',{className:'import-illustration',attrs:{'aria-hidden':'true'}},el('span')),
    el('div',{className:'import-prompt'},
      el('label',{text:'选择简历文件，或拖到这里',attrs:{for:file.id}}),
      el('small',{text:'文字版 PDF、DOCX 最大 10 MB，PDF 最多 30 页。UTF-8 TXT 最大 120 KB。'}),
      file),
    cancel);
  const archiveStatus = statusLine();
  const factWarning = statusLine('jw-tool-warning');
  let fileReadGeneration = 0;
  const parse = action('整理简历事实', 'primary');
  const edit = action('手动填写');
  const remove = action('清除简历草稿');
  const save = action('保存草稿');
  const consent = el('input', {attrs: {id: 'jw-resume-save-optin', type: 'checkbox'}});
  save.disabled = true;

  const facts = Object.entries(FACT_FIELDS).map(([key, label]) => {
    const id = 'jw-resume-fact-' + key;
    const control = key === 'target'
      ? el('input', {attrs: {id, maxlength: 160}})
      : el('textarea', {attrs: {id, rows: 3, maxlength: MAX_FACT_CHARS}});
    control.autocomplete = 'off';
    control.spellcheck = false;
    control.value = draft.facts[key];
    control.placeholder = FACT_INPUT_HINTS[key];
    return [key, field(label, control), control];
  });
  const [, targetField, targetControl] = facts.find(([key]) => key === 'target');

  const factConfirmed = el('input', {attrs: {id: 'jw-resume-facts-confirm', type: 'checkbox'}});
  const build = action('生成练习提纲', 'primary');
  build.disabled = true;
  const factStatus = statusLine();
  const factCard = el('section', {className: 'jw-tool-card', attrs: {tabindex: -1}},
    cardHeading('核对简历事实', '确认目标岗位，并至少补充一条经历、项目、教育、技能或成果。所有内容均可更正。'),
    factWarning,
    targetField,
    el('div', {className: 'jw-tool-grid jw-tool-grid--two'}, ...facts.filter(([key]) => key !== 'target').map(entry => entry[1])),
    el('label', {className: 'jw-tool-check', attrs: {for: factConfirmed.id}}, factConfirmed, '我已核对这些事实'),
    el('div', {className: 'jw-tool-actions'}, build),
    factStatus,
  );
  factCard.hidden = !Object.values(draft.facts).some(Boolean);

  const answerCards = el('div', {className: 'jw-tool-flow'});
  const answerPanel = el('section', {className: 'jw-tool-card', attrs: {tabindex: -1}},
    cardHeading('个性化面试练习', '本地按目标岗位、岗位族和已核对的内容选题。请用真实经历替换方括号，假设场景只讨论你的处理思路。'),
    answerCards,
  );
  answerPanel.hidden = true;

  const guideCard = el('section', {className: 'jw-tool-card'},
    cardHeading('简历写法'),
    guide,
    el('div', {className: 'jw-tool-evidence jw-tool-example'},
      el('h3', {text: '示范经历'}),
      el('p', {}, el('strong', {text: '写法'}), structure),
      example,
      el('p', {}, el('strong', {text: '关键词'}), keywords),
      el('p', {}, el('strong', {text: '常见误区'}), mistake),
    ),
  );
  const resumeCard = el('section', {className: 'jw-tool-card'},
    cardHeading('导入简历', '文件只在当前浏览器解析，不会上传。可先移除联系方式和证件号码。'),
    el('div', {className: 'jw-tool-grid jw-tool-grid--three'},
      field('求职方向', market),field('简历语言', language),field('岗位族', role)),
    dropZone, extractionStatus,
    field('简历文本', resume, '可直接粘贴或编辑，最多 30,000 个字符。扫描件需先识别文字，多栏简历请核对顺序。'),
    el('div', {className: 'jw-tool-actions'}, parse, edit),
  );
  const previewBody = el('div', {className: 'jw-tool-draft-preview'});
  const preview = el('details', {className: 'jw-tool-details'},
    el('summary', {text: '预览草稿内容'}), previewBody);
  const archiveCard = el('section', {className: 'jw-tool-card jw-tool-card--archive'},
    cardHeading('本地草稿', '离开页面后未保存的内容会丢失。保存会替换旧草稿，共用设备请在使用后清除。'),
    preview,
    el('label', {className: 'jw-tool-check', attrs: {for: consent.id}}, consent, '将简历原文、已填栏目和求职选择保存到当前浏览器'),
    el('div', {className: 'jw-tool-actions'}, save, remove),
    archiveStatus,
  );
  if (stored) {
    archiveStatus.textContent = '已载入此浏览器中的草稿。';
    if (stored.needsReview) factWarning.textContent = '草稿中的原文曾有改动，请确认下方栏目与原文相符。';
  }

  function refreshGuide() {
    guide.lang = language.value === 'en' ? 'en' : 'zh-Hans';
    guide.replaceChildren(...roleGuidance(language.value, role.value, market.value).map(text => el('li', {text})));
    const content = ROLE_EXAMPLES[role.value] ?? ROLE_EXAMPLES.通用;
    const index = language.value === 'en' ? 1 : 0;
    for (const node of [example, keywords, mistake, structure]) node.lang = guide.lang;
    structure.textContent = index ? 'Action → context → result' : '业务背景 → 个人行动 → 实际结果';
    example.textContent = content.sample[index];
    keywords.textContent = content.keywords[index];
    mistake.textContent = content.mistake[index];
  }

  function readFacts() {
    return Object.fromEntries(facts.map(([key, , control]) => [key, nonBlank(control.value)]));
  }

  function refreshPreview() {
    previewBody.replaceChildren();
    if (!preview.open) return;
    const selected = [market, language, role].map(control => control.selectedOptions[0]?.textContent);
    previewBody.append(el('p', {text: selected.join(' · ')}));
    for (const [key, value] of Object.entries(readFacts())) {
      if (value) previewBody.append(el('h3', {text: FACT_FIELDS[key]}), el('p', {text: value}));
    }
    previewBody.append(el('h3', {text: '简历原文'}), el('p', {text: resume.value || '未提供原文'}));
  }
  preview.addEventListener('toggle', refreshPreview);

  function invalidatePractice() {
    factConfirmed.checked = false;
    build.disabled = true;
    factStatus.textContent = '';
    answerPanel.hidden = true;
    answerCards.replaceChildren();
    archiveStatus.textContent = '当前更改尚未保存。';
    refreshPreview();
  }

  function applyFacts(values) {
    for (const [key, , control] of facts) control.value = values[key] ?? '';
    factWarning.textContent = '';
    invalidatePractice();
  }

  function markUpdatedText() {
    invalidatePractice();
    if (!factCard.hidden) {
      factWarning.textContent = '原文已改动。下方栏目仍是上次的内容，请重新整理或手动核对后再使用。';
    }
  }

  function profile() {
    return {market: market.value, language: language.value, role: role.value};
  }

  for (const control of [market, language, role]) {
    control.addEventListener('change', () => {
      refreshGuide();
      invalidatePractice();
    });
  }
  for (const [, , control] of facts) control.addEventListener('input', invalidatePractice);
  function cancelImport() {
    fileReadGeneration++;
    currentImport?.abort();
    currentImport=null;
    parse.disabled=false;
    edit.disabled=false;
    cancel.hidden=true;
    dropZone.removeAttribute('aria-busy');
  }
  resume.addEventListener('input', () => {
    cancelImport();
    extractionStatus.textContent = '';
    markUpdatedText();
  });
  cancel.addEventListener('click',()=>{
    cancelImport();
    extractionStatus.textContent='已取消读取，原有内容不变。';
  });

  async function importFile(input) {
    if (!input) return;
    cancelImport();
    const generation = fileReadGeneration;
    const extension=input.name.split('.').pop().toLowerCase();
    const supported=['pdf','docx','txt'].includes(extension);
    const max=extension==='txt'?MAX_FILE_BYTES:10*1024*1024;
    extractionStatus.dataset.state='error';
    if (!supported || !input.name.includes('.')) {
      extractionStatus.textContent='请选择 PDF、DOCX 或 TXT。旧版 DOC 请先另存为 DOCX，也可以直接粘贴文字。';
      return;
    }
    if (!input.size || input.size>max) {
      extractionStatus.textContent=!input.size?'文件为空，请重新选择。':
        extension==='txt'?'TXT 超过 120 KB，请精简内容或粘贴文字。':'文件超过 10 MB，请精简文件或粘贴文字。';
      return;
    }
    const controller = new AbortController();
    currentImport=controller;
    const valid=()=>generation===fileReadGeneration && !controller.signal.aborted && container.contains(file);
    extractionStatus.dataset.state='busy';
    extractionStatus.textContent='正在本机读取 '+input.name+'…';
    parse.disabled=true;
    edit.disabled=true;
    cancel.hidden=false;
    dropZone.setAttribute('aria-busy','true');
    try {
      const raw = await input.arrayBuffer();
      if (!valid()) return;
      let result;
      if (extension==='pdf') {
        result = await parsePdf(raw,(page,total)=>{
          if (valid()) extractionStatus.textContent='正在提取 PDF 文字，第 '+page+' / '+total+' 页…';
        },controller.signal);
      } else if (extension==='docx') {
        result=await parseDocx(raw);
      } else {
        let text='';
        try { text = new TextDecoder('utf-8', {fatal:true}).decode(raw); } catch {}
        if (!text.trim() || text.includes('\0')) throw new Error('没有读到 UTF-8 文本，请另存为 UTF-8 TXT 或直接粘贴文字。');
        result={text};
      }
      if (!valid()) return;
      const {text,warning,pages}=result;
      if ((resume.value.trim() || Object.values(readFacts()).some(Boolean)) &&
          !window.confirm('已读取新文件。是否替换当前简历文本并清空旧的核对栏？已保存的草稿会保留到你再次保存。')) {
        extractionStatus.dataset.state='';
        extractionStatus.textContent='未替换当前内容。';
        return;
      }
      resume.value=text.slice(0,MAX_RESUME_CHARS);
      applyFacts(EMPTY_FACTS);
      factCard.hidden=true;
      const cut=text.length>MAX_RESUME_CHARS;
      extractionStatus.dataset.state=warning||cut?'warning':'success';
      extractionStatus.textContent=[
        '已读取 '+input.name+(pages?'（共 '+pages+' 页）':'')+'，'+(cut?'仅保留前 30,000 个字符。':'提取 '+resume.value.length.toLocaleString('zh-CN')+' 个字符。'),
        warning||'','请核对下方文本，然后点击「整理简历事实」。'
      ].join('');
      resume.scrollTop=0;
    } catch(error) {
      if (!valid())return;
      extractionStatus.dataset.state='error';
      extractionStatus.textContent= /[\u4e00-\u9fff]/.test(error.message) ? error.message : '文件读取失败，请检查文件或直接粘贴文字。';
    } finally {
      if(generation===fileReadGeneration) cancelImport();
    }
  }

  file.addEventListener('change',()=>{
    const input=file.files?.[0];
    file.value='';
    importFile(input);
  });
  for (const event of ['dragenter','dragover']) dropZone.addEventListener(event,e=>{
    e.preventDefault();
    dropZone.classList.add('over');
  });
  dropZone.addEventListener('dragleave',()=>dropZone.classList.remove('over'));
  dropZone.addEventListener('drop',e=>{
    e.preventDefault();
    dropZone.classList.remove('over');
    if(e.dataTransfer?.files.length===1) importFile(e.dataTransfer.files[0]);
    else {
      cancelImport();
      extractionStatus.dataset.state='error';
      extractionStatus.textContent='请一次拖入一份简历。';
    }
  });
  routeSignal?.addEventListener('abort',cancelImport,{once:true});
  parse.addEventListener('click', () => {
    extractionStatus.dataset.state='';
    const text = nonBlank(resume.value);
    if (!text) {
      extractionStatus.textContent = '请先粘贴简历文字，或选择 TXT 文件。';
      resume.focus();
      return;
    }
    const extracted = extractFacts(text);
    const values = boundedFacts(extracted);
    if (Object.values(values).some(Boolean)) {
      const old = readFacts();
      if (Object.keys(old).some(key => old[key] && old[key] !== values[key])
        && !window.confirm('重新整理会用当前原文替换下方已填内容，未识别的栏目将留空。是否继续？')) return;
      applyFacts(values);
      const shortened = Object.keys(values).filter(key => values[key] !== extracted[key]).map(key => FACT_FIELDS[key]);
      extractionStatus.textContent = '已按小标题整理，请逐项核对。';
      if (shortened.length) factWarning.textContent = shortened.join('、') + '内容过长，已截短。请核对后保留需要练习的片段。';
    } else {
      extractionStatus.textContent = '没有识别到常见简历小标题。请手动把原文中的相关事实填入各栏。';
      factWarning.textContent = '未识别出小标题。请根据当前原文手动核对和填写。';
    }
    factCard.hidden = false;
    factCard.focus({preventScroll: true});
    factCard.scrollIntoView({block: 'start'});
  });
  edit.addEventListener('click', () => {
    factCard.hidden = false;
    targetControl.focus();
  });
  factConfirmed.addEventListener('change', () => {
    build.disabled = !factConfirmed.checked;
    if (!factConfirmed.checked) {
      answerPanel.hidden = true;
      answerCards.replaceChildren();
    }
  });
  build.addEventListener('click', () => {
    const values = readFacts();
    const hasEvidence = Object.keys(FALLBACK_QUESTIONS).some(key => values[key]);
    if (!values.target || !hasEvidence) {
      factStatus.textContent = '请填写目标岗位，并至少补充一条可核实的教育、经历、项目、技能或成果。';
      return;
    }
    const questions = chooseQuestions(Array.isArray(banks) ? banks : [], profile(), values);
    answerCards.replaceChildren(...questions.map(selection => answerCard(selection, values, language.value)));
    answerPanel.hidden = false;
    const linked = questions.filter(selection => selection.item.id).length;
    factStatus.textContent = '已生成 ' + questions.length + ' 个练习提纲。' + (linked
      ? '其中 ' + linked + ' 道来自' + MARKET_LABELS[market.value] + '题库。'
      : '该岗位的专项题仍在建设中，先练习通用问题。');
    answerPanel.focus({preventScroll: true});
    answerPanel.scrollIntoView({block: 'start'});
  });
  consent.addEventListener('change', () => { save.disabled = !consent.checked; });
  save.addEventListener('click', () => {
    const values = readFacts();
    if (!nonBlank(resume.value) && !Object.values(values).some(Boolean)) {
      archiveStatus.textContent = '有简历文字或已填写的事实后，就可以保存草稿。';
      return;
    }
    const saved = state.set('resumeDraft', {text: resume.value, facts: values, ...profile(),
      needsReview: Boolean(factWarning.textContent && !factConfirmed.checked)});
    consent.checked = false;
    save.disabled = true;
    archiveStatus.textContent = saved === false ? '当前浏览器无法保存草稿。' : '草稿已保存到此浏览器。';
  });
  remove.addEventListener('click', () => {
    if (!window.confirm('清除当前简历文字、已填写的事实和此浏览器保存的草稿？')) return;
    const removed = state.remove('resumeDraft');
    resume.value = '';
    file.value = '';
    preview.open = false;
    cancelImport();
    applyFacts(EMPTY_FACTS);
    factCard.hidden = true;
    consent.checked = false;
    save.disabled = true;
    extractionStatus.textContent = '';
    archiveStatus.textContent = removed === false ? '已清除当前输入。浏览器无法确认已保存的草稿是否被删除。' : '已清除简历草稿。';
  });

  container.replaceChildren(el('div', {className: 'jw-tool'},
    viewHeading('简历准备', '先选求职方向，导入简历并核对经历，再匹配面试题。'),
    resumeCard,
    factCard,
    answerPanel,
    archiveCard,
    guideCard,
  ));
  refreshGuide();
}

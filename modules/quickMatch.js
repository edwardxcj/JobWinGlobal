import { matchesJob } from './live.js';
import { resumeKeywords } from './resumeChecks.js';
import { localeResume } from './localeResume.js';

// Only search titles for a role. Descriptions often mention other teams and
// jobs. The last column lists skills associated with the field, *not* employer
// requirements. A pair can suggest a direction when there's no target role.
const directions = [
  [/数据分析|商业智能|数据洞察|\b(?:data (?:analysts?|analysis|analytics)|analytics analyst|business intelligence|bi analyst)\b/, 'SQL|Tableau|Power BI|数据可视化|数据清洗|数据分析|SPSS|SAS|Python'],
  [/业务分析|商业分析|经营分析|\bbusiness (?:analysts?|analysis|analytics)\b/, '需求分析|数据分析|Power BI|Tableau'],
  [/数据工程|数仓|数据仓库|数据开发|大数据开发|\b(?:(?:data|analytics) engineer\w*|data warehouse|etl developer)\b/, 'ETL|Spark|Hadoop|Kafka|数据建模|SQL'],
  [/数据科学|\bdata scien(?:ce|tists?)\b/, '机器学习|Python|数据建模|TensorFlow|PyTorch'],
  [/机器学习|深度学习|算法工程|算法研究|人工智能|大模型|\b(?:machine learning|deep learning|ml engineer|ai engineer|llm|algorithm engineer)\b/, '机器学习|深度学习|TensorFlow|PyTorch|LLM|自然语言处理|计算机视觉'],
  [/前端|\bfront[ -]?end\b/, 'React|Vue|JavaScript|TypeScript|CSS|HTML'],
  [/后端|后台开发|服务端|\bback[ -]?end\b/, 'Spring Boot|Redis|REST API|Django|Flask|Node.js|Kafka|Java|Golang'],
  [/全栈|\bfull[ -]?stack\b/],
  [/软件工程|软件开发|软件研发|\b(?:software (?:engineer\w*|developer\w*|development)|swe)\b/, 'Java|C++|C#|Golang|Rust|Git|CI/CD'],
  [/自动化测试|测试开发|软件测试|测试工程师|\b(?:sdet|qa engineer|software test\w*|test automation|test engineer)\b/, '软件测试|自动化测试|CI/CD'],
  [/安全工程师|网络安全|信息安全|\b(?:cybersecurity|information security|security engineer)\b/],
  [/运维|可靠性工程|\b(?:devops|sre|site reliability|cloud engineer)\b/, 'Linux|Docker|Kubernetes|AWS|Azure|GCP|CI/CD'],
  [/产品经理|产品管理|产品负责人|产品专员|产品助理|\bproduct (?:owner|manager\w*|management|lead|director|intern)\b/, '产品管理|用户研究|需求分析|A/B 测试'],
  [/项目管理|项目经理|项目协调|项目助理|\b(?:(?:project|program|delivery) (?:manager\w*|management|coordinator|lead)|pmo|tpm)\b/, '项目管理|项目协调|PMP|Scrum'],
  [/交互设计|用户体验|产品设计|界面设计|\b(?:ux|ui|product designer|interaction design\w*)\b/, 'Figma|Sketch|用户体验|交互设计'],
  [/视觉设计|平面设计|美术|\b(?:graphic|visual) design\w*\b/, 'Photoshop|Illustrator|InDesign'],
  [/运营|营运|\b(?:ops|operations|bizops|revops)\b/, '用户研究|跨境电商|新媒体运营|社交媒体'],
  [/市场营销|市场部|市场专员|营销|品牌|广告|公关|\b(?:marketing|marketer|brand|advertising|public relations|seo)\b/, '数字营销|内容营销|GA4|SEO|SEM|市场调研|文案策划'],
  [/销售|客户经理|商务拓展|业务拓展|\b(?:sales|account (?:executive|manager)|business development|bdr|sdr)\b/, '客户开发|客户关系管理|Salesforce|CRM|商务谈判'],
  [/客户服务|客服|售后|客户支持|\b(?:(?:customer|client) (?:care|services?|support)|after[ -]?sales)\b/, '客户服务|客户沟通|CRM'],
  [/客户成功|\b(?:customer|client) success\b/, '客户成功|客户沟通|CRM'],
  [/采购|寻源|\b(?:procurement|purchasing|sourcing|buyer)\b/, '采购|供应商管理|成本控制|商务谈判'],
  [/供应链|物流|仓储|库存|\b(?:supply chain|logistics|warehous\w*|inventory|demand planning)\b/, '供应链|物流管理|库存管理|SAP'],
  [/财务|会计|出纳|税务|\b(?:finance|financial|accounting|accountants?|tax|treasury|fp&a)\b/, '会计|财务报表|财务分析|现金流|预算管理|CPA|CFA'],
  [/审计|内审|\baudit\w*\b/, '审计|内部控制|CPA'],
  [/法务|合规|风控|风险管理|\b(?:compliance|risk|legal|counsel)\b/, '合规|风险管理|合同审核|内部控制'],
  [/人力资源|人事|\b(?:hr|hrbp|human resources|people operations)\b/, '人力资源|绩效管理|薪酬福利|员工关系'],
  [/招聘|猎头|\b(?:recruit\w*|talent acquisition|sourcer)\b/, '人才招聘|人力资源'],
  [/行政|文秘|秘书|\b(?:administrative|office manager|executive assistant|secretary)\b/, '行政管理|档案管理|公文写作'],
  [/档案|文控|\b(?:document control\w*|records management)\b/],
  [/机械工程|机械设计|\bmechanical (?:engineer\w*|design\w*)\b/, '机械设计|SolidWorks|AutoCAD'],
  [/电气工程|电气设计|\belectrical (?:engineer\w*|design\w*)\b/, '电气设计|PLC|AutoCAD'],
  [/质量管理|质量工程|质检|品质工程|\bquality (?:engineering|engineer|control|management)\b/, '质量控制|质量管理|ISO 9001|六西格玛'],
  [/工艺工程|生产工程|制造工程|\b(?:process|manufacturing|production) engineer\w*\b/, '精益生产|工艺优化|MES'],
  [/公共服务|政务|公共政策|\b(?:public (?:service|policy|affairs)|government affairs)\b/],
];

const text = value => typeof value === 'string' ? value.trim() : '';
const normalize = value => text(value).normalize('NFKC').toLowerCase().replace(/\s+/g, ' ');
const language = (label, en) => en ? (label === 'A/B 测试' ? 'A/B testing' : localeResume[label] || label) : label;
const generic = /^(?:英语|普通话|日语|商务英语|团队管理|沟通能力|问题解决|跨部门协作|时间管理|Microsoft Office|Word|Excel|PowerPoint|Outlook)$/;
const negative = /(?:不熟悉|不擅长|未使用|未接触|未掌握|没有|缺乏|暂无|不会|无需|不要求|不需要|尚未|\b(?:no|never|not|without|lack of)\b)[^，。；.,;!?\n]*/gi;
const languages = [/\bjava\b/, /\bjavascript\b/, /\bpython\b/, /\bc\+\+/, /\bc#/, /\bgolang\b/, /\brust\b/, /\btypescript\b/];
const programming = /开发|工程师|程序员|\b(?:engineer\w*|developer\w*|programmer\w*|swe)\b/;
const broadTerms = [
  /工程师|\bengineers?\b/, /开发|\bdevelopers?\b/, /设计师|\bdesigners?\b/, /分析师|\banalysts?\b/,
  /软件|\bsoftware\b/, /产品|\bproduct\b/, /数据|\bdata\b/, /市场|\bmarketing\b/,
];

function literal(value) {
  const escaped = value.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&').replace(/ /g,'[ -]');
  return (/^[a-z0-9]/i.test(value) ? '\\b' : '') + escaped + (/[a-z0-9]$/i.test(value) ? '\\b' : '');
}

// Compile a small expression once per resume, not for each vacancy. Include
// exact titles for specialties that aren't in the bilingual list.
function rolePattern(values) {
  const parts = directions.filter(([re]) => values.some(value => re.test(value))).map(([re]) => re.source);
  for (const value of values) {
    if (value.length < 2 || value.length > 100 || !/[a-z\u3400-\u9fff]/.test(value)) continue;
    if (/^(?:实习生?|员工|经理|专员|助理|主管|总监|负责人|不限|其他|intern|assistant|specialist|manager|director|any|other)$/.test(value)) continue;
    parts.push(literal(value));
  }
  return parts.length ? new RegExp(parts.join('|')) : null;
}

// A request for e.g. a Java backend job must not match every backend vacancy.
// Allow a post to mention the language in its description instead of its title.
function goalPattern(target) {
  const broad = broadTerms.find(re => target.match(re)?.[0] === target);
  if (broad) return broad;
  const stack = languages.filter(re => re.test(target));
  if (!stack.length) return rolePattern([target]);
  const area = directions.find(([re]) => re.test(target));
  const title = area ? area[0] : programming.test(target) ? programming : rolePattern([target]);
  return {test: (name, detail) => title?.test(name) && stack.some(re => re.test(name) || re.test(detail))};
}

function collectResumeEvidence(doc) {
  const rows = key => Array.isArray(doc?.groups?.[key]) ? doc.groups[key] : [];
  const positions = [...rows('experience'), ...rows('projects')].map(row => normalize(row?.position)).filter(Boolean);
  const source = ['skills','experience','projects','summary','certificates','achievements']
    .flatMap(rows).map(row => text(row?.position) + '\n' + text(row?.details)).join('\n').replace(negative, ' ');
  // Use the same curated terms as the resume editor. Do not match personal
  // details, file text awaiting review, employers, schools, dates or addresses.
  const skills = resumeKeywords(source, '').missing;
  const related = [];
  for (const [re, terms] of directions) {
    if (!terms) continue;
    const evidence = terms.split('|').filter(term => skills.includes(term));
    if (evidence.length >= 2) related.push({re, evidence});
  }
  const terms = skills.filter(key => !generic.test(key)).flatMap(key => [key,language(key,true)]);
  const trigger = terms.length ? new RegExp(terms.map(term => literal(normalize(term))).join('|')) : null;
  return { previous: rolePattern(positions.slice(0, 10)), skills, related, trigger };
}

export function makeQuickMatcher(doc, prefs = {}, english = false) {
  const t = (zh, en) => english ? en : zh;
  const list = terms => terms.slice(0, 3).map(key => language(key, english)).join(english ? ', ' : '、');
  const requested = normalize(prefs.role);
  const target = requested || normalize(doc?.contact?.target);
  const intended = goalPattern(target);
  const {previous, skills, related, trigger} = collectResumeEvidence(doc);
  const city = text(prefs.city);
  const mode = text(prefs.mode);
  const locations = new Map();
  const titleCaution = t('仅按职位名称匹配，具体要求请到官网核对。','Based on the title only. Check the full posting.');
  return job => {
    const title = normalize(job?.title);
    const description = text(job?.description).slice(0, 20000).replace(/<[^<>]*>/g,'\n').trim();
    const titleOnly = !description || normalize(description) === title || /^(?:n\/a|无|暂无|-+)$/i.test(description);
    const detail = titleOnly ? '' : normalize(description.replace(negative, ' '));
    const desired = !!intended?.test(title, detail);
    const prior = !!previous?.test(title);
    const suggest = !target && related.find(item => item.re.test(title));
    const location = text(job?.location);
    if (city && !locations.has(location)) locations.set(location, !!location && matchesJob({location, title:''}, {city}));
    const cityOK = !city || locations.get(location);
    const modeOK = !mode || mode === job?.mode;
    const reasons = [], gaps = [];
    if (desired) reasons.push(t('与目标职位方向一致','Matches your target role'));
    if (prior) reasons.push(t('与过往岗位相关','Related to a previous role'));
    if (requested && !desired) gaps.push(t('暂未匹配到目标岗位','No clear match for your target role.'));
    if (!cityOK) gaps.push(location ? t('工作地点与期望城市不符','Location differs from your preferred city.') : t('工作地点未注明','Location not specified.'));
    if (!modeOK) gaps.push(job?.mode ? t('办公方式与偏好不符','Work arrangement differs from your preference.') : t('办公方式未注明','Work arrangement not specified.'));

    let overlap = [];
    // Most snapshot rows have only a title. Avoid running the full keyword
    // extractor on every unrelated row in the shared catalog.
    if (detail || desired || prior || suggest || trigger?.test(title)) {
      const terms = resumeKeywords(titleOnly ? title : title + '\n' + detail, '').missing;
      overlap = terms.filter(term => skills.includes(term));
      if (overlap.length) reasons.push(t('简历与职位均提到 ','Both mention ') + list(overlap));
      const check = terms.filter(term => !skills.includes(term) && !generic.test(term) && !(
        /[\u3400-\u9fff]/.test(term) && directions.some(([re]) => re.test(normalize(term)) && re.test(title))
      ));
      if (check.length && !titleOnly) gaps.push(t('职位提到，简历未注明 · ','Not listed on your resume · ') + list(check));
      if (/(?:\d{1,2}\+?\s*(?:years?|yrs?)\b.{0,28}experience|\d{1,2}\s*年.{0,14}经验)/i.test(detail)) {
        gaps.push(t('请核对相关工作经验年限','Check how many years of relevant experience the role calls for.'));
      }
    }
    if (suggest && !overlap.length && !prior) reasons.push(t('该方向常用技能 · ','Skills common in this field · ') + list(suggest.evidence));
    if (titleOnly) gaps.push(titleCaution);
    if (city && cityOK) reasons.push(t('符合期望城市','Matches your preferred city'));
    if (mode && modeOK) reasons.push(t('符合办公偏好','Matches your preferred work arrangement'));
    const direct = overlap.filter(term => !generic.test(term)).length;
    const evidence = requested ? desired : desired || prior || suggest || direct >= 2;
    const eligible = Boolean(title && cityOK && modeOK && evidence);
    const weight = (desired ? 60 : 0) + (prior ? 22 : 0) + (suggest ? 10 : 0) + Math.min(24, 8 * direct);
    return {score:eligible ? Math.min(100, weight) : 0, reasons, gaps, eligible, titleOnly};
  };
}

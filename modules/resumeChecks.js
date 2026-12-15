import { resumeData } from './resumeData.js';

// Local heuristics. The two scores are fractions of applicable checks passed,
// never an estimate of interview odds or a score returned by a recruiting site.
function report(checks) {
  const score=checks.length?Math.round(100*checks.filter(c=>c.pass).length/checks.length):0;
  return {score,checks};
}
function check(label,section,ok,yes,no) {
  return {label,section,pass:Boolean(ok),detail:ok?yes:no};
}
const compact=s=>s.replace(/\s+/gu,'');
const norm=s=>s.normalize('NFKC').toLowerCase().replace(/\s+/gu,' ').trim();
const invalidChar=/[\p{Co}\p{Cs}\uFFFD\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B\u202A-\u202E\u2066-\u2069]/u;
const placeholder=/待填写|待补充|请填写|此处填写|你的姓名|某某公司|\b(?:your name|insert here|lorem ipsum|tbd|todo)\b|(?:^|[^a-z])(?:x{3,}(?![a-z])|x{1,2}\s*%)|[\[【](?:姓名|数字|个人行动|可核实结果|填写.{0,15}|company|number|result|metric)[】\]]/i;
const action=/分析|梳理|跟进|制定|执行|规划|设计|建设|搭建|管理|整理|调研|撰写|核对|编制|实施|开发|实现|维护|协调|协助|组织|制作|提供|交付|推进|优化|改进|培训|带领|解决|编写|主导|审核|测试|带教|参与|研究|完成|调试|运营|处理|支持|生产|验收|验证|监测|策划|引入|谈判|拓展|建立|编译|修复|研发|教授|\b(?:analy[sz](?:e|ed)|built|build|manage[sd]?|design(?:ed)?|creat(?:e|ed)|improve[sd]?|maintain(?:ed)?|coordinat(?:e|ed)|deliver(?:ed)?|develop(?:ed)?|led|lead|implement(?:ed)?|assist(?:ed)?|support(?:ed)?|organize[sd]?|test(?:ed)?|research(?:ed)?|train(?:ed)?|conduct(?:ed)?|clos(?:e|ed)|streamlin(?:e|ed)|optimi[sz](?:e|ed)|collaborat(?:e|ed)|review(?:ed)?|resolv(?:e|ed)|launch(?:ed)?|deploy(?:ed)?|automat(?:e|ed)|reduc(?:e|ed)|increas(?:e|ed)|sav(?:e|ed)|oversaw|wrote|taught|prepared|produced|negotiated|mapped|identified|processed|sold|handled)\b/i;
const metric=/\d[\d,.]{0,16}\s*(?:%|万|亿|元|条|份|场|笔|单|位|人|件|台|家|所|项|个|次|小时|分钟|工时|倍|页|天|名|支|门|(?:[km]\s*)?(?:users?|clients?|customers?|orders?|requests?|reports?|contracts?|tickets?|projects?|hours?|minutes?|days?|weeks?|people|teams?|students?|employees?|records?|accounts?|units?|events?|sites?)\b)|[$￥€£]\s*\d/i;
const output=/通过.{0,10}验收|交付|上线|发布|获奖|获得|被.{0,12}采用|落地|投产|报告|看板|手册|清单|文档|报表|原型|获批|签约|解决了|复用|专利|论文|课件|成果展示|\b(?:adopted|released|deployed|launched|shipped|published|awarded|won|signed|delivered|resolved|dashboard|report|guide|checklist|manual|prototype|patent|presentation|handbook|deliverable|toolkit|proposal|publication)s?\b/i;

function contactReadable({email,phone}) {
  const e=email.trim(), t=phone.normalize('NFKC').trim();
  const digits=t.replace(/(?:ext\.?|转)\s*\d+$/i,'').replace(/\D/g,'').length;
  const phoneOK=/^\+?[\d\s().\-]+(?:(?:ext\.?|转)\s*\d+)?$/i.test(t)&&digits>=7&&digits<=15;
  const mailOK=/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/u.test(e);
  return !!(t||e)&&(!t||phoneOK)&&(!e||mailOK);
}
function datesReadable(row) {
  // An imported entry may have the timeline in its free-text description.
  const value=(row.dates.trim()||row.details).normalize('NFKC');
  if(!/(?:19|20|21)\d{2}(?!\d)/.test(value))return false;
  if(!row.dates.trim())return true;
  const dates=[...value.matchAll(/(?:^|[^\d])((?:19|20|21)\d{2})(?!\d)(?:[年.\/-](\d{1,2})(?!\d))?/g)];
  if(dates.some(m=>m[2]&&(+m[2]>12||+m[2]===0)))return false;
  if(dates.length!==2)return true;
  const [[,y1,m1],[,y2,m2]]=dates;
  return y2>y1||(y2===y1&&(!m1||!m2||+m2>=+m1));
}
function pageText(pages) {
  // The layout emits each text run once in export order. Preserve explicit
  // separation between title/date or contact fields sharing a baseline.
  return pages.map(page=>{
    const lines=[];
    let y;
    for(const op of page){
      if(op.type!=='text'||!op.text)continue;
      if(lines.length&&op.y===y)lines[lines.length-1]+='\t'+op.text;
      else lines.push(op.text);
      y=op.y;
    }
    return lines.join('\n');
  }).join('\n\n').trim();
}

// Curated skill names only. Do not turn arbitrary words (including personal
// attributes, company names or contact details) in a pasted JD into criteria.
const skills=[
  'Excel','PowerPoint|PPT','Word|Microsoft Word','Microsoft Office|MS Office','Outlook',
  'Power BI|PowerBI','Tableau','SQL','MySQL','PostgreSQL|Postgres','NoSQL','Oracle','Python','Java',
  'JavaScript|JS','TypeScript','Node.js|NodeJS','C++','C#','Golang','Rust','React','Vue|Vue.js',
  'Spring Boot|SpringBoot','Flask','Django','Git','Linux','HTML','CSS','Docker','Kubernetes|K8s',
  'AWS|Amazon Web Services','Azure','GCP|Google Cloud','Spark','Hadoop','Kafka','Redis','MongoDB','ETL',
  'MATLAB','SAS','SPSS','VBA','RPA','Figma','Sketch','Photoshop','Illustrator','InDesign','Premiere Pro',
  'After Effects','Blender','AutoCAD','SolidWorks','Revit','BIM','PLC','ERP','SAP','CRM','Salesforce',
  'Jira','MES','ISO 9001|ISO9001','GMP','PMP','CPA','CFA','GA4|Google Analytics','SEO','SEM','Scrum',
  'Agile|敏捷开发','CI/CD','REST API|RESTful API','GraphQL','TensorFlow','PyTorch',
  'LLM|大语言模型|大模型|large language model','数据分析|data analysis|data analytics',
  '数据可视化|data visualization|data visualisation','数据建模|data modeling|data modelling','数据清洗|data cleaning',
  '机器学习|machine learning','深度学习|deep learning','自然语言处理|natural language processing|NLP',
  '计算机视觉|computer vision','人工智能|artificial intelligence|AI','网络安全|cybersecurity',
  '自动化测试|test automation|automated testing','软件测试|software testing','嵌入式|embedded systems',
  '云计算|cloud computing','需求分析|requirements analysis','项目管理|project management',
  '项目协调|project coordination','时间管理|time management','行政管理|office administration','公文写作',
  '档案管理|records management','产品管理|product management','用户研究|user research','用户体验|user experience|UX',
  '交互设计|interaction design','市场调研|market research','A/B 测试|A/B测试|A/B testing','数字营销|digital marketing',
  '内容营销|content marketing','新媒体运营','社交媒体|social media','跨境电商','客户服务|customer service',
  '客户关系管理|customer relationship management','客户开发|business development','客户成功|customer success',
  '供应链|supply chain','供应商管理|supplier management|vendor management','采购|procurement|purchasing',
  '物流管理|logistics management','库存管理|inventory management','成本控制|cost control','合同管理|contract management',
  '商务谈判|business negotiation','质量管理|quality management','质量控制|quality control','质量保证|quality assurance',
  '工艺优化|process optimization','精益生产|lean manufacturing','机械设计|mechanical design',
  '电气设计|electrical design','设备维护|equipment maintenance','六西格玛|six sigma','财务分析|financial analysis',
  '财务报表|financial statements','预算管理|budget management|budgeting','会计|accounting','审计|audit|auditing',
  '风险管理|risk management','内部控制|internal controls','合规|compliance','人力资源|human resources',
  '人才招聘|招聘管理|招聘渠道|招聘专员|招聘流程|招聘经理|recruitment|recruiting','绩效管理|performance management',
  '员工关系|employee relations','薪酬福利|compensation and benefits','团队管理|team management',
  '跨部门协作|跨部门沟通|cross-functional collaboration','沟通能力|communication skills','客户沟通|client communication',
  '问题解决|problem solving','商务英语|business English','文案策划|copywriting','合同审核|contract review',
  '现金流|cash flow','英语|英文|English','普通话|Mandarin','日语|Japanese',
];
function matcher(alias){
  const term=norm(alias);
  if(/[\u3400-\u9fff]/.test(term))return s=>s.includes(term);
  const escaped=term.replace(/[.*+?^$(){}|[\]\\]/g,'\\$&').replace(/ /g,'[ -]');
  const start=term==='js'?'(?:^|[^a-z0-9_.])':'(?:^|[^a-z0-9_])';
  const pattern=new RegExp(start+escaped+'(?![a-z0-9_])');
  return s=>pattern.test(s);
}
const terms=skills.map(group=>{
  const aliases=group.split('|');
  return {label:aliases[0],matches:aliases.map(matcher)};
});
function keywords(jobText,rows) {
  const matched=[],missing=[],jd=norm(jobText.slice(0,20000));
  if(jd){
    const evidence=norm(rows.map(r=>r.position+' '+r.details).join('\n'));
    for(const {label,matches} of terms){
      if(matches.some(fn=>fn(jd))){
        (matches.some(fn=>fn(evidence))?matched:missing).push(label);
      }
    }
  }
  return {matched,missing};
}

export function resumeKeywords(jd,description){
  return keywords(jd,[{position:'',details:description}]);
}

export function resumeChecks(doc,pages=[],jobText=''){
  const source=resumeData.normalize(doc||{});
  const c=source.contact;
  const rows=source.order.flatMap(section=>source.groups[section].map((r,i)=>({...r,section,index:i+1})).filter(resumeData.hasEntry));
  const location=r=>resumeData.sections[r.section][0]+(source.groups[r.section].length>1?'第 '+r.index+' 条':'');
  const {matched,missing}=keywords(String(jobText||''),rows);
  const active=resumeData.populated(source);
  // Never include the sample preview or the hidden raw text in the report.
  const plainText=active?pageText(pages||[]):'';
  const model=resumeData.model(source);
  const expected=[model.name,model.target,...model.contacts,...model.sections.flatMap(s=>
    [s.title,...s.items.flatMap(r=>[r.heading,r.meta,r.details])])].join('\n');
  const diagnosis=[],ats=[];
  const name=c.name.trim(),target=c.target.trim();
  const sections=rows.length>0;
  const history=rows.filter(r=>r.section==='experience'||r.section==='projects');
  const examples=history.length?history:rows.filter(r=>['education','achievements'].includes(r.section));
  const first=examples[0]?.section||'projects';
  const unfinishedContact=Object.values(c).some(v=>placeholder.test(v));
  const unfinished=rows.find(r=>placeholder.test([r.org,r.position,r.dates,r.details].join('\n')));
  diagnosis.push(
    check('目标岗位','contact',target&&!placeholder.test(target),'已标明求职目标。','在基本信息中写出要申请的具体岗位。'),
    check('姓名与联系方式','contact',name&&!placeholder.test(name)&&contactReadable(c),'已填写姓名和格式可读的联系方式。','填写姓名及可用的邮箱或电话，检查已填地址和号码的格式。'),
    check('经历与项目',first,examples.some(r=>r.details.trim()),'已填写工作、项目、课程或成果说明。','可以从一次实习、课程项目或实际任务写起，说明自己做了什么。')
  );
  if(active){
    diagnosis.push(check('占位文字',unfinishedContact?'contact':unfinished?.section||'summary',!unfinishedContact&&!unfinished,
      '未发现常见的待填写标记。','请核对'+(unfinishedContact?'基本信息':unfinished?location(unfinished):'已填内容')+'，替换或删去示例和待填标记。'));
  }
  if(history.length){
    const thin=history.find(r=>{
      const length=compact(r.details).length;
      return length<6||(!r.org.trim()&&!r.position.trim()&&length<15);
    });
    diagnosis.push(check('经历背景',thin?.section||first,!thin,'每段工作或项目都有描述。',thin?location(thin)+'缺少背景或说明，补上项目、单位或职位，以及你承担的任务。':''));
  }
  if(examples.some(r=>r.details.trim())){
    const body=examples.map(r=>r.details).join('\n').normalize('NFKC');
    const numbered=metric.test(body);
    const shout=examples.find(r=>{
      // Isolated acronyms and the separate technical skills section do not count.
      const words=r.details.match(/[a-z]{4,}/gi)||[];
      return words.length>=12&&words.every(w=>w===w.toUpperCase());
    });
    if(shout)diagnosis.push(check('英文大小写',shout.section,false,'',
      location(shout)+'的英文描述全部大写。建议使用常规句式，保留正式缩写的大小写。'));
    diagnosis.push(
      check('个人行动',first,action.test(body),'说明中包含行动词，请核对是否准确体现了个人贡献。','用具体动作说明本人如何推进任务，如「梳理流程」或「分析反馈」。'),
      check('结果与交付',first,numbered||output.test(body),numbered?'发现带单位的数量或指标，请确认统计范围和时间。':'发现成果或交付物线索，请确认与本人贡献的关系。',
        '补充可核实的结果，如交付的清单或被采用的建议。没有可靠数据时不用写数字。')
    );
  }
  if(sections){
    const seen=new Set();
    const duplicate=rows.find(r=>r.details.split(/\r?\n/).some(line=>{
      const key=norm(line).replace(/^[•*·-]\s*/,'');
      if(key.length<15)return false;
      if(seen.has(key))return true;
      seen.add(key);
      return false;
    }));
    const long=rows.find(r=>r.details.split(/[\n。！？!?]|\.\s+/).some(line=>
      (line.match(/\p{Script=Han}/gu)||[]).length>120||line.trim().split(/\s+/).length>85));
    diagnosis.push(
      check('句段长度',long?.section||'summary',!long,'未发现特别长的连续文字。',long?location(long)+'有较长的句段。把任务、行动和结果按要点分行。':''),
      check('重复表述',duplicate?.section||'experience',!duplicate,'未发现整行重复的长句。',duplicate?location(duplicate)+'与前文有重复长句，建议保留一次或写出不同贡献。':'')
    );
  }

  const timeline=rows.filter(r=>r.section==='experience'||r.section==='education'||r.dates.trim());
  const invalid=timeline.find(r=>!datesReadable(r));
  const broken=rows.find(r=>invalidChar.test([r.org,r.position,r.dates,r.details].join(' ')));
  const textOK=plainText&&compact(expected)===compact(plainText);
  const lines=new Set(plainText.split('\n'));
  ats.push(
    check('联系方式','contact',contactReadable(c),'邮箱或电话字段格式可读。','把邮箱或联系电话单独填入基本信息，检查区号和拼写。'),
    check('标准栏目',rows[0]?.section||'experience',sections&&model.sections.every(s=>lines.has(s.title)),
      '预览中的栏目有清晰文字标题。','请把简历原文整理到对应的编辑栏目，核对预览中的栏目标题。'),
    check('文字与顺序',rows[0]?.section||'contact',textOK,'按版面顺序提取的文字与编辑内容一致，忽略空格和换行。','模拟提取未获得完整内容。请核对纯文本预览与编辑区，尤其是分栏顺序。')
  );
  if(plainText){
    ats.push(check('异常字符',broken?.section||'contact',!invalidChar.test(plainText),'未发现常见乱码、私用区字形或异常控制字符。','发现乱码或特殊控制字符。请将图标换成文字，重新输入损坏的内容。'));
  }
  if(timeline.length){
    ats.push(check('时间信息',invalid?.section||timeline[0].section,!invalid,'已识别年份，未发现明显倒序的起止年月。',invalid?location(invalid)+'的时间需要核对。可用「2023.07 – 至今」或真实就读年份。':''));
  }
  return {diagnosis:report(diagnosis),ats:report(ats),matched,missing,plainText};
}

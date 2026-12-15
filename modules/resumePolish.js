// Conservative, deterministic copy editing. No inferred skills, metrics or seniority.
// Only rewrite known phrases. Protect quotations, contact details and links verbatim.
const literal = /(?:https?:\/\/|www\.)[^\s，。；、！？“”《》]+|[\w.%+-]{1,100}@[\w.-]+\.[a-z]{2,}|《[^》\n]*》|“[^”\n]*”|「[^」\n]*」|"[^"\n]*"|\x60[^\x60\n]*\x60/gi;
const marker = /^([ \t]*)([•●▪◦◆·‣]|[-–—*](?=\s)|(?:\(?\d{1,3}[.)、]|[一二三四五六七八九十]+[、.])(?!\d))?[ \t]*/;
const cnStart = /^(?:本人|我)(?=主要负责|主要参与|主要协助|整理|汇总|处理|分析|清洗|维护|负责|参与|协助|协同|配合|领导|带领|组织|管理|运营|搭建|跟进|设计|使用|运用|通过|熟悉|具备|拥有|擅长|具有|有\d|在职期间)/;
const enStart = /^(?:I (?:have )?)(?=(?:assisted|helped|supported|contributed|participated|worked|collaborated|developed|built|created|implemented|designed|prepared|managed|led|planned|coordinated|maintained|delivered|organized|organised|wrote|reviewed|tracked|conducted|analy[sz]ed|tested|trained|processed|updated|improved|automated|achieved|reduced|increased|used|partnered|oversaw|handled|monitored|provided|performed|produced|reported|completed|translated|negotiated|evaluated|facilitated|researched|resolved)\b)/;
const capitalize=s=>s.charAt(0).toUpperCase()+s.slice(1);
const sentenceBreak=/([。！？；]|[!?;](?=\s|$)|\.(?=\s+[A-Z]))[ \t]*/g;

function editClause(s,short) {
  s=s.replace(/^(?:本人|我)(?:在(?:这段工作|工作|任职)中[，, ]*)?主要是?(?=负责|协助|参与)/,'主要')
    .replace(/^(?:我|本人)?(主要)?(?:是)?(?:做|从事)(?:一些)?(销售|运营|采购|开发|文案|行政|财务|人力资源|测试|数据分析)(?:方面)?(?:的)?工作(?=[，。；、！？,;.\s]|$)/,'$1从事$2工作')
    .replace(/^(?:本人|我)曾经?(?=负责|协助|参与|主导|从事)/,'曾')
      .replace(cnStart,'')
    .replace(/^(管理|跟进|组织|协同|设计|部署|编写|开发|搭建|整理|优化|维护|完成|实施)了(?=.{2})/,'$1')
    .replace(/^主要(?:的)?(?:工作内容|职责|工作)(?:是|包括|为)[：: ]*(?=[一-龥a-zA-Z0-9])/,'')
    .replace(/^负责的(?:日常)?工作(?:内容)?(?:包括|是|为)[：: ]*(?=[一-龥a-zA-Z0-9])/,'负责')
    .replace(/^(主要)?负责(?:的)?是(?=.{2})/,'$1负责')
    .replace(/^(?:本人|我)?(?:具有|拥有)(?=.{0,12}年.{0,20}经验)/,'具备')
    .replace(/^(?:I (?:was|am) )responsible for\b/i,'Responsible for')
    .replace(/^(?:I (?:was|am) )in charge of\b/i,'In charge of')
    .replace(/^(?:My (?:main |key )?(?:responsibilities|duties) (?:include|included|were)|I (?:was|am) tasked with)\s+/i,'Responsible for ')
    .replace(/^I (?:was|am) involved in /i,'Involved in ')
    .replace(/^I (?:was|am) part of /i,'Part of ')
    .replace(/^I have experience (in|with) /,'Experienced $1 ')
    .replace(/^I (?:have |had )(?=\d+\+? years? (?:of )?experience\b)/,'');
  if(enStart.test(s))s=capitalize(s.replace(enStart,''));
  s=s.replace(/(^|负责|配合|协助|参与|曾|我|本人|[，；。])对([^\s。；！？、，：,.]{1,24}?)进行(?:了)?(整理|分析|审核|优化|维护|核对|清洗|测试|汇总|梳理|分类|跟踪|监控|调研|评估|复盘)(?:工作)?(?=[，。；、！？,;.\s]|$)/g,'$1$3$2')
    .replace(/(负责|协助|配合|参与)(?:与|和|跟)([^\s。；！？、，：,.]{1,24}?)进行(沟通|协调|对接|协作|合作|谈判|讨论)/g,'$1与$2$3')
    .replace(/(负责|协助|配合|参与)(?:和|跟)(客户|团队|同事|供应商|业务部门|产品经理)(沟通|协调|对接|协作|合作|谈判|讨论)/g,'$1与$2$3')
    .replace(/(负责|协助|参与|配合|主导)进行(?=数据分析|数据清洗|需求调研|用户访谈|客户回访|系统测试|项目管理|市场调研|产品设计|流程优化|质量检查|业务分析|报表编制)/g,'$1')
    .replace(/(负责|协助|参与|配合)了(?=.{2})/g,'$1')
    .replace(/(数据分析|数据清洗|数据整理|报表编制|需求调研|用户访谈|客户回访|系统测试|项目管理|市场调研|流程优化|质量检查|客户服务|系统维护|文档整理|平台运营|日常运营|日常管理)(?:的)?(?:相关)?工作(?=[，。；、！？,;.\s]|$)/g,'$1')
    .replace(/数据分析[和与]数据清洗/g,'数据分析与清洗')
    .replace(/(使用|利用|运用)([A-Za-z0-9 \t.+#/&-]{1,45})进行(数据分析与清洗|数据分析|数据清洗|报表编制|数据整理)(?=[，。；、！？,;.\s]|$)/g,(_,v,tool,task)=>
      v+' '+tool.trim()+' '+({'数据分析':'分析数据','数据清洗':'清洗数据','报表编制':'编制报表','数据整理':'整理数据','数据分析与清洗':'分析并清洗数据'})[task])
    .replace(/(负责|协助|参与|配合|帮助)去(?=整理|完成|处理|核对|分析|撰写|跟进|协调|编写|评估|对接|实施|安排|维护)/g,'$1')
    .replace(/(帮助|协助)(团队|同事|经理|客户)去(?=完成|整理|分析|跟进|处理|对接)/g,'$1$2')
    .replace(/(沟通|整理|管理|运营|维护|审核|开发|分析|跟进|测试|优化)方面的工作(?=[，。；、！？,;.\s]|$)/g,'$1')
    .replace(/\b([Hh]elped) to (?=[a-z])/g,'$1 ')
    .replace(/\b([Ww])orked together with\b/g,'$1orked with')
    .replace(/\b([Uu])tili[sz]ed\b/g,'$1sed')
    .replace(/\b[Cc]onducted an analysis of\b/g,v=>v.startsWith('C')?'Analyzed':'analyzed')
    .replace(/\b[Pp]rovided assistance to\b/g,v=>v.startsWith('P')?'Assisted':'assisted')
    .replace(/\b[Aa]ssisted in the preparation of\b/g,v=>v.startsWith('A')?'Assisted in preparing':'assisted in preparing');
  s=s.replace(cnStart,'');
  if(short) {
    s=s.replace(/^(?:在)?日常工作中[，, ]*(?=负责|协助|参与)/g,'')
      .replace(/(整理|收集|核对|分析|处理)(?:相关的|有关的)(?=数据|信息|报表|文档|资料|文件|记录|需求)/g,'$1')
      .replace(/(负责|协助|参与|配合)(?:日常的|日常性)(?=.{2})/g,'$1日常')
      .replace(/^在此期间[，, ]*(?=负责|协助|参与)/g,'')
      .replace(/(团队|部门|同事|客户)一起共同/g,'$1共同')
      .replace(/\bin order to\b/g,'to')
      .replace(/\bon a (daily|weekly|monthly|quarterly|yearly) basis\b/g,'$1')
      .replace(/\bfor the purpose of\b/g,'for')
      .replace(/\ba total of (?=\d)/g,'');
  }
  return s;
}

function editLine(line,mode,notes){
  if(!line.trim())return line;
  const [prefix,indent,sign]=line.match(marker);
  if(!line.slice(prefix.length).trim())return line;
  // Work on the surrounding prose without splitting URLs at query strings or titles at periods.
  const protectedText=[];
  if(line.includes('\uE000'))return line;
  const token='\uE000';
  const masked=line.slice(prefix.length).trimEnd().replace(literal,m=>token+(protectedText.push(m)-1)+token);
  const restore=s=>s.replace(new RegExp(token+'(\\d+)'+token,'g'),(_,i)=>protectedText[Number(i)]);
  const parts=[];
  let start=0;
  for(const match of masked.matchAll(sentenceBreak)){
    if(match[1]==='.'&&/(?:\b[A-Z]|\b(?:Mr|Ms|Mrs|Dr|Prof|Sr|Jr|St|Inc|Ltd|Co|Corp|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)|\be\.g|\bi\.e)$/.test(masked.slice(Math.max(0,match.index-6),match.index)))continue;
    const end=match.index+match[0].length;
    parts.push(masked.slice(start,end));
    start=end;
  }
  if(start<masked.length)parts.push(masked.slice(start));
  const bullets=mode==='bullets';
  const result=parts.map((s,i)=>{
    const changed=editClause(s,mode==='concise');
    const revised=/[\p{L}\p{N}]/u.test(changed)?changed:s;
    if(s!==revised)notes.add(mode==='concise'?'精简重复措辞，保留原有职责和事实。':'调整口语和冗余表达，让具体行动更突出。');
    const value=restore(revised);
    if(!bullets)return value;
    const lead=i===0&&sign?prefix:indent+(sign&&/^[•●▪◦◆·‣–—*-]$/.test(sign)?sign:'•')+' ';
    return lead+value.trimEnd();
  });
  if(!bullets)return prefix+result.join('');
  if(!sign||parts.length>1)notes.add('按句分条，便于逐项核对经历和成果。');
  return result.join('\n');
}

export function resumePolish(text,mode='clear'){
  const source=typeof text==='string'?text:'';
  if(!source.trim())return {text:source,notes:['先填写一段经历或个人简介，再试试润色。']};
  const notes=new Set();
  const result=source.split(/\r\n?|\n/).map(line=>editLine(line,mode,notes)).join('\n');
  if(result===source||!notes.size)notes.add('没有发现可直接调整的措辞。可以补充具体行动、使用的工具和可核实的结果。');
  return {text:result,notes:[...notes]};
}

// Review aids, not a semantic guarantee. Compare multisets, so sentence reordering is allowed.
function tokens(s,pattern){
  return (s.match(pattern)||[]).sort().join('\n');
}
const quantities=/[+\-−$¥€£]?\d+(?:[.,:/-]\d+)*(?:\s?(?:%|‰|倍|万元|亿元|万美元|千元|名|人|家|个|份|单|项|台|套|款|笔|次|年|月|日|周|天|小时|分钟|秒|元|万|亿|千|[kKmMbB]\b|USD\b|CNY\b|RMB\b|hours?\b|days?\b|years?\b))?|[一二三四五六七八九十两百千万亿]{1,16}(?:倍|名|个|人|家|项|台|套|笔|次|年|月|日|周|天|小时|分钟|秒|元|万元|亿元)|\b(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{4}\b/gi;
const scope=[
  /协助|协同|配合|帮助|辅助|支持|\b(?:assist(?:ed|ing|ance)?|help(?:ed|ing)?|support(?:ed|ing)?)\b/gi,
  /参与|共同|\b(?:participat(?:e|ed|ing)|contribut(?:e|ed|ing)|involved|part of|co-led|collaborated)\b/gi,
  /负责|承担|\b(?:responsible|responsibilities|duties|tasked with|in charge of|owned|managed)\b/gi,
  /主导|带领|领导|牵头|统筹|主持|\b(?:led|headed|spearheaded|directed|oversaw)\b/gi,
  /独立|独自|全权|全程|全面|\b(?:independently|solely|single-handedly)\b/gi,
  /计划|预计|预期|拟定|有望|\b(?:planned|expected|targeted|projected|proposed)\b/gi,
  /尚未|未能|无法|没有|不曾|未(?=完成|达成|实现|通过|交付|上线|参与|承担)|\b(?:not|never|without|didn['’]t|couldn['’]t)\b/gi,
];
const trend=[
  /增长|增至|增加|提升|提高|上涨|上升|\b(?:grew|increas(?:e|ed)|boosted|raised|improved)\b/gi,
  /下降|降至|减少|降低|缩短|下跌|\b(?:fell|decreas(?:e|ed)|reduc(?:e|ed)|lowered|shortened)\b/gi,
];
const links=/(?:https?:\/\/|www\.)[^\s，。；、！？“”《》]+|[\w.%+-]{1,100}@[\w.-]+\.[a-z]{2,}/gi;
const skills=/\bC(?:\+\+|#)|\.NET\b|\b(?:[A-Z][A-Z0-9]{1,}|[A-Za-z]+\.[A-Za-z]+|Power BI|Excel|Java(?:Script)?|Python|Tableau|Oracle|React|Salesforce|Figma|Git|Docker|Kubernetes|[A-Z][a-z]+[A-Z]\w*)\b/g;

export function reviewRewrite(before,after){
  const a=String(before??'').normalize('NFKC'),b=String(after??'').normalize('NFKC');
  if(!b.trim())return a.trim()?['建议文本为空，请保留原文。']:[];
  if(a===b)return [];
  if(!a.trim())return ['原文为空，无法核实新增内容。'];
  const warnings=[];
  if(tokens(a,quantities)!==tokens(b,quantities))warnings.push('数字、日期或单位发生变化，请核对每项指标。');
  if(tokens(a,links)!==tokens(b,links))warnings.push('链接或邮箱发生变化，请核对联系方式。');
  if(scope.some(r=>(a.match(r)||[]).length!==(b.match(r)||[]).length))warnings.push('职责范围或完成状态可能有变化，请核实你的实际贡献。');
  if(trend.some(r=>(a.match(r)||[]).length!==(b.match(r)||[]).length))warnings.push('成果描述有变化，请核对指标的增减方向。');
  if(tokens(a,skills)!==tokens(b,skills))warnings.push('工具、缩写或专有名词出现变化，请确认无误。');
  if(a.length>45&&(b.length<a.length*.4||b.length>a.length*1.8))warnings.push('篇幅变化较大，请检查有无遗漏或额外内容。');
  return warnings;
}

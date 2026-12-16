import { resumePhrasing } from './resumePhrasing.js';
import { reviewRewrite } from './resumePolish.js';
import { resumeRelevance } from './resumeRelevance.js';

// Compare actual wording, not spaces, punctuation or generated bullet marks.
const words=text=>text.normalize('NFKC').replace(/[\s\p{P}•●▪◦◆‣]/gu,'');
const mark=/^([ \t]*(?:[•●▪◦◆‣]|[-–—*](?=\s))?[ \t]*)(.*?)([ \t]*)$/;
const sensitive=/https?:|www\.|@|[“”「」《》"«»]|(?:^|\s)(?:\d{4}[./年-]|\d{1,2}[.)、]\s*)|[一二三四五六七八九十]+[、.]/i;
const dependent=/^(?:其中|同时|此外|期间|分别|由此|随后|最终|首先|然后|其次|因此|从而|使得|这一|该|其|从|将|再|并|以及|后续|对此|为此|进而|累计|共计|截至|结果|同比|环比|通过以上|以上|(?:as a result|in turn|this|these|that|then|subsequently|after|before|also|thereby|resulting|first|next|finally|in addition|it|which|and|thus|leading to)\b)/i;
const tentative=/尚未|没有|未能|无法|不熟|未掌握|不具|不负责|希望|意向|目标是|预计|计划于|拟于|正在学习|\b(?:not|no|never|without|expected|aiming|hoping|learning|planned to|didn['’]t)\b/i;
// A dependent result must stay beside its action. Only move self-contained
// statements, never whole employers, dates or fragments of a wrapped line.
const action=/^(?:(?:我|本人)?(?:主要|日常|每[天周月年]|独立|定期|日均|每季度|直接|共同|全程|曾|另外)?(?:负责|担任|主导|协助|协同|配合|参与|承担|整理|处理|分析|推动|维护|清洗|制作|编制|撰写|跟进|跟踪|核对|审核|监测|监控|组织|管理|运营|搭建|协调|设计|开发|实施|验证|部署|使用|利用|运用|通过|完成|带领|解决|优化|建立|策划|编写|调研|支持|更新|执行|提供|接待|交付|构建|收集|拓展|汇总|对接|检查|规划|测试|培训|服务|挖掘|审查|为.{1,12}提供|与.{1,15}合作)|(?:I (?:was )?)?(?:responsible for|in charge of|worked|prepared|led|drove|taught|built|wrote|ran|sold|[a-z]{2,22}ed|manage|support|handle|coordinate|design|develop|analyze|prepare|process|provide|maintain|create|build|use|deliver)\b)/i;

function split(value){
  const rows=value.split(/\r?\n/);
  if(rows.length!==1||sensitive.test(value)||value.length>2400)return rows;
  // Split only complete independent sentences. A decimal, abbreviation,
  // quotation or URL must not create new actions.
  const pieces=value.split(/(?<=[。！？])\s*|(?<=[.!?])\s+(?=[A-Z])/u);
  if(pieces.length<2||pieces.length>12||pieces.some(line=>!standalone(line)))return rows;
  return pieces;
}
function standalone(line){
  const text=line.match(mark)?.[2]||'';
  return text.length>=5&&!sensitive.test(text)&&!tentative.test(text)&&!dependent.test(text)&&action.test(text)
    &&!/[，；：、,:;]$/.test(text)&&!/[。！？].|\.\s+[A-Z]/.test(text);
}

// A shared responsibility verb can govern an unordered list. Do not
// redistribute scope across verbs or reorder lists with any measurements.
function rankList(text,score){
  if(sensitive.test(text)||tentative.test(text))return text;
  const english=/^((?:I (?:was |am )?)?(?:[Rr]esponsible for|[Ii]n charge of|[Aa]ssisted with|[Hh]elped with|[Ww]orked on|[Cc]ontributed to) )([a-z ,]{5,128})(\.?)$/.exec(text);
  if(english){
    const fields=english[2].split(/(, (?:and )?| and )/);
    const tasks=fields.filter((_,i)=>i%2===0);
    // Keep the shared lead, tense and delimiters. Require every task to be
    // recognizable on its own, avoiding coordinated objects or time clauses.
    if(tasks.length<2||tasks.length>6||tasks.some(part=>!/^([a-z]+ ){1,4}[a-z]+$/.test(part)))return text;
    const parallel=tasks.every(part=>/^(?:analyzing data|generating (?:daily |monthly |weekly )?reports|communicating with (?:customers|clients)|providing customer (?:support|service)|entering data|visualizing data|cleaning data|researching the market)$/.test(part));
    if(!parallel&&tasks.some(part=>resumePhrasing('Responsible for '+part)==='Responsible for '+part))return text;
    return english[1]+rankFields(tasks,fields,score)+english[3];
  }
  // A later application may start from a previously edited version.
  // A parallel list of standalone actions can also be refocused safely.
  const m=/^((?:本人|我)?(?:主要)?(?:负责|参与|协助|承担))([^，。；：,.!?0-9]{5,110})([。.]?)$/.exec(text);
  if(m&&m[2].includes('并')){
    const fields=m[2].split(/([、并])/);
    const parts=fields.filter((_,i)=>!(i%2));
    if(parts.length<=6&&parts.every(s=>/^(?:(?:分析|整理|核对|制作|编制|撰写|调研|维护|清洗|筛选|审核|处理|设计|开发|测试|策划|回访|跟进|管理)[\u4e00-\u9fff]{2,10}|与[\u4e00-\u9fff]{2,8}(?:沟通|协调|协作))$/.test(s)&&!/[其该后前]|上述|结果|相关|参与|配合|负责/.test(s)))
      return m[1]+rankFields(parts,fields,score)+m[3];
    return text;
  }
  if(!m||!/[、和及与]/.test(m[2]))return text;
  const fields=m[2].split(/([、和及与])/);
  const parts=fields.filter((_,i)=>!(i%2));
  if(parts.length<2||parts.length>6||parts.some(s=>!/^.{2,20}(?:分析|制作|维护|核对|编制|统计|管理|整理|清洗|沟通|跟进|调研|协调|执行|策划|处理|对接|审核|设计|开发|测试|监控|运营|培训|回访|推广|优化|调度|跟踪|撰写|汇总|归档|录入|支持|招聘|检查|采购|谈判)$/.test(s)
    ||/协助|参与|负责|配合|独立|随后|以及|[的后前]|相关/.test(s)))return text;
  return m[1]+rankFields(parts,fields,score)+m[3];
}
function rankFields(parts,fields,score){
  const ranked=parts.map(s=>({s,weight:score(s).score})).sort((a,b)=>b.weight-a.weight);
  return fields.map((s,i)=>i%2?s:ranked[i/2].s).join('');
}

function statement(line,score,allowRanking){
  const match=line.match(mark);
  if(!match||!match[2])return {text:line,score:0,reasons:[]};
  const [,prefix,original,suffix]=match;
  const ranked=allowRanking?rankList(original,score):original;
  const edited=resumePhrasing(ranked);
  const wording=words(edited)!==words(ranked);
  const next=prefix+(wording?edited:ranked)+suffix;
  const safe=!reviewRewrite(line,next).length;
  return {...score(original),text:safe?next:line,rewrite:safe&&wording,move:safe&&ranked!==original};
}

function suggest(item,score){
  const {section,source}=item;
  const history=section==='experience'||section==='projects';
  if(!['experience','projects','achievements','summary'].includes(section)||!source.trim())return;
  const rows=history?split(source):source.split(/\r?\n/);
  const pieces=rows.map(row=>statement(row,score,history));
  const rewrite=pieces.some(p=>p.rewrite);
  const canMove=history&&rows.length>1&&rows.length<=40&&rows.every(standalone)
    &&new Set(rows.map(s=>s.match(mark)?.[1])).size===1;
  const order=canMove?pieces.slice().sort((a,b)=>b.score-a.score):pieces;
  const move=order.some((p,i)=>p!==pieces[i]||p.move);
  const bullets=source.split(/\r?\n/).length<rows.length;
  let text=order.map(p=>p.text).join('\n');
  if(bullets)text=order.map(p=>'• '+p.text.trim().replace(/^[•●▪◦◆‣]\s*/,'')).join('\n');
  if(!move&&!rewrite||text.length>30000||reviewRewrite(source,text).length||words(text)===words(source))text=source;
  const at=order.findIndex((p,i)=>p!==pieces[i]);
  const shift=at>=0&&text!==source?{from:pieces.indexOf(order[at])+1,to:at+1}:null;
  const best=shift?order[at]:order.reduce((a,b)=>a.score>=b.score?a:b);
  return {text,rewrite:text!==source&&rewrite,move:text!==source&&move,shift,reasons:best.reasons,weight:best.score};
}

function joinTerms(terms,en){
  if(terms.length<2)return terms[0];
  return terms.slice(0,-1).join(en?', ':'、')+(en?' and ':'和')+terms.at(-1);
}

// Compose a short optional profile from *positive, explicit* evidence only.
// Only exact CV words from one role make it into the generated line; the job
// and title are ranking inputs, never a source of credentials or job titles.
function profile(doc,items,score){
  if(doc.groups.summary.some(row=>row.details.trim()))return null;
  const candidates=[];
  for(const item of items){
    if(item.section!=='experience'||!item.row.position.trim())continue;
    const role=item.row.position.trim();
    if(role.length>50||sensitive.test(role)||tentative.test(role)||/[:：<>|]/.test(role))continue;
    const details=item.source;
    if(sensitive.test(details)||tentative.test(details)||details.length<14||/暂无|未|非本人|不含|无需|不涉及|自学|入门|了解|尚在|计划学习|接触过|不掌握|\b(?:basic|beginner|exposure|familiar|course|excluded|excluding)\b/i.test(details))continue;
    const {score:weight,reasons}=score(details);
    const en=!/[\u3400-\u9fff]/.test(details+role);
    const terms=reasons.filter(term=>details.includes(term)&&!role.toLowerCase().includes(term.toLowerCase())
      &&!/\d|[<>:]/.test(term)
      &&(/^[A-Z][A-Za-z+#.-]*(?: [A-Z][A-Za-z]*)*$/.test(term)&&/SQL|Excel|Tableau|Python|Java|CRM|SAP|Figma|Power BI|Jira|AWS|Git|HTML|CSS|React|Docker|Kubernetes|Salesforce|ERP|C\+\+|TypeScript|Vue|Linux|PHP|MySQL|Android|Swift|Oracle|Pandas/.test(term)
       ||/^(?:[\u3400-\u9fff]{2,10}(?:管理|调研|运营|推广|分析|开发|维护|交付|调度|培训|沟通|服务|优化|设计|协调|谈判|处理|核算|会计|营销|监控|采购|测试|制作|报表|看板|访谈)|数据可视化|机器学习|深度学习|自动化测试)$/u.test(term)
       ||/^(?:data analysis|data visualization|financial reporting|project management|customer service|customer support|market research|user research|risk management|sales reporting|inventory management|machine learning|software development|automation|recruitment|budgeting|forecasting)$/i.test(term)));
    if(weight<=0||terms.length<2)continue;
    const focus=terms.slice(0,3);
    const areas=focus.filter(t=>/[\u3400-\u9fff]/.test(t));
    const tools=focus.filter(t=>!areas.includes(t));
    const text=en?role+' with experience in '+joinTerms(focus,true)+'.':
      role+'，'+[areas.length&&'工作涉及'+joinTerms(areas,false),tools.length&&'相关工具包括 '+joinTerms(tools,true).replace(' and ',' 和 ')].filter(Boolean).join('，')+'。';
    candidates.push({text,item,weight,terms});
  }
  return candidates.sort((a,b)=>b.weight-a.weight)[0]||null;
}

export function resumeTailor(doc,items,title,description){
  const rank=resumeRelevance(title,description);
  const cache=new Map();
  const score=value=>{
    if(!cache.has(value))cache.set(value,rank(value));
    return cache.get(value);
  };
  return {suggestions:items.map(item=>suggest(item,score)),profile:profile(doc,items,score)};
}

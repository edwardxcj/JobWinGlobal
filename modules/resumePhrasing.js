import { resumePolish, reviewRewrite } from './resumePolish.js';

// Sentence-level copy editing, independent of any job description. Use only
// the writer's own actions, objects and results. Leave ambiguous prose alone.
const protectedText=/[\r\n<>@「」《》“”‘’"\x60]|https?:\/\/|www\.|[\uE000-\uF8FF]/i;
const uncertain=/未|没有|无法|并非|不(?:曾|会|可|能|负责|参与|承担|是|包括|熟悉)|预计|预期|打算|有望|拟将|计划(?:在|于|将|完成|推|实)|\b(?:not|never|without|unable|excluded|potentially|expected|intend(?:ed)?|planned|aimed|hope(?:d)?|proposed|projected|could|would|might|will|should|may)\b|n['’]t\b/i;

// Only these object/action pairs have an unambiguous verbal reading.
// Do not transpose arbitrary final characters, job titles, or qualifications.
const tasks=[
  [/^(供应商|客户|用户|潜在客户|重点客户|合作伙伴|新客户|经销商|渠道|业务部门|产品团队|研发团队)的?(沟通|协调|协作)$/,(_,who,v)=>'与'+who+v],
  [/^((?:新老|新|老|大|重点|潜在|存量|意向|海外)?(?:客户|用户|供应商|合作方|合作伙伴|渠道|经销商|候选人))的?(回访|跟进|维护|开发|拓展|对接|接待|拜访|管理|筛选|招募|邀约|联络)$/,reverse],
  [/^((?:销售|产品|业务|运营|交易|市场|用户|客户|订单|库存|财务|实验|活动|广告|渠道|投放|流量|生产|采购|平台|经营|门店|项目|人事|考勤)?数据|用户反馈|客户反馈|业务需求|客户需求|用户需求|需求|市场信息|竞品信息|样本|指标|关键指标)的?(收集|统计|整理|收集整理|汇总|清洗|处理|录入|提取|核对|分析|维护|监测|监控|跟踪|跟进|调研|梳理|评估|复盘|挖掘|比对|更新|导入|审核|校验|标注|查询)$/,reverse],
  [/^((?:销售|经营|日常|月度|周度|季度|年度|数据|业务|统计|财务|管理|运营|项目|分析|工作|测试|市场|调研|营销|培训|技术|产品|采购|会议|活动|客户|员工|合同|投标|入职)?(?:报表|报告|分析报告|周报|月报|日报|文档|文件|资料|档案|方案|凭证|记录|台账|纪要|材料|数据看板|看板|手册|明细|清单|计划|表格))的?(撰写|编写|编制|制作|汇编|汇总|整理|核对|更新|归档|审核|审查|分析|管理|维护|准备|报送|提交|发布|分发|收集|起草|编排|跟进|录入|搭建|设计|开发|生成)$/,reverse],
  [/^((?:销售|采购|客户|售后|生产|电商|线上|物流|日常|合同|服务|项目|产品|业务|系统|财务|报销|费用|付款|仓库|平台|供应商|用户|现场)?(?:咨询|投诉|反馈|问题|工单|需求|订单|进度|进展|合同|流程|款项|账单|发票|申请|凭证|异常|回款|交付|风险|库存|质量|预算|成本|对账单|进度表))的?(受理|处理|回复|解答|跟进|跟踪|审核|整理|汇总|记录|管理|协调|维护|分析|确认|核对|录入|监控|优化|控制|签订|起草|复核|审批|排查|解决|评估|梳理|更新|监督|整理归档)$/,reverse],
  [/^(客户关系|供应商关系|项目|团队|门店|社群|公众号|微信公众号|小程序|产品|平台|店铺|网站|系统|后台|数据库|软件|代码|接口|功能|页面|模块|应用|应用程序|前端页面|后端接口|测试用例|新媒体账号|账号|新媒体|营销活动|推广活动|线上活动|线下活动|活动|会议|课程|培训|面试|招聘|员工培训|新员工培训|文案|视频|短视频|内容|原型|海报|简历|渠道|广告)的?(运营|推广|设计|开发|搭建|维护|管理|测试|优化|更新|组织|执行|落地|协调|策划|发布|撰写|剪辑|制作|评估|迭代|部署|编写|安排|支持|筛选|投放|策划执行|实施|复盘|调研|跟进)$/,reverse],
  [/^(市场|竞品|行业|用户|客户)的?(调研|访谈|分析)$/,reverse],
];
function reverse(_,object,verb){
  return verb.replace('收集整理','收集并整理').replace('策划执行','策划并执行').replace('整理归档','整理并归档')+object;
}
function task(value){
  for(const [pattern,rewrite] of tasks){
    const m=pattern.exec(value);
    if(m)return rewrite(...m);
  }
  return '';
}

const joinActions=list=>list.length===1?list[0]:list.slice(0,-1).join('、')+'并'+list.at(-1);
const actionFirst=/^(?:分析|维护|跟进|处理|更新|收集|整理|制作|编写|核实|记录|编制|核对|回复|审核|清洗|开发|设计|管理|汇总|提交|测试|策划|运营)[\u4e00-\u9fff]{2,18}$/;
function duties(body){
  if(body.includes('并'))return '';
  const entries=body.split(/以及|和|与|、|及/);
  const actions=[];
  let shared=null,changed=false;
  for(const entry of entries){
    const result=task(entry);
    if(result){
      actions.push(result);changed=true;
      // Some lists share an object, e.g. “销售数据的收集、整理与分析”.
      const match=entry.match(/^(.+?)的?(收集|整理|汇总|分析|清洗|审核|维护|编写|开发|设计|策划|制作|撰写|管理|核对|录入|组织|运营|发布|跟踪|跟进|统计|处理)$/);
      shared=match?{object:match[1],verbs:[match[2]]}:null;
    }else if(shared&&entry&&task(shared.object+entry)===entry+shared.object){
      shared.verbs.push(entry);
      actions[actions.length-1]=joinActions(shared.verbs)+shared.object;
    }else if(actionFirst.test(entry)){
      actions.push(entry);shared=null;
    }else return '';
  }
  if(!changed)return '';
  return actions.some(a=>a.includes('并'))?actions.join('、'):joinActions(actions);
}

function duty(clause){
  const parts=clause.match(/^((?:主要|日常|每日|每天|每周|每月|定期|独立|曾|全程|全权|共同){0,2})(负责|协助|配合|协同|帮助|主导|牵头|进行|做)(.{2,100})$/);
  if(!parts)return clause;
  const [,lead,scope,rest]=parts;
  const party=/^(协助|配合|协同|帮助)$/.test(scope)?
    rest.match(/^(?:团队|同事|经理|部门|主管|领导|销售团队|财务部门|项目经理|运营团队)(?=.{2})/)?.[0]||'':'';
  const raw=rest.slice(party.length).replace(/^(?:去|做好|做|进行)/,'')
    .replace(/(?:方面的|的相关|相关的|相关|的)?工作$/,'');
  const direct=duties(raw);
  const frequency=direct?'':raw.match(/^(?:日常|每日|每天|每周|每月|定期)(?:的)?/)?.[0]||'';
  const verbs=direct||(frequency&&duties(raw.slice(frequency.length)));
  if(!verbs)return clause;
  const actor=/^(做|进行)$/.test(scope)?'':scope;
  if(scope==='主导'&&/^(管理|与)/.test(verbs))return clause;
  const time=frequency.replace(/的$/,'');
  if(time==='日常'&&verbs.startsWith('与'))return lead+actor+party+verbs.replace(/^(与.+?)(沟通|协调|协作)/,'$1日常$2');
  return lead+actor+party+time+verbs;
}

function chinese(text){
  let s=text.replace(/^(?:我|本人)?(?:在工作中|日常工作中|在职期间|在这份工作中|在该岗位上|在这个岗位上)[，,\s]*(?=我的|我?(?:主要|负责|协助|参与|配合))/,'')
    .replace(/^(?:我的|本人的|我平时的)?(?:日常工作内容|工作内容|工作|主要工作|主要职责|职责范围|岗位职责|工作职责|职责)(?:主要)?(?:是|有|包括|为|[：:])[：:，,\s]*(?=负责|参与|协助|配合|管理|整理|跟进|处理|分析)/,'')
    .replace(/^(?:我|本人)(?=主要|负责|协助|参与|配合|管理|整理|跟进|处理|使用|利用|编写|撰写|用|开发|优化|制作|协同|跟踪|独立|为|通过)/,'')
    .replace(/^主要是(?=负责|协助|参与|配合|做)/,'主要')
    .replace(/^(主要)?(负责|参与|协助|配合)(?:的)?(?:工作主要是|日常工作包括|工作内容为|工作主要包括|的内容是|的内容包括)[：: ]*/,'$1$2')
    .replace(/^(负责|协助|配合|参与)(?:进行)?(?:和|跟)(客户|用户|供应商|业务部门|研发团队|产品团队|同事)(?:的|进行)?(沟通|对接|协调|协作)(?:工作)?(?=[，。；、和及]|$)/,'$1与$2$3')
    .replace(/(负责|协助|配合|参与|主要负责|^)(?:做好|去做|去|做)(?=整理|汇总|撰写|跟进|处理|记录|制作|核对|维护|统计|分析|清洗|开发|安排|协调|对接|收集|审核|跟踪)/g,'$1')
    .replace(/(与|和|跟)(客户|用户|同事|供应商|产品团队|研发团队|项目组|团队)(?:一起共同|共同一起)(?=完成|开发|设计|整理|负责|开展|制定|分析|实施)/g,'与$2共同')
    .replace(/(分析|整理|维护|处理|撰写|编写|优化|核对|制作|收集|跟进|统计|运营|管理|开发|测试|搭建|设计|更新|清洗|录入|策划|回复|审核|协调|记录|组织|汇总|跟踪|解决|调研)(?:了)(?!解)(?=[\dA-Za-z\u4e00-\u9fff])/g,'$1')
    .replace(/(编写|制作|生成|整理|提交|汇总|发布|撰写)(每周|每月|每季度)的(报告|报表)(?=[，。；、]|$)/g,'$1$2$3')
    .replace(/(^|和|与|并|同时|[，,。；;\s])对([^，,。：；;、\s]{1,20})进行(?:了)?(核对|分析|收集|统计|整理|汇总|清洗|归档|跟踪|审核|评估|维护|测试|优化|处理|筛选|录入)(?:的?工作)?(?=[，。；、,;]|$)/g,'$1$3$2');
  // Tool names are copied verbatim. Only move the action when the whole
  // object is known, without modifying qualifiers, dates or tool versions.
  s=s.replace(/(^|[，,；;])((?:主要|协助|负责|参与|独立|配合|帮助|团队|每周|每月|每天|定期){0,3})(?:通过)?(?:使用|利用|运用|借助|用)\s*([a-zA-Z][a-zA-Z0-9.+#_-]{0,24}(?: [a-zA-Z][a-zA-Z0-9.+#_-]{0,14})?(?: *[和与、] *[A-Za-z0-9.+#_-]{1,24})?)\s*(?:来|去)?(?:进行|完成|做)(?:了)?([^，,。；;]{2,36})(?=[，,。；;]|$)/g,
    (whole,sep,prefix,tool,body)=>{
      const action=duties(body.replace(/的?工作$/,''));
      return action?sep+prefix+'使用 '+tool+' '+action:whole;
    });
  // Do not introduce a cause-and-effect link unless explicitly signalled.
  s=s.replace(/^通过((?:开发|搭建|建立|优化|调整|改进|改造|重构|设计|编写|部署|整合|引入|改写|简化|整并|梳理|重写|自动化|实施|更新)[^，,；;。]{2,55})[，,]\s*(?:使|让)([^，,；;。]{2,30}?)(提高|提升|降低|缩短|减少|增加)(?:了)?(\s*\d+(?:\.\d+)?\s*(?:%|％|倍|万元|元|天|小时|分钟|秒|个|次|项|个百分点))([。.]?)$/,
    '$1，将$2$3$4$5');
  return s.split(/([，,；;。])/).map((part,i)=>i%2?part:duty(part)).join('');
}

const verbs={
  analyze:'Analyzed',analyse:'Analysed',build:'Built',compile:'Compiled',create:'Created',clean:'Cleaned',
  automate:'Automated',design:'Designed',develop:'Developed',deliver:'Delivered',generate:'Generated',
  identify:'Identified',implement:'Implemented',maintain:'Maintained',monitor:'Monitored',organize:'Organized',
  organise:'Organised',prepare:'Prepared',produce:'Produced',process:'Processed',publish:'Published',
  reconcile:'Reconciled',review:'Reviewed',test:'Tested',track:'Tracked',update:'Updated',
  visualize:'Visualized',visualise:'Visualised',validate:'Validated',write:'Wrote',extract:'Extracted',
  query:'Queried',compare:'Compared',evaluate:'Evaluated',document:'Documented',collect:'Collected',
  measure:'Measured',calculate:'Calculated',audit:'Audited',consolidate:'Consolidated',check:'Checked',
};
const actionsEn={
  generation:['generate','generating'],analysis:['analyze','analyzing'],preparation:['prepare','preparing'],collection:['collect','collecting'],
  evaluation:['evaluate','evaluating'],development:['develop','developing'],maintenance:['maintain','maintaining'],
  review:['review','reviewing'],creation:['create','creating'],testing:['test','testing'],
  documentation:['document','documenting'],coordination:['coordinate','coordinating'],
  organization:['organize','organizing'],compilation:['compile','compiling'],implementation:['implement','implementing'],
  production:['produce','producing'],design:['design','designing'],management:['manage','managing'],
  monitoring:['monitor','monitoring'],improvement:['improve','improving'],distribution:['distribute','distributing'],
  delivery:['deliver','delivering'],processing:['process','processing'],automation:['automate','automating'],
  optimization:['optimize','optimizing'],tracking:['track','tracking'],planning:['plan','planning'],
  validation:['validate','validating'],reconciliation:['reconcile','reconciling'],administration:['administer','administering'],
};
// Turn lists of named activities into parallel verb phrases only when
// every entry is understood. Preserve the original responsibility marker.
const enTasks={
  'data entry':['enter','entering','data'],
  'market research':['research','researching','the market'],
  'market analysis':['analyze','analyzing','the market'],
  'data visualization':['visualize','visualizing','data'],
  'customer communication':['communicate with','communicating with','customers'],
  'client communication':['communicate with','communicating with','clients'],
  'customer service':['provide','providing','customer service'],
  'customer support':['provide','providing','customer support'],
  'inventory control':['control','controlling','inventory'],
  'report generation':['generate','generating','reports'],
  'order fulfillment':['fulfill','fulfilling','orders'],
  'order fulfilment':['fulfil','fulfilling','orders'],
};
const enObjects={report:'reports',order:'orders',invoice:'invoices',contract:'contracts',account:'accounts',
  project:'projects',document:'documents',campaign:'campaigns',event:'events',vendor:'vendors',
  client:'clients',application:'applications',website:'websites',budget:'budgets',
  database:'databases',record:'records',schedule:'schedules',request:'requests',dashboard:'dashboards'};
function enDuty(entry,form){
  const time=entry.match(/^(monthly|weekly|daily|quarterly) /)?.[1];
  if(time)entry=entry.slice(time.length+1);
  if(Object.hasOwn(enTasks,entry)){
    const [base,gerund,object]=enTasks[entry];
    if(time&&object==='reports')return (form?gerund:base)+' '+time+' '+object;
    return (form?gerund:base)+' '+object+(time?' '+time:'');
  }
  const pair=entry.match(/^((?:(?:financial|customer|user|sales|business|marketing|performance) )?)([a-z]+) ([a-z]+)$/);
  if(!pair)return '';
  const [,modifier,noun,activity]=pair;
  if(!Object.hasOwn(actionsEn,activity))return '';
  const object=Object.hasOwn(enObjects,noun)?enObjects[noun]:
    /^(data|software|inventory|content|sales|quality|research|staff)$/.test(noun)?noun:'';
  if(!object)return '';
  const reportTime=time&&object==='reports';
  return actionsEn[activity][form]+' '+(reportTime?time+' ':'')+modifier+object+(time&&!reportTime?' '+time:'');
}
function enDuties(s){
  return s.replace(/^(Responsible for|In charge of|Assisted with|Helped with|Participated in|Contributed to|Involved in|Worked on) ([a-z ,]{3,128})([.]?)$/,
    (whole,lead,body,end)=>{
      const items=body.split(/, (?:and )?| and /);
      const values=items.map(item=>enDuty(item,lead==='Helped with'?0:1));
      if(values.includes(''))return whole;
      const prefix=lead==='Helped with'?'Helped':lead==='Assisted with'?'Assisted in':lead;
      const last=values.pop();
      return prefix+' '+(values.length?values.join(', ')+(values.length>1?', and ':' and '):'')+last+end;
    });
}

function english(text){
  let s=text.replace(/^(?:In (?:my|this) (?:role|position)|As part of my (?:role|job)|In my day-to-day work),\s+I\b/i,'I')
    .replace(/^(?:(?:I )?(?:was|am) |I'm )responsible for\b/i,'Responsible for')
    .replace(/^(?:I )?(?:was|am) in charge of\b/i,'In charge of')
    .replace(/^I (?:have )?(?:made use of|utili[sz]ed)\b/i,'Used')
    .replace(/^(?:I )?(?:made use of|utili[sz]ed)\b/i,'Used')
    .replace(/^I (?:have )?(assisted|helped|participated|supported|contributed|used|created|developed|built|prepared|compiled|reconciled|wrote|organised|organized|collected|maintained|identified|coordinated|responded|handled|managed|reviewed|processed|generated|tracked|designed|automated|tested|analy[sz]ed|summari[sz]ed|worked|delivered|documented|implemented)\b/i,(_,verb)=>verb[0].toUpperCase()+verb.slice(1))
    .replace(/^Worked (?:in (?:close )?collaboration|closely|together) with\b/i,'Worked with')
    .replace(/^Provided assistance to\b/i,'Assisted')
    .replace(/\bin order to\b/g,'to')
    .replace(/\bon a (daily|weekly|monthly|quarterly|yearly) basis\b/g,'$1');
  s=s.replace(/^(Responsible for|In charge of|Assisted (?:[\w &'-]{1,42} )?(?:with|in)|Helped (?:[\w &'-]{1,42} )?with|Participated in|Contributed to|Involved in|Worked on|Supported) (?:the )?([a-z]+)(?: and ([a-z]+))? of (?=\S)/,
    (whole,lead,a,b)=>{
      if(!Object.hasOwn(actionsEn,a)||b&&!Object.hasOwn(actionsEn,b))return whole;
      const assisted=/^Assisted/.test(lead);
      const helped=/^Helped/.test(lead);
      if(assisted)lead=lead.replace(/ with$/,' in');
      if(helped)lead=lead.replace(/ with$/,'');
      const form=helped?0:1;
      return lead+' '+actionsEn[a][form]+(b?' and '+actionsEn[b][form]:'')+' ';
    });
  // A bounded tool-first clause is equivalent to the same action followed
  // by its method. Do not shift a tool across coordination or a second verb.
  s=s.replace(/^Used ([A-Za-z][A-Za-z0-9.+#_-]{0,20}(?: [A-Za-z][A-Za-z0-9.+#_-]{0,20}){0,3}) to ([a-z]+) ([^,;:\n]{2,115}?)([.!]?)(?=, (?:reducing|increasing|improving|cutting|saving|identifying|helping|enabling|supporting|resulting)\b|$)/,
    (whole,tool,verb,object,end)=>{
      if(!Object.hasOwn(verbs,verb)||/\b(?:and|or|to|that|which|using|by|via|while|with|before|after|during|for|from|through)\b|\.\s/i.test(object))return whole;
      if(/\b(?:to|by|for|as|in|with|a|the)\b/i.test(tool))return whole;
      return verbs[verb]+' '+object+' using '+tool+end;
    });
  return enDuties(s);
}

function pass(text){
  const edited=resumePolish(text,'concise').text;
  const result=/[\u3400-\u9fff]/.test(edited)?chinese(edited):english(edited);
  return reviewRewrite(text,result).length?text:result;
}

export function resumePhrasing(text){
  if(typeof text!=='string')return '';
  if(!text.trim()||text.length>1800||protectedText.test(text)||uncertain.test(text))return text;
  let next=text;
  for(let i=0;i<4;i++){
    const candidate=pass(next);
    if(candidate===next)return reviewRewrite(text,next).length?text:next;
    next=candidate;
  }
  // Do not emit an unstable transformation that changes again on re-run.
  return text;
}

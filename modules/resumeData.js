// The editor, live preview and both exporters share this document model.
// Keep imported source text separate. A file, examples and practice notes never enter an export.
const templates = [
  ['classic','经典外企','居中 · 衬线','#234270'],
  ['corporate','现代商务','蓝色 · 清晰','#225cd3'],
  ['formal','国企央企','端正 · 庄重','#912e37'],
  ['campus','应届校招','教育优先','#087967'],
  ['global','海外求职','单栏 · 极简','#232c36'],
  ['executive','管理精英','深蓝 · 金色','#9b712d'],
  ['minimalInk','墨色简约','留白 · 无框','#283545'],
  ['timeline','青绿履历','时间线 · 节点','#126856'],
  ['editorial','典雅黑紫','书卷 · 衬线','#553878'],
];
// Keep template defaults out of the saved overrides so switching templates
// retains only the settings the author actually changed.
const styleRanges={size:[9.5,12.5,.1],spacing:[1.25,1.9,.01],margin:[28,64,1]};
function styleOverrides(raw){
  const style={};
  if(typeof raw?.accent==='string'&&/^#[a-f0-9]{6}$/i.test(raw.accent))style.accent=raw.accent.toLowerCase();
  if(raw?.font==='sans'||raw?.font==='serif')style.font=raw.font;
  for(const [key,[min,max,step]] of Object.entries(styleRanges)){
    if(!Number.isFinite(raw?.[key]))continue;
    const scale=1/step;
    style[key]=Math.round(Math.max(min,Math.min(max,raw[key]))*scale)/scale;
  }
  return style;
}
function resolveStyle(template,raw){
  const [key,,,accent]=templates.find(t=>t[0]===template)||templates[0];
  const margin={classic:43,corporate:40,formal:45,campus:40,global:46,executive:44,minimalInk:49,timeline:42,editorial:46}[key];
  return {accent,font:'auto',size:key==='formal'?11:10.6,spacing:key==='formal'?1.61:1.51,margin,...styleOverrides(raw)};
}
const sections = {
  summary: ['个人简介','Profile','用两三句话概括你的方向、经验和优势。'],
  experience: ['工作经历','Work Experience','每行写一项实际工作，说明行动和结果。','公司 / 组织','职位'],
  projects: ['项目经历','Projects','写明项目目标、个人分工和实际产出。','项目名称','担任角色'],
  education: ['教育经历','Education','相关课程、成绩或在校经历（选填）','院校','专业 / 学位'],
  skills: ['专业技能','Skills','如 SQL、Power BI、供应链管理'],
  achievements: ['荣誉与成果','Achievements','填写可以核实的奖项、交付成果和荣誉。'],
  certificates: ['资质证书','Certifications','证书名称、颁发机构和取得时间'],
  languages: ['语言能力','Languages','语言、使用场景或考试成绩'],
};
const sectionKeys=Object.keys(sections);
const text=value=>typeof value==='string'?value:'';
const fields=['org','position','dates','details'];
const entry=value=>Object.fromEntries(fields.map(k=>[k,text(value?.[k])]));
const hasEntry=value=>fields.some(k=>text(value[k]).trim());
const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
function orderFor(template){
  if(template==='campus')return ['summary','education','projects','experience','skills','achievements','certificates','languages'];
  if(template==='formal')return ['summary','education','experience','projects','certificates','achievements','skills','languages'];
  if(template==='executive')return ['summary','achievements','experience','projects','education','skills','certificates','languages'];
  return [...sectionKeys];
}
// Persist only opening metadata. A pasted JD, imported file and application
// notes are never part of a saved job reference.
function jobInfo(raw){
  if(!text(raw?.id)||!text(raw.title)||!text(raw.company))return null;
  const link=s=>{
    try{
      const u=new URL(text(s));
      if(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048)return u.href;
    }catch{}
    return '';
  };
  return {id:text(raw.id).slice(0,320),token:text(raw.token).slice(0,90),title:text(raw.title).slice(0,300),
    company:text(raw.company).slice(0,240),location:text(raw.location).slice(0,240),url:link(raw.url),notice:link(raw.notice)};
}
function normalize(raw={},market){
  const template=templates.some(t=>t[0]===raw.template)?raw.template:'classic';
  const keys=Array.isArray(raw.order)?raw.order.filter(k=>sectionKeys.includes(k)):[];
  const order=[...new Set([...keys,...orderFor(template)])];
  const contact=Object.fromEntries(['name','target','city','phone','email','web'].map(k=>[k,text(raw.contact?.[k])]));
  const groups={};
  for(const key of sectionKeys){
    const rows=Array.isArray(raw.groups?.[key])?raw.groups[key].map(entry):[];
    groups[key]=rows.length?rows:[entry()];
  }
  return {
    id:text(raw.id)||uid(),title:text(raw.title)||'未命名简历',updated:Number(raw.updated)||0,
    style:styleOverrides(raw.style),job:jobInfo(raw.job),history:Array.isArray(raw.history)?raw.history.filter(x=>x&&x.groups&&x.contact).slice(0,5):[],
    language:raw.language==='en'?'en':'zh',role:text(raw.role),template,
    market:(market||raw.market)==='foreign'?'foreign':'chinese',
    text:text(raw.text),needsReview:!!raw.needsReview,order,groups,contact,
  };
}
function library(raw){
  if(!raw||typeof raw!=='object')return {version:2,activeId:'',items:[]};
  if(raw.version===2&&Array.isArray(raw.items)){
    return {version:2,activeId:text(raw.activeId),items:raw.items.filter(r=>r&&typeof r==='object').map(r=>normalize(r))};
  }
  // A single v1 draft has no document ID. Migration is persisted only on an explicit save.
  if(!raw.facts&&!raw.text)throw new Error('这份简历的格式暂不支持，已保留原数据。');
  const old=normalize({...raw,id:'original',title:text(raw.facts?.target)||'原有简历草稿'});
  old.contact.target=text(raw.facts?.target);
  for(const key of sectionKeys)old.groups[key][0].details=text(raw.facts?.[key]);
  return {version:2,activeId:old.id,items:[old]};
}
function model(doc){
  const {template,language,contact}=doc;
  const style=styleOverrides(doc.style), {accent}=resolveStyle(template,style);
  return {template,language,accent,style,name:contact.name.trim(),target:contact.target.trim(),
    contacts:[contact.city,contact.phone,contact.email,contact.web].map(s=>s.trim()).filter(Boolean),
    sections:doc.order.map(key=>({
      title:sections[key][language==='en'?1:0],
      items:doc.groups[key].filter(hasEntry).map(r=>({
        heading:[r.org.trim(),r.position.trim()].filter(Boolean).join('  ·  '),
        meta:r.dates.trim(),details:r.details.trim(),
      })),
    })).filter(s=>s.items.length),
  };
}
function practiceFacts(doc){
  const facts={target:doc.contact.target.trim()};
  for(const key of ['experience','education','projects','skills','achievements']){
    facts[key]=doc.groups[key].filter(hasEntry).map(r=>fields.map(k=>r[k].trim()).filter(Boolean).join(' · ')).join('\n');
  }
  return facts;
}
function populated(doc){
  return Object.values(doc.contact).some(v=>v.trim())||doc.order.some(key=>doc.groups[key].some(hasEntry));
}
function example(template,language,style){
  const en=language==='en';
  const doc=normalize({template,language,style});
  doc.contact=en?{name:'Lin Xia',target:'Product Analyst',city:'Shanghai',phone:'',email:'lin@example.com',web:''}:
    {name:'林知夏',target:'产品数据分析师',city:'上海',phone:'',email:'lin@example.com',web:''};
  const put=(key,...rows)=>{doc.groups[key]=rows.map(([org,position,dates,details])=>entry({org,position,dates,details}));};
  put('summary',['','','',en?'Product analyst focused on user journeys and retention. I turn customer research and product data into experiments for web and mobile teams.':'关注用户增长与留存，擅长结合访谈和行为数据定位产品问题。熟悉从指标定义、实验设计到效果复盘的完整流程。']);
  put('experience',en?['River Studio','Product Analyst','2023 – 2026','• Mapped the onboarding funnel and tested a simpler first session.\n• Built a retention dashboard for product and customer success teams.']:
    ['岚川科技','产品数据分析师','2023.07 – 2026.06','• 梳理注册到首次下单的关键步骤，协同产品团队优化新手引导。\n• 搭建留存分析看板，将每周报表整理时间从 4 小时缩短至 30 分钟。'],
    en?['North Pier','Analytics Intern','2022 – 2023','• Reviewed 300 support requests and identified the top three checkout issues.']:
    ['北岸工作室','数据分析实习生','2022.09 – 2023.04','• 整理 300 条用户反馈，提炼支付环节的三类常见问题，跟进改版验证。']);
  put('projects',en?['Onboarding study','Project lead','2025','Compared two welcome flows using a controlled experiment. Documented the decision and follow-up checks for the product team.']:
    ['新用户激活实验','项目负责人','2025.03 – 2025.06','设计分组实验，对比两条引导路径的完成率。将实验方法整理为团队复用的分析清单。']);
  put('education',en?['Lakeview University','BSc in Statistics','2019 – 2023','']:['明湖大学','统计学 · 本科','2019.09 – 2023.06','']);
  put('skills',['','','',en?'SQL, Python, Tableau, cohort analysis, A/B testing':'SQL、Python、Tableau、用户分群、A/B 测试']);
  return model(doc);
}
export const resumeData={jobInfo,templates,styleRanges,styleOverrides,resolveStyle,sections,entry,hasEntry,uid,orderFor,normalize,library,model,practiceFacts,populated,example};

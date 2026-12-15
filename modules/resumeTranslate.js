import { resumeData } from './resumeData.js';
import { cityNames } from './cityNames.js';
import { titleZh } from './titles.js';

// No network fallback. A caller may supply a browser translator, another on-device
// model, or null for exact dictionary matches only.
function check(signal){
  if(signal?.aborted)throw signal.reason||new DOMException('已取消翻译','AbortError');
}
async function availability(source,target){
  try{
    const state=await globalThis.Translator?.availability({sourceLanguage:source,targetLanguage:target});
    return ['available','downloadable','downloading'].includes(state)?state:'unavailable';
  }catch{return 'unavailable';}
}
async function native(source,target,signal,progress){
  check(signal);
  if(!globalThis.Translator?.create)throw new Error('此浏览器暂不支持内置翻译。');
  // Call create before the first await to keep the user's activation.
  const session=await globalThis.Translator.create({
    sourceLanguage:source,targetLanguage:target,signal,
    monitor(m){m.addEventListener('downloadprogress',e=>{
      if(!signal?.aborted)progress?.(Math.min(1,Math.max(0,e.loaded/(e.total||1))));
    });},
  });
  let disposed=false;
  function destroy(){
    if(disposed)return;
    disposed=true;
    signal?.removeEventListener('abort',destroy);
    session.destroy();
  }
  if(signal?.aborted){destroy();check(signal);}
  signal?.addEventListener('abort',destroy,{once:true});
  return {async translate(text){
    check(signal);
    if(disposed)throw new Error('翻译已结束。');
    const out=await session.translate(text,{signal});
    check(signal);
    return out;
  },destroy};
}

const key=s=>s.trim().toLowerCase().replace(/\s+/g,' ');
function dictionary(pairs){
  const en=new Map(),zh=new Map();
  for(const [cn,us] of pairs){
    if(!en.has(key(cn)))en.set(key(cn),us);
    if(!zh.has(key(us)))zh.set(key(us),cn);
  }
  return {en,zh};
}
// Match whole CV labels and list items only. Substituting individual words
// inside unfamiliar sentences can silently change responsibilities or seniority.
const terms=dictionary([
  ['产品数据分析师','Product Data Analyst'],['产品分析师','Product Analyst'],['数据分析师','Data Analyst'],
  ['业务数据分析师','Business Data Analyst'],['增长数据分析师','Growth Data Analyst'],['业务分析师','Business Analyst'],
  ['商业分析师','Business Analyst'],['商业智能分析师','Business Intelligence Analyst'],['数据科学家','Data Scientist'],
  ['数据分析实习生','Data Analysis Intern'],['数据分析实习生','Analytics Intern'],['数据工程师','Data Engineer'],
  ['软件工程师','Software Engineer'],['软件开发工程师','Software Development Engineer'],['前端开发工程师','Frontend Developer'],
  ['后端开发工程师','Backend Developer'],['前端工程师','Frontend Engineer'],['后端工程师','Backend Engineer'],
  ['全栈工程师','Full Stack Engineer'],['算法工程师','Algorithm Engineer'],['机器学习工程师','Machine Learning Engineer'],
  ['人工智能工程师','AI Engineer'],['测试工程师','Test Engineer'],['软件测试工程师','Software Test Engineer'],
  ['研发工程师','R&D Engineer'],['系统工程师','Systems Engineer'],['技术支持工程师','Technical Support Engineer'],
  ['产品经理','Product Manager'],['产品助理','Product Assistant'],['产品实习生','Product Intern'],
  ['项目经理','Project Manager'],['项目负责人','Project Lead'],['项目协调员','Project Coordinator'],
  ['团队负责人','Team Lead'],['团队主管','Team Supervisor'],['项目成员','Project Team Member'],
  ['用户体验设计师','UX Designer'],['交互设计师','Interaction Designer'],['产品设计师','Product Designer'],
  ['平面设计师','Graphic Designer'],['用户研究员','User Researcher'],['运营经理','Operations Manager'],
  ['运营专员','Operations Specialist'],['运营协调员','Operations Coordinator'],['运营主管','Operations Supervisor'],
  ['内容运营','Content Operations'],['用户运营','User Operations'],['电商运营','E-commerce Operations'],
  ['市场专员','Marketing Specialist'],['市场营销经理','Marketing Manager'],['市场经理','Marketing Manager'],
  ['销售经理','Sales Manager'],['销售代表','Sales Representative'],['客户经理','Account Manager'],
  ['大客户经理','Key Account Manager'],['客户成功经理','Customer Success Manager'],['客户成功专员','Customer Success Specialist'],
  ['采购专员','Procurement Specialist'],['采购经理','Procurement Manager'],['物流协调员','Logistics Coordinator'],
  ['行政助理','Administrative Assistant'],['行政专员','Administrative Specialist'],['人力资源专员','HR Specialist'],
  ['招聘专员','Recruiter'],['培训专员','Training Specialist'],['人力资源经理','HR Manager'],
  ['财务分析师','Financial Analyst'],['会计师','Accountant'],['会计','Accountant'],['审计助理','Audit Assistant'],
  ['风险分析师','Risk Analyst'],['合规专员','Compliance Specialist'],['研究助理','Research Assistant'],
  ['实习生','Intern'],['应届毕业生','Recent Graduate'],['工程师','Engineer'],['分析师','Analyst'],
  ['产品管理','Product Management'],['项目管理','Project Management'],['需求分析','Requirements Analysis'],
  ['风险管理','Risk Management'],['团队管理','Team Management'],['跨部门协作','Cross-functional Collaboration'],
  ['团队协作','Teamwork'],['沟通能力','Communication Skills'],['客户服务','Customer Service'],
  ['供应链管理','Supply Chain Management'],['供应商管理','Supplier Management'],['库存管理','Inventory Management'],
  ['财务分析','Financial Analysis'],['数据分析','Data Analysis'],['数据可视化','Data Visualization'],
  ['数据清洗','Data Cleaning'],['数据建模','Data Modeling'],['数据挖掘','Data Mining'],
  ['数据看板','Data Dashboard'],['留存分析看板','Retention Analysis Dashboard'],['用户留存','User Retention'],
  ['漏斗分析','Funnel Analysis'],['留存分析','Retention Analysis'],['数据报表','Data Reports'],
  ['统计分析','Statistical Analysis'],['实验设计','Experimental Design'],['用户分群','User Segmentation'],
  ['用户分群','User Cohorting'],['群组分析','Cohort Analysis'],['A/B 测试','A/B Testing'],['A/B测试','A/B Testing'],
  ['用户研究','User Research'],['市场调研','Market Research'],['数字营销','Digital Marketing'],
  ['商务拓展','Business Development'],['人力资源管理','Human Resource Management'],['自然语言处理','Natural Language Processing'],
  ['人工智能','Artificial Intelligence'],['机器学习','Machine Learning'],['深度学习','Deep Learning'],
  ['计算机视觉','Computer Vision'],['数据库管理','Database Management'],['敏捷开发','Agile Development'],
  ['本科',"Bachelor's Degree"],['学士',"Bachelor's Degree"],['硕士',"Master's Degree"],['博士','PhD'],
  ['理学学士','BSc'],['文学学士','BA'],['工学学士','BEng'],['理学硕士','MSc'],['工商管理硕士','MBA'],
  ['计算机科学','Computer Science'],['计算机科学与技术','Computer Science and Technology'],['软件工程','Software Engineering'],
  ['统计学','Statistics'],['应用数学','Applied Mathematics'],['数学','Mathematics'],['数据科学','Data Science'],
  ['会计学','Accounting'],['经济学','Economics'],['金融学','Finance'],['工商管理','Business Administration'],
  ['市场营销','Marketing'],['人力资源','Human Resources'],['电子商务','E-commerce'],['机械工程','Mechanical Engineering'],
  ['中文','Chinese'],['普通话','Mandarin'],['普通话','Mandarin Chinese'],['粤语','Cantonese'],['英语','English'],
  ['日语','Japanese'],['法语','French'],['德语','German'],['西班牙语','Spanish'],['母语','Native'],
  ['流利','Fluent'],['熟练','Proficient'],['基础','Basic'],['商务英语','Business English'],
  ['优秀员工','Outstanding Employee'],['一等奖学金','First-Class Scholarship'],['国家奖学金','National Scholarship'],
  ['英语四级','CET-4'],['英语六级','CET-6'],['雅思','IELTS'],['托福','TOEFL'],
]);

// Reuse JobWin's canonical location pairs, not search aliases (a district or
// a nearby town must not become its parent city). Don't guess homonyms.
const variants={西安:"Xi'an",乌鲁木齐:'Urumqi',呼和浩特:'Hohhot',拉萨:'Lhasa',鄂尔多斯:'Ordos',喀什:'Kashgar'};
const locations=[
  ['中国','China'],['美国','United States'],['英国','United Kingdom'],['澳大利亚','Australia'],['加拿大','Canada'],
  ['香港','Hong Kong'],['澳门','Macau'],['台北','Taipei'],['新加坡','Singapore'],['东京','Tokyo'],['首尔','Seoul'],
  ['伦敦','London'],['巴黎','Paris'],['柏林','Berlin'],['慕尼黑','Munich'],['阿姆斯特丹','Amsterdam'],
  ['纽约','New York'],['旧金山','San Francisco'],['西雅图','Seattle'],['波士顿','Boston'],['洛杉矶','Los Angeles'],
  ['芝加哥','Chicago'],['多伦多','Toronto'],['温哥华','Vancouver'],['悉尼','Sydney'],['墨尔本','Melbourne'],
  ['珀斯','Perth'],['堪培拉','Canberra'],['布里斯班','Brisbane'],['阿德莱德','Adelaide'],['远程','Remote'],
  ...cityNames.map(([,name,en])=>[name,variants[name]||en.replace(/\b[a-z]/g,c=>c.toUpperCase())]),
];
const cities=dictionary(locations);
for(const [cn,en] of locations){
  if(cities.zh.get(key(en))!==cn)cities.zh.set(key(en),'');
}
const grades=[['高级','Senior'],['初级','Junior'],['资深','Staff'],['首席','Principal']];
function lookup(text,field,target){
  const k=key(text);
  if(field==='city')return cities[target].get(target==='en'?k.replace(/市$/,''):k);
  const direct=terms[target].get(k);
  if(direct)return direct;
  if(field==='position'||field==='target'){
    if(target==='zh'&&!/[,()|–—]/.test(text)){
      const title=titleZh(text);
      if(title)return title;
    }
    for(const [cn,en] of grades){
      const prefix=target==='en'?cn:en.toLowerCase()+' ';
      const role=k.startsWith(prefix)&&terms[target].get(k.slice(prefix.length).trim());
      if(role&&/(经理|专员|师|主管|负责人|Manager|Specialist|Analyst|Designer|Engineer|Developer|Scientist)$/i.test(role))
        return (target==='en'?en+' ':cn)+role;
    }
    const degree=k.match(/^(bsc|msc|ba|beng|phd|mba|(?:bachelor|master)'s(?: degree)?) in (.+)$/);
    if(target==='zh'&&degree){
      const level=terms.zh.get(degree[1].replace(/'s$/,"'s degree")),subject=terms.zh.get(degree[2]);
      if(level&&subject)return subject+' · '+level;
    }
  }
}

function fieldsFor(doc){
  const fields=[];
  function add(path,label,before,field){
    if(before?.trim())fields.push({path,label,before,field});
  }
  add(['contact','target'],'求职目标',doc.contact?.target,'target');
  add(['contact','city'],'所在城市',doc.contact?.city,'city');
  for(const section of doc.order||Object.keys(resumeData.sections)){
    const meta=resumeData.sections[section];
    if(!meta)continue;
    const rows=doc.groups?.[section]||[];
    rows.forEach((row,i)=>{
      const base=meta[0]+(rows.length>1?' '+(i+1):'');
      const put=(k,label,field)=>add(['groups',section,i,k],base+(label?' · '+label:''),row[k],field);
      if(section==='projects')put('org',meta[3],'project');
      if(meta[4])put('position',meta[4],'position');
      put('details',meta[4]?'描述':'',section);
    });
  }
  return fields;
}
const han=/\p{Script=Han}/u;
const technology=/\bC(?:\+\+|#)|\.NET\b|\b(?:A\/B|Power BI|Microsoft Office|Google Analytics|Node\.js|Vue\.js|React\.js|JavaScript|Java|TypeScript|Python|Rust|Kotlin|Go|Ruby|Spring Boot|MySQL|PostgreSQL|Docker|Kubernetes|Tableau|Salesforce|Excel|Word|PowerPoint|Photoshop|Figma|Sketch|GitHub|Git|HTML|CSS|React|Vue|SQL|Linux|Windows|Android|iOS|Spark|Hadoop|Pandas|NumPy|PyTorch|TensorFlow|Jira|Slack|AWS|Azure|GCP|OpenAI|ChatGPT)\b/g;
function needsModel(s,target){
  if(target==='en')return han.test(s);
  // Tool names, acronyms and mixed-case brands in a Chinese sentence do not
  // by themselves justify sending that sentence to an English-source model.
  const words=s.replace(technology,'').replace(/\b(?:[A-Z0-9]{2,}|[A-Za-z]+[a-z][A-Z]\w*)\b/g,'');
  return /[A-Za-z]{2}/.test(words)||/^[A-Z ]{8,}$/.test(s)&&s.includes(' ');
}
const contactLiteral=/(?:https?:\/\/|www\.)[^\s，。；、！？“”《》<>]+|[\w.%+-]{1,100}@[\w.-]+\.[a-zA-Z]{2,}|\+?\d(?:[- ().]*\d){7,}|[《“「][^》”」\n]+[》”」]|"[^"\n]+"|(?:19|20)\d\d(?:[./-]\d{1,2}){1,2}/g;
function protect(doc){
  const literals=[doc.contact?.name,doc.contact?.phone,doc.contact?.email,doc.contact?.web];
  for(const section of ['experience','education']){
    for(const row of doc.groups?.[section]||[])literals.push(row.org);
  }
  const extra=[...new Set(literals.map(s=>s?.trim()).filter(Boolean))].sort((a,b)=>b.length-a.length).map(s=>{
    const escaped=s.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
    return /^[a-z0-9]/i.test(s)?'\\b'+escaped+'\\b':escaped;
  });
  return new RegExp([contactLiteral.source,...extra].join('|'),'g');
}
const quantities=/[+\-−$¥€£]?\d+(?:[.,:/-]\d+)*(?:\s?[%‰％]|[kKmMbB]\b)?/g;
function tokens(s,re){return (s.match(re)||[]).join('|');}
function validTranslation(s,out,target){
  return out&&s!==out&&!/[\n\r\uFFFD]/.test(out)&&
    (target==='en'?/[A-Za-z]/.test(out)&&!han.test(out):han.test(out))&&
    tokens(s,quantities)===tokens(out,quantities)&&tokens(s,technology)===tokens(out,technology)&&
    tokens(s,contactLiteral)===tokens(out,contactLiteral);
}

// Give the small model an unambiguous reading for analytics jargon. In
// isolation 留存 and 看板 can also refer to record keeping or physical signs.
function modelInput(text,target){
  if(target!=='en')return text;
  const hint=text.replace(/留存分析看板|数据看板|留存分析/g,s=>' '+terms.en.get(s).toLowerCase()+' ')
    .replace(/(效果|项目|数据|业务|活动|实验)复盘/g,'$1回顾').trim();
  return hint.length<=85&&han.test(hint)?hint:text;
}

// Conservative sentence/phrase boundaries for the small on-device model.
// Keep separators, indentation and line breaks outside all model calls.
function *bounded(s){
  while(s){
    const limit=han.test(s.slice(0,250))?85:250;
    if(s.length<=limit){yield s;return;}
    const prefix=s.slice(0,limit);
    let n=Math.max(...['。','！','？','；','. ','! ','? ','; '].map(c=>prefix.lastIndexOf(c)+1));
    if(!n)n=Math.max(prefix.lastIndexOf(' '),prefix.lastIndexOf('，'),prefix.lastIndexOf('、'))+1;
    if(!n)n=prefix.length-(/[\uD800-\uDBFF]$/.test(prefix)?1:0);
    // Avoid splitting e.g. "12.5%" across two calls on unspaced Chinese text.
    if(/[\d.,%]/.test(s[n])){
      const tail=s.slice(0,n).match(/[\d.,%]+$/);
      if(tail&&tail.index)n=tail.index;
    }
    yield s.slice(0,n);
    s=s.slice(n);
  }
}
function *chunks(s){
  // Bilingual notes can already contain completed sentences in the target
  // language. Leave them intact even when the adjacent sentence needs work.
  let start=0;
  if(han.test(s)&&needsModel(s,'zh')){
    for(const end of s.matchAll(/[。！？；]|[.!?;](?=\s|\p{Script=Han})/gu)){
      yield* bounded(s.slice(start,end.index+1));
      start=end.index+1;
    }
  }
  yield* bounded(s.slice(start));
}
const marker=/^[ \t]*(?:[•●▪◦◆·‣]|[-–—*](?=\s)|(?:\(?\d{1,3}[.)、]|[一二三四五六七八九十]+[、.])(?!\d))?[ \t]*/;
const delim=/([、,，;；|｜·:：()（）]|\/(?!B\b)| [-–—] )/i;
const lists=new Set(['skills','certificates','languages','city','position','target']);
async function run(doc,target,engine,signal,onProgress){
  check(signal);
  if(!['zh','en'].includes(target))throw new TypeError('请选择中文或英文。');
  const fields=fieldsFor(doc),literals=protect(doc),cache=new Map(),changes=[],skippedLabels=[];
  let done=0;
  onProgress?.(0,fields.length);
  for(const {path,label,before,field} of fields){
    check(signal);
    let partial=false;
    async function translate(s){
      check(signal);
      const text=s.trim();
      if(!text)return s;
      const known=lookup(text,field,target);
      if(known)return s.replace(text,()=>known);
      if(!needsModel(text,target))return s;
      // An ambiguous city or a short branded project name cannot be inferred.
      if(!engine||known===''||field==='project'&&/^[a-z0-9._+-]+$/i.test(text)){
        partial=true;return s;
      }
      if(!cache.has(text)){
        const result=await engine.translate(modelInput(text,target));
        check(signal);
        cache.set(text,typeof result==='string'?result.trim():'');
      }
      const out=cache.get(text);
      if(!validTranslation(text,out,target)){partial=true;return s;}
      return s.replace(text,()=>out);
    }
    async function translatePart(s){
      if(!s.trim())return s;
      if(lookup(s,field,target))return translate(s);
      const pieces=lists.has(field)?s.split(delim):[s];
      let result='';
      for(let i=0;i<pieces.length;i++){
        if(i%2){result+=pieces[i];continue;}
        for(const chunk of chunks(pieces[i])){
          const translated=await translate(chunk);
          if(target==='en'&&/[a-z]$/i.test(result)&&/^[a-z]/i.test(translated))result+=' ';
          result+=translated;
        }
      }
      return result;
    }
    let after='';
    for(const line of before.split(/(\r\n?|\n)/)){
      const prefix=line.match(marker)[0];
      let at=prefix.length,output=prefix;
      function append(part){
        if(target==='en'&&/[\p{L}\d]$/u.test(output)&&/^[\p{L}\d]/u.test(part)&&
          (/[a-z\d]$/i.test(output)||/^[a-z\d]/i.test(part))&&
          (output!==line.slice(0,at)||!line.startsWith(part,at)))output+=' ';
        output+=part;
      }
      for(const m of line.matchAll(literals)){
        if(m.index<at)continue;
        append(await translatePart(line.slice(at,m.index)));
        at=m.index;append(m[0]);at+=m[0].length;
      }
      append(await translatePart(line.slice(at)));
      after+=output;
    }
    if(partial)skippedLabels.push(label);
    if(after!==before){
      const change={path,label,before,after};
      if(partial)change.warning='部分内容未能可靠翻译，已保留原文，请逐项核对。';
      changes.push(change);
    }
    onProgress?.(++done,fields.length);
    check(signal);
  }
  return {changes,skipped:skippedLabels.length,skippedLabels};
}

export const resumeTranslate={availability,native,run};

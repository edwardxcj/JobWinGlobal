import {jobEnglish} from './jobEnglish.js';
import {localeJobs, postingLabel, civilEnglish} from './localeJobs.js';
import {localePractice} from './localePractice.js';
import {titleZh} from './titles.js';
import {resumeEngine} from './resumeEngine.js';

// Shipped with the public snapshot. Never persist or send a visitor's text.
const dictionaries=new Map();
// Source-mode previews load the same dictionaries as the bundled release.
export async function loadContent(getData){
  if(document.getElementById('content-study'))return;
  const index=await getData('translations/index');
  await Promise.all(Object.entries(index).map(async ([name,parts])=>{
    const data=await Promise.all(parts.map(part=>getData('translations/'+part)));
    dictionaries.set(name,Object.assign({},...data));
  }));
}
const han=/[\u3400-\u9fff]/;
function glossary(name,key){
  if(!globalThis.document)return '';
  if(!dictionaries.has(name)){
    const script=document.getElementById('content-'+name);
    dictionaries.set(name,script?JSON.parse(script.textContent):{});
  }
  const data=dictionaries.get(name);
  return Object.hasOwn(data,key)?data[key]:'';
}
function label(s){return localeJobs[s]||localePractice[s]||s;}
export function studyEnglish(text){
  if(!text||!han.test(text))return '';
  const key=text.trim();
  return localePractice[key]||glossary('study',key);
}

// Match complete requirements only. Never infer seniority or weaken a requirement
// by translating a partial match from a longer sentence.
const postingSentences=new Map([
  ['负责微信电商的交易保障体系以及平台运营系统的后台开发工作，包括但不限于入驻、商家客服、平台客服、物流、运费险、售后、纠纷、知识库系统等',
    'Build the backend for WeChat’s e-commerce transaction protection and operations systems. These cover merchant onboarding, merchant and platform support, logistics, return shipping insurance, after-sales service, dispute resolution and knowledge management.'],
  ['重点提升微信生态内的用户电商交易体验，确保系统稳定性和高效性',
    'Improve the shopping experience across WeChat while keeping services reliable and efficient.'],
  ['共同参与产品设计，负责新特性的后台系统设计与实现，推动业务功能迭代升级',
    'Collaborate on product design, design and implement backend services for new features, and improve existing functionality.'],
  ['精通C/C++开发语言，熟练掌握常用算法和数据结构',
    'Strong C/C++ skills and a solid grasp of common algorithms and data structures.'],
  ['熟悉TCP/UDP协议网络编程，能够编写shell脚本进行自动化部署和维护',
    'Experience with TCP/UDP network programming and the ability to automate deployment and maintenance with shell scripts.'],
  ['具备高并发、高性能服务系统设计经验及能力，能够独立承担系统设计工作',
    'Experience designing high-performance services for highly concurrent workloads and the ability to own the system design independently.'],
  ['有海量服务、高性能、分布式系统设计及开发经验者优先考虑',
    'Experience designing and developing large-scale, high-performance distributed systems is preferred.'],
  ['良好的学习能力、沟通能力、团队协作能力，以及分析问题解决问题的能力，责任心强',
    'You learn quickly, communicate clearly, work well with others and take ownership of analyzing and solving problems.'],
  ['具有良好的沟通能力和团队合作精神','Strong communication and teamwork skills.'],
  ['有相关工作经验者优先','Relevant work experience is preferred.'],
  ['有相关实习经验者优先','Relevant internship experience is preferred.'],
  ['专业不限','All majors welcome.'],['经验不限','No prior experience required.'],
  ['可接受应届毕业生','Recent graduates are welcome to apply.']
]);
const fields=new Map([
  ['计算机','computer science'],['软件工程','software engineering'],['电子信息','electronic information engineering'],
  ['通信工程','communications engineering'],['机械','mechanical engineering'],['金融','finance'],['会计','accounting'],
  ['财务','finance'],['市场营销','marketing'],['人力资源','human resources'],['数学','mathematics'],['统计学','statistics']
]);
function postingSentence(key){
  const [,index,line]=key.match(/^(\d{1,2}[、.．]\s*)?(.*)$/s);
  const prefix=index?parseInt(index,10)+'. ':'';
  const claim=line.replace(/[；;。]$/,'').trim();
  const direct=postingSentences.get(claim)||localeJobs[claim];
  if(typeof direct==='string')return prefix+direct;
  const degree=claim.match(/^(本科|硕士)(?:及以上|或以上)学历(?:，([^，、]+?)(?:等)?相关专业(?:毕业)?)?$/);
  if(degree&&(!degree[2]||fields.has(degree[2]))){
    return prefix+(degree[1]==='本科'?'Bachelor':'Master')+'’s degree or higher'+
      (degree[2]?' in '+fields.get(degree[2])+' or a related field.':'.');
  }
  const years=claim.match(/^(?:至少|具有|具备|拥有)?(\d+)年(?:及)?以上(相关|Linux\/Unix后台开发)?(?:工作)?经验(，熟悉后台开发流程)?(者优先)?$/);
  if(years)return prefix+'At least '+years[1]+(years[1]==='1'?' year':' years')+' of '+
    (years[2]==='相关'?'relevant ':years[2]?'Linux/Unix backend development ':'')+'experience'+
    (years[3]?' and familiarity with backend development workflows':'')+(years[4]?' preferred.':'.');
  return '';
}

// Translate the prose around official codes without changing those codes.
function requirement(text){
  const edited=civilEnglish(text,key=>localeJobs[key]||glossary('civil',key));
  if(edited)return edited;
  const separators={'。':'. ','；':', ','、':', ','：':': ','，':', ','（':' (','）':')'};
  let missing=false;
  const result=text.split(/([。；、：;:\n]|[A-Za-z]?\d[\d.\-]*(?:[A-Za-z](?![A-Za-z]))?)/).map(raw=>{
    if(!han.test(raw))return separators[raw]||raw;
    const part=raw.replace(/^[， ,（()）\s。]+|[， ,（()）\s。]+$/g,'');
    const words=localeJobs[part]||glossary('civil',part);
    if(!words){missing=true;return raw;}
    return raw.replace(part,()=>words).replace(/[，（）]/g,x=>separators[x]);
  }).join(' ').replace(/\s+([.,:;)])/g,'$1').replace(/\(\s+/g,'(').replace(/\.\./g,'.').replace(/[ \t]+/g,' ').trim();
  return missing?'':result;
}
// Keep the original job object intact. Only published text is eligible for
// translation. Split long paragraphs at sentence boundaries for local inference.
export function postingParagraphs(value){
  const result=[];
  for(const line of value.split(/[\r\n]+/)){
    let rest=line.trim();
    while(rest.length>440){
      const prefix=rest.slice(0,440);
      const end=Math.max(...['。','！','？','. ','? ','! ','；','; '].map(c=>prefix.lastIndexOf(c)));
      const cut=end>100?end+1:Math.max(320,prefix.lastIndexOf(' '));
      result.push(rest.slice(0,cut).trim());
      rest=rest.slice(cut).trim();
    }
    if(rest)result.push(rest);
  }
  return result;
}
export function postingEnglish(text,kind='title'){
  if(!text||!han.test(text))return '';
  const key=text.trim();
  if(kind==='location')return postingLabel(key,kind,true)||glossary('jobs',key);
  if(kind==='description'||kind==='body'){
    const sentence=postingSentence(key);
    if(sentence)return sentence;
  }
  return localeJobs[key]||((kind==='company'||kind==='title')&&jobEnglish(key,kind,label))||
    glossary('jobs',key)||(['body','description'].includes(kind)&&requirement(key))||'';
}
export function postingChinese(text,kind){
  if(kind==='location')return han.test(text)&&!/[A-Za-z]/.test(text)?'':postingLabel(text,kind,false);
  return kind==='title'?titleZh(text):'';
}


// Only newly seen public copy needs a language pack. Prioritize visible rows,
// release the worker on inactivity and discard late results after a switch.
export function contentQueue(refresh){
  let session,observer,timer,busy=false,failed=false,source;
  const pending=new Map(),cache=new Map();
  function reset(){
    observer?.disconnect();
    pending.clear();
    clearTimeout(timer);
    session?.abort();
    session=null;
    failed=false;
    busy=false;
  }
  function state(el,value){
    if(value)el.dataset.jwTranslation=value;
    else delete el.dataset.jwTranslation;
  }
  function remove(node){
    if(!pending.delete(node))return;
    const el=node.parentElement;
    if(el){observer?.unobserve(el);state(el,'');}
  }
  function prune(){
    for(const node of pending.keys())if(!node.isConnected)remove(node);
  }
  async function translateVisible(){
    if(busy||failed)return;
    prune();
    if(!Array.from(pending.values()).some(entry=>entry.visible))return;
    busy=true;
    clearTimeout(timer);
    const controller=session??=new AbortController();
    try{
      if(!controller.engine)controller.engine=await resumeEngine(source,controller.signal);
      while(!controller.signal.aborted){
        const next=Array.from(pending).find(([,entry])=>entry.visible);
        if(!next)break;
        const [node,{key,input}]=next;
        if(!node.isConnected||node.data!==input){remove(node);continue;}
        const target=cache.get(key)||(await controller.engine.translate(key)).trim();
        if(controller.signal.aborted)return;
        if(pending.get(node)?.input!==input)continue;
        remove(node);
        if(!node.isConnected||node.data!==input)continue;
        if(target&&target!==key){
          if(cache.size>=1500)cache.delete(cache.keys().next().value);
          cache.set(key,target);
          refresh(node);
        }else state(node.parentElement,'original');
      }
    }catch{
      if(controller.signal.aborted)return;
      failed=true;
      for(const node of pending.keys())if(node.isConnected)state(node.parentElement,'original');
      pending.clear();
      observer?.disconnect();
    }finally{
      if(controller===session){
        busy=false;
        timer=setTimeout(()=>{
          controller.abort();
          if(session===controller)session=null;
        },45000);
      }
    }
  }
  function request(node,key,input,en){
    const el=node.parentElement;
    const cached=cache.get(key);
    if(cached)return cached;
    if(failed||!globalThis.Worker||!globalThis.IntersectionObserver||navigator.connection?.saveData){
      state(el,'original');return '';
    }
    observer??=new IntersectionObserver(rows=>{
      for(const {target,isIntersecting} of rows){
        for(const child of target.childNodes){
          const entry=pending.get(child);
          if(entry)entry.visible=isIntersecting;
        }
      }
      translateVisible();
    },{rootMargin:'80px'});
    source=en?'zh':'en';
    pending.set(node,{input,key,visible:false});
    state(el,'loading');
    observer.observe(el);
    return '';
  }
  return {request,reset,remove,prune};
}

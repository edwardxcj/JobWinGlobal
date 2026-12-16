import {jobEnglish} from './jobEnglish.js';
import {localeJobs, postingLabel} from './localeJobs.js';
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

// Translate the prose around official codes without changing those codes.
function requirement(text){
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
export function postingEnglish(text,kind='title'){
  if(!text||!han.test(text))return '';
  const key=text.trim();
  if(kind==='location')return postingLabel(key,kind,true)||glossary('jobs',key);
  return localeJobs[key]||((kind==='company'||kind==='title')&&jobEnglish(key,kind,label))||
    glossary('jobs',key)||(kind==='body'&&requirement(key))||'';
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

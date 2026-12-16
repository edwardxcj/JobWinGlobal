import { jobBoards } from './live.js';

// The public Greenhouse detail endpoint returns HTML, often entity-encoded.
// Decode to inert text without parsing DOM, following links or loading images.
const entities={
  amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ensp:' ',emsp:' ',thinsp:' ',
  ndash:'–',mdash:'—',bull:'•',middot:'·',lsquo:'‘',rsquo:'’',ldquo:'“',rdquo:'”',
  hellip:'…',copy:'©',reg:'®',euro:'€',pound:'£',yen:'¥',shy:'',
};
function decode(source){
  return source.replace(/&(#(?:x[\da-f]{1,6}|\d{1,8})|[a-z]{2,8});/gi,(original,key)=>{
    if(key[0]!=='#')return entities[key.toLowerCase()]??original;
    const value=Number(key.slice(1).replace(/^x/i,'0x'));
    return value<=0x10ffff&&(value<0xd800||value>0xdfff)?String.fromCodePoint(value):'';
  });
}
function plain(value){
  if(typeof value!=='string'||value.length>500000)return '';
  return decode(decode(value))
    .replace(/<!--[\s\S]*?(?:-->|$)/g,'')
    .replace(/<(script|style|noscript|iframe|svg|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'')
    .replace(/<\/?(?:br|p|div|li|ul|ol|h[1-6]|section|tr|hr)\b[^<>]*>/gi,'\n')
    .replace(/<\/?[a-z][^<>]*>/gi,' ')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b-\u200f\u202a-\u202e\ufeff]/g,'')
    .split(/[\r\n]+/).map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
}

export async function jobDescription(job,signal){
  if(signal?.aborted)return '';
  // Civil-service datasets already carry the official description.
  const detail=html=>{
    const value=plain(html);
    return value===job?.title?.trim()?'':value;
  };
  const included=detail(job?.description);
  if(included)return included;
  const request=descriptionSource(job);
  if(!request)return '';
  const {token,id,greenhouse,url}=request;
  const controller=new AbortController();
  const abort=()=>controller.abort();
  signal?.addEventListener('abort',abort,{once:true});
  const limit=setTimeout(abort,4600);
  try{
    const response=await fetch(url,{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',
      redirect:'error',signal:controller.signal});
    if(!response.ok||Number(response.headers?.get?.('content-length'))>1250000)return '';
    const data=await response.json();
    if(controller.signal.aborted||String(data?.id)!==id)return '';
    if(greenhouse){
      if(data.internal_job_id===null||data.active===false||data.published===false||
        data.closed===true||data.expired===true||Date.parse(data.application_deadline)<=Date.now())return '';
      return detail(data.content);
    }
    return data.token===token?detail(data.description):'';
  }catch{
    // Offline, expired posts, CORS, navigation and timeouts all allow manual JD entry.
    return '';
  }finally{
    clearTimeout(limit);
    signal?.removeEventListener('abort',abort);
  }
}

export function descriptionSource(job){
  if(typeof job?.id!=='string')return '';
  const token=job.token||job.id.split('-',1)[0];
  if(typeof token!=='string'||!job.id.startsWith(token+'-'))return '';
  const id=job.id.slice(token.length+1);
  const board=jobBoards.find(b=>b.token===token);
  const greenhouse=board&&board.token!=='tencent';
  // Rely exclusively on our board constants and public posting identifier.
  // Never send the caller's URL, title, location, cookie or any résumé fields.
  let url;
  if(greenhouse&&/^[1-9]\d{0,15}$/.test(id)&&Number.isSafeInteger(Number(id))){
    url='https://boards-api.greenhouse.io/v1/boards/'+board.token+'/jobs/'+id;
  }else if((token==='tencent'&&/^\d{15,22}$/.test(id))||
    (token==='rncss'&&/^[a-zA-Z0-9_-]{6,70}$/.test(id))||
    (/^rm[a-z]{2,16}(?:campus|social)$/.test(token)&&/^[a-f0-9]{24}$/.test(id))||
    (/^rb[a-z0-9]{2,20}$/.test(token)&&/^\d{6,12}$/.test(id))){
    url='/jobs/description/'+token+'/'+id;
  }else return '';

  return {token,id,greenhouse,url};
}

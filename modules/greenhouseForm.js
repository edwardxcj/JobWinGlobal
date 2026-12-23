// The page and the server share answer validation. Only
// questions from a freshly fetched public posting may authorize answer keys.
// https://docs.greenhouse.io/job-board.html
const entity={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',
  rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',hellip:'…',bull:'•'};
function decode(input){
  return input.replace(/&(#(?:x[\da-f]{1,6}|\d{1,8})|[a-z]{2,10});/gi,(original,key)=>{
    if(key[0]!=='#')return entity[key.toLowerCase()]??original;
    const n=Number(key.slice(1).replace(/^x/i,'0x'));
    return n<=0x10ffff&&(n<0xd800||n>0xdfff)?String.fromCodePoint(n):'';
  });
}
function plain(text,max){
  if(typeof text!=='string'||text.length>max)return '';
  return decode(decode(text)).replace(/<!--[\s\S]*?(?:-->|$)/g,'')
    .replace(/<(script|style|noscript|iframe|svg|template)\b[^>]*>[\s\S]*?(?:<\/\1\s*>|$)/gi,'')
    .replace(/<\/?(?:br|p|div|li|ul|ol|h[1-6]|section|tr|hr)\b[^<>]*>/gi,'\n')
    .replace(/<\/?[a-z][^<>]*>/gi,'')
    .replace(/[\0-\x08\x0b\x0c\x0e-\x1f\x7f\u200b-\u200f\u202a-\u202e\ufeff]/g,'')
    .split(/\r?\n/).map(line=>line.replace(/\s+/g,' ').trim()).filter(Boolean).join('\n');
}
function id(value){
  return ['string','number'].includes(typeof value)&&/^(0|[1-9]\d{0,15})$/.test(value)&&Number.isSafeInteger(Number(value))?String(value):'';
}
function present(value){
  if(Array.isArray(value))return value.length>0;
  if(value&&typeof value==='object')return Object.keys(value).length>0;
  return !!value;
}
// A default GDPR entry with no consent requests accompanies ordinary jobs.
function needsConsent(data){
  if(data==null)return false;
  return !Array.isArray(data)||data.some(rule=>!rule||rule.type!=='gdpr'||
    Object.entries(rule).some(([key,value])=>key!=='type'&&key!=='retention_period'&&value!==false&&value!=null));
}
const custom=/^question_[1-9]\d{0,15}$/;
const standard={first_name:'text',last_name:'text',preferred_name:'text',email:'email',phone:'tel'};
const customTypes={input_text:'text',textarea:'textarea',multi_value_single_select:'single',multi_value_multi_select:'multi'};
function question(raw){
  if(!raw||typeof raw.required!=='boolean'||!Array.isArray(raw.fields)||!raw.fields.length)return;
  const label=plain(raw.label,4000);
  const description=plain(raw.description,24000);
  if(!label||(raw.description&&!description))return;
  let name,type;
  const fields=raw.fields;
  const has=(name,type)=>fields.some(f=>f?.name===name&&f.type===type&&!present(f.values));
  // Related alternatives satisfy one question. Submit the PDF for resumes,
  // and allow plain text for the cover letter only where explicitly offered.
  if(has('resume','input_file')&&(fields.length===1||(fields.length===2&&has('resume_text','textarea')))){
    name='resume';type='resume';
  }else if(has('cover_letter_text','textarea')&&(fields.length===1||(fields.length===2&&has('cover_letter','input_file')))){
    name='cover_letter_text';type='textarea';
  }else{
    const field=fields[0];
    if(fields.length!==1||typeof field?.name!=='string'||typeof field.type!=='string')return;
    name=field.name;
    if(field.type==='multi_value_multi_select')name=name.replace(/\[\]$/,'');
    if(Object.hasOwn(standard,name)&&field.type==='input_text')type=standard[name];
    else if(custom.test(name)&&Object.hasOwn(customTypes,field.type))type=customTypes[field.type];
    else return;
  }
  const options=[];
  if(type==='single'||type==='multi'){
    const {values}=fields[0];
    if(!Array.isArray(values)||!values.length||values.length>1000)return;
    const seen=new Set();
    for(const item of values){
      const value=id(item?.value),text=plain(item?.label,4000);
      if(!value||!text||seen.has(value))return;
      seen.add(value);
      options.push({value,label:text});
    }
  }else if(present(fields[0].values))return;
  return {label,description,required:raw.required,name,type,options};
}

// Some employers put disclosures and demographic forms inside custom
// questions. Do not replace a disclosure, linked document or opt-out with
// a stripped text box or silently assume an applicant's consent.
const disclosure=/\b(?:consent|privacy|gdpr|eeoc|pdpa|demographics?|self.identif\w*|disabilit\w*|gender|ethnicity|race|veteran|pronouns?|data transfer|attestation|i agree|i acknowledge|agree to the|terms of use|non.disclosure)\b|隐私|隱私|同意|个人信息|個人資料|性别|性別|族裔|残障|身心障礙/i;
export function greenhouseForm(raw){
  const job=id(raw?.id);
  const title=plain(raw?.title,2000),company=plain(raw?.company_name,1000);
  if(!job||job==='0'||!title||!Array.isArray(raw.questions)||!raw.questions.length||raw.questions.length>250)throw new Error('Invalid job form');
  const deadline=raw.application_deadline;
  const unavailable=raw.internal_job_id===null||raw.active===false||raw.published===false||
    raw.closed===true||raw.expired===true||raw.archived===true||
    (deadline!=null&&!(typeof deadline==='string'&&Date.parse(deadline)>Date.now()));
  let extra=['location_questions','demographic_questions','compliance','education','employment',
    'educations','employments','additional_questions','question_groups'].some(key=>present(raw[key]))||
    needsConsent(raw.data_compliance);
  const questions=[],seen=new Set();
  for(const item of raw.questions){
    const q=question(item);
    if(!q||seen.has(q.name)){extra=true;continue;}
    if(disclosure.test([q.label,q.description,...q.options.map(o=>o.label)].join(' '))||
      /<(?:a|img|iframe|script|svg|form|video)\b/i.test(decode(decode((item.label||'')+' '+(item.description||'')))))extra=true;
    seen.add(q.name);
    questions.push(q);
  }
  if(!questions.length)throw new Error('Invalid job questions');
  const complete=['first_name','last_name','email','resume'].every(k=>seen.has(k));
  const blocked=extra||unavailable||!complete||!company||!!(raw.include_ai_disclaimer||raw.ai_disclaimer||raw.ai_opt_out_request_url);
  return {id:job,title,company,questions,blocked,extra};
}

function invalid(){throw new Error('Invalid application answers');}
function choice(q,answer){
  const key=id(answer);
  if(!key||!q.options.some(o=>o.value===key))invalid();
  return Number(key);
}
// The server attaches the PDF separately. Unknown fields, even blanks,
// must never pass through to the applicant tracking system.
export function greenhouseAnswers(form,answers){
  if(form?.blocked!==false||form.extra||!Array.isArray(form.questions)||!answers||typeof answers!=='object'||Array.isArray(answers))invalid();
  const allowed=new Set(),payload={};
  for(const q of form.questions){
    const {name,type}=q;
    if(type==='resume'&&name==='resume')continue;
    if(!(Object.hasOwn(standard,name)&&standard[name]===type)&&!(name==='cover_letter_text'&&type==='textarea')&&
       !(custom.test(name)&&['text','textarea','single','multi'].includes(type)))invalid();
    if(allowed.has(name))invalid();
    allowed.add(name);
    const answer=Object.hasOwn(answers,name)?answers[name]:undefined;
    const absent=answer===undefined||(typeof answer==='string'&&!answer.trim())||
      (type==='multi'&&Array.isArray(answer)&&!answer.length);
    if(absent){
      if(q.required||['first_name','last_name','email'].includes(name))invalid();
      continue;
    }
    if(type==='single')payload[name]=choice(q,answer);
    else if(type==='multi'){
      if(!Array.isArray(answer)||answer.length>q.options.length)invalid();
      const choices=Array.from(answer,value=>choice(q,value));
      if(new Set(choices).size!==choices.length)invalid();
      payload[name]=choices;
    }else{
      const limit=type==='textarea'?16000:type==='email'?254:type==='tel'?60:1000;
      if(typeof answer!=='string'||answer.length>limit||/[\0-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(answer))invalid();
      if(type!=='textarea'&&/[\r\n\t]/.test(answer))invalid();
      const value=answer.trim();
      if(['first_name','last_name'].includes(name)&&(value.length>255||/(?:https?:\/\/|www\.)/i.test(value)))invalid();
      if(type==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(value))invalid();
      if(type==='tel'&&(!/^[+\d().# \-x]+$/i.test(value)||value.replace(/\D/g,'').length<5))invalid();
      payload[name]=value;
    }
  }
  if(Object.keys(answers).some(key=>!allowed.has(key)))invalid();
  return payload;
}

import {descriptionSource} from './jobDescription.js';
import {greenhouseAnswers} from './greenhouseForm.js';
import {applicationPDF} from './resumeCenter.js';

const t=(zh,en)=>document.documentElement.lang==='en'?en:zh;
function el(tag,cls,...parts){
  const element=document.createElement(tag);
  if(cls)element.className=cls;
  element.append(...parts.filter(p=>p!=null));
  return element;
}
function literal(text){
  const span=el('span','',text||'');
  span.setAttribute('translate','no');
  return span;
}
function btn(text,action,primary=false){
  const b=el('button','qa-btn'+(primary?' qa-primary':''),text);
  b.type='button';b.onclick=action;return b;
}
function note(text){return el('p','qa-note',text);}
const labels={first_name:'名',last_name:'姓',preferred_name:'常用名',email:'邮箱',phone:'电话',resume:'简历',cover_letter_text:'求职信'};
function questionText(q){
  const name=el('span','ats-q-label',literal(q.label));
  if(document.documentElement.lang!=='en'&&labels[q.name])name.prepend(labels[q.name]+' · ');
  if(q.required)name.append(el('span','ats-required',t('必填','Required')));
  return name;
}
function overview(data){
  const required=data.questions.filter(q=>q.required);
  const summary=el('summary','',t('查看申请问题','View application questions'),
    el('span','',t('已读取 '+data.questions.length+' 项 · '+required.length+' 项必填',
      data.questions.length+' fields loaded · '+required.length+' required')));
  const items=el('ol','ats-items');
  for(const q of [...required,...data.questions.filter(q=>!q.required)]){
    const item=el('li','',questionText(q));
    if(q.type==='resume')item.append(note(t('请准备所选版本的 PDF 文件。','Have a PDF of your selected resume ready.')));
    if(q.description)item.append(note(literal(q.description)));
    if(q.options.length)item.append(note(literal(q.options.map(o=>o.label).join(' / '))));
    items.append(item);
  }
  return el('details','ats-overview',summary,
    note(t('问题按招聘方原文显示，必填项排在前面。','Original employer wording. Required fields are listed first.')),items);
}
function field(q,contact){
  const box=el('fieldset','ats-field',el('legend','',questionText(q)));
  if(q.description)box.append(note(literal(q.description)));
  if(q.type==='multi'){
    const checks=q.options.map(o=>{
      const input=el('input');input.type='checkbox';input.value=o.value;
      box.append(el('label','ats-option',input,literal(o.label)));
      return input;
    });
    return {box,first:checks[0],read:()=>checks.filter(c=>c.checked).map(c=>c.value)};
  }
  const control=el(q.type==='single'?'select':q.type==='textarea'?'textarea':'input','qa-input');
  control.setAttribute('translate','no');
  control.setAttribute('aria-label',q.label);
  control.name=q.name;control.required=q.required||['email','first_name','last_name'].includes(q.name);
  if(q.type==='single'){
    control.add(new Option(t('请选择','Choose an option'),''));
    for(const option of q.options)control.add(new Option(option.label,option.value));
    control.value='';
  }else{
    if(q.type==='textarea')control.rows=4;
    else control.type=q.type;
    control.maxLength=['first_name','last_name'].includes(q.name)?255:{textarea:16000,email:254,tel:60,text:1000}[q.type];
    if(q.name==='email'||q.name==='phone')control.value=contact[q.name]||'';
  }
  box.append(el('div','qa-label',control));
  return {box,first:control,read:()=>control.value.trim()};
}
function asBase64(bytes){
  let text='';
  for(let i=0;i<bytes.length;i+=24576)text+=String.fromCharCode(...bytes.subarray(i,i+24576));
  return btoa(text);
}
function reviewValue(question,value){
  if(!question.options.length)return value;
  const values=[value].flat().map(String);
  return question.options.filter(o=>values.includes(o.value)).map(o=>o.label).join(' / ');
}

// Fetch only the board and public job ID. Answers live in detached DOM
// fields until a separate review and an explicit user-initiated submission.
export async function officialApply(context){
  const {state,applications,job,dialog,body,footer,dismiss,heading,close,outlet,signal,documentForJob,contact}=context;
  const source=descriptionSource(job);
  if(!source?.greenhouse||location.protocol!=='https:'&&location.hostname!=='127.0.0.1'&&location.hostname!=='localhost')return;
  const url='/jobs/apply/'+source.token+'/'+source.id;
  const area=el('section','ats-area');
  const status=note(t('正在核对招聘方申请表…','Checking the employer’s application form…'));
  status.setAttribute('role','status');
  area.append(status);outlet.append(area);
  const loading=new AbortController();
  const abort=()=>loading.abort();
  signal.addEventListener('abort',abort,{once:true});
  const timeout=setTimeout(abort,8000);
  let data;
  try{
    const response=await fetch(url,{method:'GET',credentials:'omit',referrerPolicy:'no-referrer',
      cache:'no-store',redirect:'error',signal:loading.signal});
    if(response.status===410){
      status.textContent=t('招聘系统已不再列出此岗位，请先核对招聘官网。','This role is no longer listed by the hiring system. Check the employer’s site.');
      return;
    }
    if(!response.ok)throw Error();
    data=await response.json();
    if(data?.id!==source.id||typeof data.title!=='string'||!data.questions?.length||!data.revision)throw Error();
  }catch{
    status.textContent=t('暂时无法核对申请表，请在招聘网站查看。','Application questions are unavailable. Check the job site.');
    return;
  }finally{
    clearTimeout(timeout);signal.removeEventListener('abort',abort);
  }
  if(signal.aborted)return;
  const normalized=v=>v.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
  if(normalized(data.title)!==normalized(job.title)){
    status.textContent=t('招聘方已更新职位名称，请先查看最新招聘原文。','The employer changed the job title. Review the latest posting before applying.');
    return;
  }
  area.prepend(el('strong','ats-channel',t('招聘方申请表 · Greenhouse','Employer form · Greenhouse')));
  area.append(overview(data));
  if(data.enabled!==true||data.blocked||data.extra||!data.company){
    status.textContent=data.extra||data.blocked?
      t('部分问题或声明须在官网核对。下方仅列出可读取的申请项。','This form includes additional steps. Check the full form on the job site.'):
      t('此岗位需在招聘网站提交，可先查看必填项。','Apply on the job site. You can review the required fields here.');
    return;
  }
  if(!state.applicationOwner){
    status.textContent=t('此岗位支持站内投递。请先登录并验证账号邮箱，再打开本职位。','Direct apply is available. Sign in and verify your account email, then reopen this role.');
    return;
  }
  const owner=state.applicationOwner;
  status.textContent=t('可在 JobWin 投递。你会先看到要发送的内容。','Apply here and review everything before you send.');
  const enter=btn(t('站内投递','Apply here'),start,true);
  enter.classList.add('ats-start');
  area.append(enter);
  footer.querySelector('.qa-note').textContent=t('也可以去招聘网站投递。打开链接不会发送申请。','You can also apply on the job site. Opening it does not submit an application.');
  const external=footer.querySelector('.qa-out');
  external?.classList.remove('qa-primary');
  const title=heading.textContent;
  function start(){
    const doc=documentForJob();
    if(!doc||doc.needsReview){
      status.textContent=t('请先在简历中心保存并核对一份简历。','Save and review a resume in the resume center first.');
      return;
    }
    const oldBody=Array.from(body.childNodes),oldFooter=Array.from(footer.childNodes);
    const top=body.scrollTop;
    const target=el('div','ats-target',el('strong','',literal(data.company)),el('div','',literal(data.title)),
      note(el('span','',t('简历 · ','Resume · '),literal(doc.title),' · PDF')));
    const form=el('form','ats-form');
    form.autocomplete='off';
    form.onsubmit=event=>event.preventDefault();
    const inputs=new Map(),profile=contact();
    for(const q of data.questions){
      if(q.type==='resume')continue;
      const control=field(q,profile);
      inputs.set(q.name,control);form.append(control.box);
    }
    const message=note('');message.setAttribute('role','alert');message.classList.add('qa-warn');
    const back=btn(t('返回准备','Back'),()=>{
      body.replaceChildren(...oldBody);footer.replaceChildren(...oldFooter);
      heading.textContent=title;body.scrollTop=top;enter.focus({preventScroll:true});
    });
    const review=btn(t('核对申请','Review application'),reviewForm,true);
    function stage(label,nodes,description,...buttons){
      heading.textContent=label;
      body.replaceChildren(target,...nodes);body.scrollTop=0;
      footer.replaceChildren(message,note(description),el('div','qa-actions',...buttons));
      heading.tabIndex=-1;heading.focus({preventScroll:true});
    }
    function edit(){
      message.textContent='';
      stage(t('填写申请','Application form'),[form],
        t('请按原文作答。职位相关问题不会代选，答案只在本次填写时保留。','Answer the original employer questions. No choices are preselected. Answers stay in this form.'),back,review);
    }
    edit();
    async function reviewForm(){
      message.textContent='';
      if(!form.reportValidity())return;
      const answers={};
      for(const [key,c] of inputs){
        const value=c.read();
        answers[key]=value;
        if(data.questions.find(q=>q.name===key)?.required&&!value.length){
          message.textContent=t('请填写全部必填项。','Complete all required fields.');
          c.first.focus();return;
        }
      }
      let validated;
      try{validated=greenhouseAnswers(data,answers);}catch{
        message.textContent=t('请检查必填项、邮箱、电话及答案格式。','Check required fields, email, phone and choices.');return;
      }
      review.disabled=back.disabled=true;
      form.inert=true;
      message.textContent=t('正在本机生成简历…','Preparing your PDF on this device…');
      let bytes;
      try{
        bytes=await applicationPDF(doc);
        if(bytes.length>2850000)throw Error();
      }catch{
        message.textContent=t('PDF 生成失败或超过 2.85 MB，请精简简历或在官网投递。','PDF could not be created or exceeds 2.85 MB. Shorten it or use the job site.');return;
      }finally{review.disabled=back.disabled=false;form.inert=false;}
      if(signal.aborted)return;
      const preview=btn(t('下载本次投递的 PDF','Download the attached PDF'),()=>{
        const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
        const a=el('a');a.href=url;a.download='Resume.pdf';dialog.append(a);a.click();a.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
      });
      const list=el('dl','ats-review');
      for(const q of data.questions){
        if(!Object.hasOwn(validated,q.name))continue;
        list.append(el('dt','',literal(q.label)),el('dd','',literal(reviewValue(q,validated[q.name]))));
      }
      message.textContent='';
      const modify=btn(t('修改答案','Edit answers'),edit);
      const submit=btn(t('确认投递','Submit application'),send,true);
      submit.classList.add('ats-submit');
      stage(t('确认投递内容','Review your application'),[preview,list],
        t('确认后，JobWin 将把上述回答及 PDF 简历通过 Greenhouse 提交给所示雇主。','By submitting, you send these answers and the PDF resume to the employer shown above via Greenhouse.'),modify,submit);
      let sending=false;
      async function send(){
        if(sending||signal.aborted)return;
        sending=submit.disabled=modify.disabled=dismiss.disabled=true;
        const cancel=dialog.oncancel;
        dialog.oncancel=event=>event.preventDefault();
        message.textContent=t('正在提交，请勿关闭页面…','Submitting. Please keep this page open…');
        let result,ok=false;
        try{
          const response=await fetch(url,{method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',
            referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},
            body:JSON.stringify({confirm:true,owner,job:job.id,answers,revision:data.revision,pdf:asBase64(bytes)})});
          result=await response.json();
          ok=response.ok&&result?.status==='accepted'&&Number.isFinite(result.time);
        }catch{/* Never retry an uncertain application. */}
        dialog.oncancel=cancel;dismiss.disabled=false;message.textContent='';
        if(ok){
          let logged=false;
          if(!result.prior)try{logged=applications.accepted(job,doc,result);}catch{}
          const detail=result.prior?t('该岗位已有成功回执，本次未重复提交。请核对「我的申请」。','An earlier submission was accepted. No duplicate was sent. Check your records.'):
            logged?t('招聘系统已接收。请在「我的申请」查看记录，并留意账号同步状态。','The hiring system accepted your application. Check your application record and sync status.'):
              t('招聘系统已接收，但记录未保存。请手动补录，不要重复投递。','The hiring system accepted your application. Log it manually without resubmitting.');
          stage(t('招聘系统已接收','Application received'),[el('p','ats-success',detail)],
            t('后续进度以招聘方通知为准。','Watch for updates from the employer.'),btn(t('完成','Done'),close,true));
          return;
        }
        if(result?.code==='answers'){
          edit();message.textContent=t('部分答案格式不符合要求，请核对后重试。','Check the format of your answers and try again.');return;
        }
        const stopped=['verify','session','signin','changed','closed','rejected','disabled','recorded','invalid','size','lock','unavailable'].includes(result?.code);
        stage(stopped?t('未提交成功','Not submitted'):t('提交结果待核实','Outcome unconfirmed'),[],
          stopped?t('请检查账号、申请记录及最新官网要求。未新增已申请记录。','Check your account, records and the latest job form. No new application was recorded.'):
            t('未得到明确回执。请先向招聘方核实，避免重复投递。','No definitive receipt. Check with the employer before trying again.'),btn(t('关闭','Close'),close));
      }
    }
  }
}

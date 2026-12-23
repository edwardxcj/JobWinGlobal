import { resumeData } from './resumeData.js';
import { downloadResume } from './resumeCenter.js';
import { makeQuickMatcher } from './quickMatch.js';
import { jobDescription } from './jobDescription.js';
import { officialApply } from './officialApply.js';

// Matching and preparation stay in the current tab. A separate review
// step handles submissions for employers that authorized JobWin.
const english=()=>document.documentElement.lang==='en';
const t=(zh,en)=>english()?en:zh;
function node(tag,cls,...children){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  el.append(...children.filter(part=>part!=null));
  return el;
}
function button(label,run,cls='qa-btn'){
  const el=node('button',cls,label);
  el.type='button';
  el.onclick=run;
  return el;
}
function link(label,href,cls='qa-btn',external=false){
  const el=node('a',cls,label);
  el.href=href;
  if(external){el.target='_blank';el.rel='noopener noreferrer';}
  return el;
}
function label(text,field){
  return node('label','qa-label',node('span','',text),field);
}
function input(name,value,maxLength,placeholder=''){
  const el=node(name==='intro'?'textarea':'input','qa-input');
  el.name=name;
  el.autocomplete='off';
  el.maxLength=maxLength;
  el.value=(value||'').slice(0,maxLength);
  el.placeholder=placeholder;
  if(name==='intro')el.rows=3;
  el.setAttribute('translate','no');
  return el;
}
function select(items,current){
  const el=node('select','qa-input');
  el.setAttribute('translate','no');
  for(const [value,title] of items)el.add(new Option(title,value));
  el.value=current;
  return el;
}
function status(){
  const el=node('p','qa-note');
  el.setAttribute('role','status');
  return el;
}
function source(job){
  try{
    const url=new URL(job.url);
    return url.protocol==='https:'&&!url.username&&!url.password?url:null;
  }catch{return null;}
}
function posting(job){
  const part=(kind,text)=>{
    const field=node(kind==='title'?'h3':'span','',text||'');
    field.dataset.jwJob=kind;
    return field;
  };
  return node('div','qa-post',part('title',job.title),
    node('div','qa-meta',part('company',job.company),part('location',job.location)));
}
function evidence(fit){
  const el=node('div','qa-evidence');
  if(fit.reasons.length)el.append(node('div','qa-reasons',...fit.reasons.map(r=>node('span','',r))));
  if(fit.gaps.length)el.append(node('p','qa-note',fit.gaps.join(' · ')));
  return el;
}
const personal=['name','email','phone','web','availability','salary','authorization','intro'];
const expired=job=>Date.parse(job.deadline)<=Date.now();
const nonempty=values=>Object.fromEntries(Object.entries(values).filter(([,v])=>v));
const primary='qa-btn qa-primary';

export function createQuickApply({state,applications,signal,openings,tailor,detail,selectedResumeId}){
  const panel=node('section','qa-panel');
  panel.id='jw-match-panel';
  const account=state.resumeScope==='account';
  let library;
  try{library=resumeData.library(state.get('resumeDraft',null));}
  catch{library={items:[]};}
  const docs=library.items.filter(resumeData.populated);
  const profile=()=>state.get('applyProfile',{})||{};
  const initial=profile();
  let doc=[selectedResumeId,initial.resumeId,library.activeId].map(id=>docs.find(cv=>cv.id===id)).find(Boolean)||docs[0];
  let preferences={role:initial.role||'',city:initial.city||'',mode:initial.mode||''};
  let active=false,writing=false,closeModal,sequence=0,delay,shown=8,expanded=false;
  const drafts=new Map();
  function picker(current){
    const el=select(docs.map(cv=>[cv.id,cv.title==='未命名简历'?t('未命名简历','Untitled resume'):cv.title]),current?.id);
    el.name='resumeId';
    return el;
  }
  async function store(value,feedback,trigger){
    if(writing)return false;
    writing=trigger.disabled=true;
    feedback.textContent=t('正在保存…','Saving…');
    let ok=false;
    try{ok=await state.writeApplyProfile(nonempty(value));}catch{}
    writing=trigger.disabled=false;
    feedback.textContent=ok?(account?t('已保存到当前账号。','Saved to your account.'):t('已在本页暂存，刷新后清除。','Saved for this visit. Refreshing clears it.')):
      t('保存失败，请检查连接后重试。','Could not save. Check your connection and try again.');
    return ok;
  }
  function build(){
    clearTimeout(delay);
    const token=++sequence;
    if(!active||signal?.aborted)return;
    const settings=node('div','qa-settings',node('h2','',t('求职偏好','Job preferences')));
    const results=node('div','qa-results');
    panel.replaceChildren(settings,results);
    const center=link(t('前往简历中心','Open resume center'),'#resume','qa-link');
    if(!doc){
      settings.remove();
      results.classList.add('qa-start');
      results.append(node('div','qa-empty',node('h2','',t('用简历找合适的职位','Find jobs that fit your resume')),
        node('p','qa-note',t('在简历中心导入或填写简历，保存后点「匹配职位」。匹配在本机完成。','Import or create a resume, save it, then select Find matches. Matching runs on this device.')),
        link(t('添加简历','Add a resume'),'#resume',primary)));
      return;
    }
    const cv=picker(doc);
    const glance=node('span','qa-glance');
    const change=node('span','qa-toggle-label');
    const toggle=button('',()=>{expanded=!expanded;updateSummary();},'qa-toggle');
    settings.id='qa-preferences';
    toggle.setAttribute('aria-controls',settings.id);
    toggle.append(glance,change);
    panel.prepend(toggle);
    function updateSummary(){
      settings.classList.toggle('qa-expanded',expanded);
      toggle.setAttribute('aria-expanded',String(expanded));
      change.textContent=expanded?t('收起','Hide'):t('调整偏好','Edit preferences');
      glance.textContent=[preferences.role||doc.contact.target||doc.title,preferences.city,preferences.mode?mode.selectedOptions[0]?.textContent:''].filter(Boolean).join(' · ');
    }
    const role=input('role',preferences.role,100,doc.contact.target||t('例如，数据分析师','e.g. Data analyst'));
    const city=input('city',preferences.city,100,t('不限城市','Any city'));
    const mode=select([['',t('不限方式','Any arrangement')],['remote',t('远程','Remote')],['hybrid',t('混合办公','Hybrid')],['onsite',t('现场办公','On-site')]],preferences.mode);
    mode.name='mode';
    const feedback=status();
    const save=button(account?t('保存偏好','Save preferences'):t('本次记住偏好','Keep for this visit'),async()=>{
      const base=profile();
      const same=!base.resumeId||base.resumeId===doc.id;
      if(!same&&personal.some(k=>base[k])&&!window.confirm(t('切换默认简历会清除旧版本的常用资料，继续吗？','Changing your default resume clears saved answers for the previous version. Continue?')))return;
      if(await store({...(same?base:{}),...preferences,resumeId:doc.id},feedback,save)){
        if(!same)drafts.clear();
        if(toggle.offsetWidth){expanded=false;updateSummary();toggle.focus({preventScroll:true});change.textContent=account?t('已保存 · 调整','Saved · Edit'):t('已暂存 · 调整','Kept · Edit');}
      }
    });
    const count=status();
    const list=node('div','qa-list');
    const more=button(t('查看更多匹配职位','Show more matches'),()=>{shown+=8;render();});
    more.hidden=true;
    let matches=[];
    function render(){
      list.replaceChildren();
      if(!matches.length){
        const reset=button(t('放宽条件','Reset preferences'),()=>{
          preferences={role:'',mode:'',city:''};shown=8;build();
        });
        list.append(node('div','qa-empty',
          node('h3','',t('暂时没有找到合适的职位','No matching roles yet')),
          node('p','qa-note',t('试试更通用的岗位名称，或放宽城市和办公方式。','Try a broader job title or remove location and work arrangement filters.')),
          preferences.role||preferences.city||preferences.mode?reset:null));
      }
      for(const {job,fit} of matches.slice(0,shown)){
        const prepare=button(t('快速投递','Quick apply'),()=>open(job),primary+' qa-launch');
        prepare.setAttribute('aria-haspopup','dialog');
        const original=link(t('查看原文 ↗','View posting ↗'),job.url,'qa-link',true);
        const actions=node('div','qa-actions',original,prepare);
        list.append(node('article','qa-card',posting(job),evidence(fit),detail(job),actions));
      }
      more.hidden=matches.length<=shown;
    }
    let revision=0;
    function rank(wait=0){
      updateSummary();
      const current=++revision;
      clearTimeout(delay);
      count.textContent=t('正在本机匹配…','Finding matches on this device…');
      list.replaceChildren();
      more.hidden=true;
      delay=setTimeout(async()=>{
        const stale=()=>current!==revision||token!==sequence||signal?.aborted;
        if(stale())return;
        const score=makeQuickMatcher(doc,preferences,english());
        const jobs=openings(),found=[],seen=new Set();
        let start=performance.now();
        for(let i=0;i<jobs.length;i++){
          if(i%300===0&&performance.now()-start>16){
            await new Promise(resolve=>setTimeout(resolve,0));
            if(stale())return;
            start=performance.now();
          }
          const job=jobs[i];
          if(!job.id||seen.has(job.id)||expired(job))continue;
          const fit=score(job);
          if(!fit.eligible||!source(job))continue;
          const prior=applications.findFor(job);
          if(prior&&prior.status!=='准备投递')continue;
          seen.add(job.id);
          found.push({job,fit});
        }
        if(stale())return;
        matches=found.sort((a,b)=>b.fit.score-a.fit.score||(b.job.stamp||0)-(a.job.stamp||0));
        count.textContent=t('找到 '+matches.length+' 个匹配职位',matches.length+(matches.length===1?' match':' matches'));
        render();
      },wait);
    }
    cv.onchange=()=>{
      doc=docs.find(item=>item.id===cv.value);
      role.placeholder=doc.contact.target||t('例如，数据分析师','e.g. Data analyst');
      shown=8;feedback.textContent='';rank();
    };
    role.oninput=city.oninput=mode.onchange=()=>{
      preferences={role:role.value.trim(),city:city.value.trim(),mode:mode.value};
      feedback.textContent='';shown=8;rank(220);
    };
    settings.append(label(t('使用简历','Resume'),cv),label(t('目标岗位','Job title'),role),
      label(t('期望城市','Preferred city'),city),label(t('办公方式','Work arrangement'),mode),save,feedback,
      node('p','qa-note',t('本机匹配全部已载入职位，不受地图筛选影响。','Matching runs on this device across all loaded jobs, regardless of map filters.')),center);
    results.append(node('div','qa-summary',node('h2','',t('为你推荐','Suggested roles')),count),
      node('p','qa-note',t('按匹配程度排序，已投职位自动隐藏。投递前请核对职位是否仍开放。','Ranked by relevance. Jobs you’ve applied to are hidden. Check that the role is still open.')),list,more);
    rank();
  }


  function open(job){
    closeModal?.();
    const original=applications.findFor(job);
    const submitted=original&&original.status!=='准备投递';
    const target=source(job);
    const dialog=node('dialog','qa-modal');
    dialog.setAttribute('aria-labelledby','qa-title');
    const controller=new AbortController();
    const opener=document.activeElement;
    let cv=(selectedResumeId&&doc?.id===selectedResumeId?doc:null)||docs.find(item=>item.id===original?.resumeId)||doc;
    let description=job.description||'';
    function finish(){
      controller.abort();
      dialog.remove();
      if(closeModal===close)closeModal=null;
      if(opener?.isConnected)opener.focus({preventScroll:true});
    }
    function close(){
      if(dialog.open&&dialog.close)dialog.close();
      if(!controller.signal.aborted)finish();
    }
    closeModal=close;
    dialog.onclose=()=>{if(!controller.signal.aborted)finish();};
    dialog.oncancel=event=>{event.preventDefault();close();};
    const heading=node('h2','',t('快速投递','Quick apply'));
    heading.id='qa-title';
    const dismiss=button('×',close,'qa-close');
    dismiss.setAttribute('aria-label',t('关闭','Close'));
    const header=node('header','qa-head',heading,dismiss);
    const body=node('div','qa-body',posting(job));
    const footer=node('footer','qa-footer');
    const info=node('div','qa-info');
    const matching=node('div','qa-check');
    const fields=node('div','qa-fields');
    dialog.append(header,body,footer);
    if(original){
      const tag=node('span','',original.status);
      const edit=button(t('查看记录','View record'),()=>{close();applications.open(original);},'qa-link');
      body.append(node('div','qa-duplicate',
        node('div','',node('strong','',t('已有申请记录 · ','Application on file · '),tag),
          node('p','qa-note',submitted?t('请先核对进度，避免重复投递。','Check your status before applying again.'):t('完成投递后，将更新这条记录。','Your existing record will be updated after confirmation.'))),edit));
    }
    function check(){
      matching.replaceChildren();
      if(!cv)return;
      const fit=makeQuickMatcher(cv,preferences,english())({...job,description});
      matching.append(evidence(fit));
      if(!fit.reasons.length)matching.prepend(node('p','qa-note',t('简历中暂未找到明确的匹配依据。','No clear match found in this resume yet.')));
      if(!fit.titleOnly&&!fit.gaps.length)matching.append(node('p','qa-note',t('请再核对招聘原文中的任职要求。','Review the full requirements in the posting.')));
    }
    function prepare(){
      info.replaceChildren();fields.replaceChildren();
      check();
      if(cv){
        const choice=picker(cv);
        choice.onchange=()=>{cv=docs.find(item=>item.id===choice.value);prepare();info.querySelector('select')?.focus();};
        const note=status();
        function download(kind,title){
          const trigger=button(title,async()=>{
            trigger.disabled=true;
            try{
              note.textContent=t('正在生成文件…','Preparing file…');
              await downloadResume(cv,kind);
              note.textContent=t('已生成文件，请查看浏览器下载列表。','File ready. Check your downloads.');
            }catch{note.textContent=t('下载失败，请在简历中心重试。','Download failed. Try again in the resume center.');}
            finally{trigger.disabled=false;}
          },'qa-btn qa-download');
          return trigger;
        }
        const edit=button(t('调整简历','Tailor resume'),()=>{close();tailor({...job,description},cv.id);},'qa-link');
        info.append(label(t('投递简历','Resume for this job'),choice),
          node('div','qa-actions',cv.needsReview?null:download('pdf',t('下载 PDF','Get PDF')),
            cv.needsReview?null:download('docx',t('下载 Word','Get Word')),edit),note);
        if(cv.needsReview)note.textContent=t('请先在简历中心核对导入内容，避免导出不完整。','Review the imported text in the resume center before downloading.');
      }else{
        info.append(node('p','qa-note',t('暂无已保存的简历，可以先添加，也可以直接前往招聘网站。','No saved resume yet. Add one or continue to the job site.')),
          button(t('为此岗位准备简历','Create a resume for this job'),()=>{close();tailor({...job,description});},'qa-link'));
      }
      const key=cv?.id||'';
      const stored=profile();
      const same=!stored.resumeId||stored.resumeId===key;
      const values=drafts.get(key)||{};
      if(!drafts.has(key)){
        for(const name of personal)values[name]=(same&&stored[name])||cv?.contact[name]||
          (name==='intro'?cv?.groups.summary?.[0]?.details:'')||'';
        drafts.set(key,values);
      }
      const feedback=status(),missing=node('p','qa-note');
      const inputs={};
      const specs=[
        ['name',t('姓名','Full name'),120],['email',t('邮箱','Email'),180],
        ['phone',t('电话','Phone'),60],['web',t('个人主页或作品集','Portfolio or website'),300],
        ['availability',t('到岗时间','Availability'),120],['salary',t('期望薪资（注明币种和周期）','Expected pay, currency and period'),120],
        ['authorization',t('工作许可 / 签证要求','Work authorization / sponsorship'),180],
        ['intro',t('自我介绍','Short introduction'),1200],
      ];
      function update(){
        const empty=specs.slice(0,3).filter(([name])=>!inputs[name].value.trim()).map(([,title])=>title);
        missing.textContent=empty.length?t('可补充'+empty.join('、')+'，也可到官网填写。','You can add your '+empty.map(item=>item.toLowerCase()).join(', ')+' here or on the job site.'):
          t('常用联系方式已填写，实际必填项以招聘页面为准。','Contact details are ready. Check the posting for required fields.');
        missing.classList.toggle('qa-warn',!!empty.length);
      }
      function field([name,title,max]){
        const control=inputs[name]=input(name,values[name],max,t('选填','Optional'));
        control.id='qa-'+name;
        control.inputMode=name==='email'?'email':name==='phone'?'tel':'text';
        const copy=button(t('复制','Copy'),async()=>{
          try{
            await navigator.clipboard.writeText(control.value.trim());
            feedback.textContent=t('已复制','Copied')+' · '+title;
            copy.textContent=t('已复制','Copied');
          }catch{
            control.focus();control.select();
            feedback.textContent=t('已选中文字，请手动复制。','Text selected. Copy it manually.');
          }
        },'qa-copy');
        copy.setAttribute('aria-label',t('复制','Copy ') + title);
        copy.disabled=!control.value.trim();
        control.oninput=()=>{
          values[name]=control.value;copy.disabled=!control.value.trim();
          copy.textContent=t('复制','Copy');feedback.textContent='';update();
        };
        const caption=node('label','',title);
        caption.htmlFor=control.id;
        return node('div','qa-label qa-'+name,node('div','qa-caption',caption,copy),control);
      }
      const contacts=node('div','qa-grid',...specs.slice(0,4).map(field));
      const answers=node('details','qa-answers',node('summary','',t('常用回答 · 到岗时间、薪资、工作许可等','More answers · availability, pay and work authorization')),
        node('p','qa-note',t('请按岗位和工作地亲自核对薪资、工作许可及个人介绍。','Review pay, work authorization and your introduction for each role and location.')),
        node('div','qa-grid',...specs.slice(4).map(field)));
      const clear=button(t('清除常用资料','Clear saved details'),async()=>{
        if(!window.confirm(t('清除保存的申请资料？简历和申请记录会保留。','Clear saved answers? Resumes and application records will stay intact.')))return;
        const {role,city,mode,resumeId}=profile();
        if(await store({role,city,mode,resumeId},feedback,clear)&&!controller.signal.aborted){
          drafts.clear();prepare();
          fields.querySelector('[role=status]').textContent=t('常用资料已清除。简历中的信息仍会显示。','Saved answers cleared. Details from the resume are still shown.');
        }
      },'qa-link');
      clear.hidden=!personal.some(name=>stored[name]);
      const save=button(account?t('保存为常用资料','Save for future applications'):t('本次复用资料','Keep for this visit'),async()=>{
        if(inputs.email.value.trim()&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inputs.email.value.trim())){
          feedback.textContent=t('请检查邮箱格式。','Check the email address.');inputs.email.focus();return;
        }
        if(!same&&personal.some(k=>stored[k])&&!window.confirm(t('用本版资料替换此前保存的常用资料？','Replace saved answers with the details for this resume?')))return;
        const {role,city,mode}=profile();
        const next={role,city,mode,resumeId:key};
        for(const name of personal)next[name]=inputs[name].value.trim();
        if(await store(next,feedback,save))clear.hidden=!personal.some(name=>next[name]);
      });
      fields.append(node('h3','',t('申请资料','Application details')),missing,contacts,answers,
        node('p','qa-note',account?t('保存会将以上资料和常用回答同步到当前账号，不改动简历。','Saving syncs these details and answers to your account. It won’t change your resume file.'):
          t('仅在本页暂存，刷新或登录后清除。不会改动简历。','Details stay in this tab until you refresh or sign in. Your resume file stays unchanged.')),
        node('div','qa-actions',save,clear),feedback);
      update();
    }
    prepare();
    const outlet=node('div','ats-outlet');
    body.append(info,matching,outlet,fields);
    const notice=node('p','qa-note',t('请在招聘网站完成提交。打开链接不会发送资料或记录为已申请。','Submit on the job site. Opening it won’t send your details or log an application.'));
    const actions=node('div','qa-actions');
    if(!submitted){
      const confirm=button(t('我已在官网投递','I’ve applied'),()=>{
        close();applications.open(job,cv?{id:cv.id,title:cv.title}:null,true);
      });
      confirm.classList.add('qa-confirm');
      actions.append(confirm);
    }
    if(target&&!expired(job)){
      const go=link(submitted?t('查看职位 ↗','View job ↗'):t('前往招聘网站 ↗','Continue to job site ↗'),target.href,primary+' qa-out',true);
      go.title=target.hostname;
      actions.append(go);
    }else notice.textContent=t('此职位已截止或没有有效链接。','This job has closed or has no valid link.');
    footer.append(notice,actions);
    if(!submitted&&target&&!expired(job))officialApply({
      state,applications,job,dialog,body,footer,dismiss,heading,close,outlet,signal:controller.signal,
      documentForJob:()=>cv,contact:()=>({email:fields.querySelector('#qa-email')?.value,phone:fields.querySelector('#qa-phone')?.value}),
    });
    document.body.append(dialog);
    if(dialog.showModal)dialog.showModal();else dialog.open=true;
    jobDescription(job,controller.signal).then(text=>{
      if(!controller.signal.aborted&&text){description=text;check();}
    });
  }
  function changed(){if(active)build();}
  const language=document.getElementById('jw-language');
  language?.addEventListener('click',changed);
  signal?.addEventListener('abort',()=>{
    ++sequence;clearTimeout(delay);
    closeModal?.();drafts.clear();
    language?.removeEventListener('click',changed);
  },{once:true});
  return {panel,open,changed,active(on){active=on;build();}};
}

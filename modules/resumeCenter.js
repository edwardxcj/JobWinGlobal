import { confirmUI } from './language.js';
import { resumeStyle } from './resumeStyle.js';
import { resumePlan } from './resumePlan.js';
import { resumeVersions } from './resumeVersions.js';
import { resumeMock } from './resumeMock.js';
import { resumeReview } from './resumeReview.js';
import { resumeData } from './resumeData.js';
import { resumeLayout } from './resumeLayout.js';
import { resumeWord } from './resumeWord.js';
import { resumePdf } from './resumePdf.js';
import { resumeAssistant } from './resumeAssistant.js';

// Small scoped DOM helpers. Imported text and names always go through text nodes.
function node(tag,cls,...children){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  el.append(...children.flat().filter(c=>c!==null&&c!==undefined));
  return el;
}
function svg(tag,attrs){
  const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
  for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
  return el;
}
const data=resumeData;
const paths={
  spark:'M10 4l2.3 6.6L19 13l-6.7 2.4L10 22l-2.4-6.6L1 13l6.6-2.4zM19 2v6M16 5h6',
  scan:'M3 8V4h5M16 4h5v4M21 16v4h-5M8 20H3v-4M7 9h10M7 13h7M7 16h4',
  translate:'M3 5h12M9 2v3M13 5Q12 13 3 16M6 8q2 5 7 7M13 21l4.5-12L22 21M15 17h5',
  ats:'M5 6h14M5 11h7M5 16h4M12 16l3 3 6-7',
  folder:'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18',
  new:'M12 5v14M5 12h14', save:'M4 3h13l4 4v13H4zM8 3v6h8V3M8 20v-7h9v7',
  file:'M6 3h8l5 5v13H5V3zM14 3v6h5M9 13h6M9 17h5',
  down:'M6 9l6 6 6-6', up:'M6 15l6-6 6 6',next:'M9 6l6 6-6 6',prev:'M15 6l-6 6 6 6',
  download:'M12 3v12M7 10l5 5 5-5M4 15v5h16v-5',
  edit:'M14 6l4 4M4 20l5-1L21 7l-4-4L5 15z',import:'M12 16V4M7 9l5-5 5 5M4 15v5h16v-5',
  practice:'M21 12a8 8 0 0 1-8 8H4l1.5-4A8.5 8.5 0 1 1 21 12zM9 10h6M9 14h4',
  remove:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',
  copy:'M9 8h12v13H9zM5 16H3V3h12v2',close:'M6 6l12 12M6 18L18 6',
  check:'M4 12l5 5L20 6',expand:'M4 10V4h6M14 4h6v6M20 14v6h-6M10 20H4v-6',
  eye:'M2 12Q12-3 22 12Q12 27 2 12ZM15 12A3 3 0 1 1 9 12A3 3 0 1 1 15 12',
};
function icon(name){
  const art=svg('svg',{viewBox:'0 0 24 24',width:17,height:17,fill:'none',stroke:'currentColor','stroke-width':1.85,
    'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'});
  art.append(svg('path',{d:paths[name]}));
  return art;
}
function btn(label,glyph,fn,cls=''){
  const el=node('button','rc-btn '+cls,glyph?icon(glyph):null,label);
  el.type='button';
  el.addEventListener('click',fn);
  return el;
}
function tool(label,glyph,fn){
  const el=btn('',glyph,fn,'rc-icon');
  el.setAttribute('aria-label',label);
  el.title=label;
  return el;
}
const id=s=>'jw-resume-'+s;
const templateName=k=>data.templates.find(t=>t[0]===k)[1];
function mini([key,,,ink]){
  const paper=svg('svg',{viewBox:'0 0 44 58',width:44,height:58,'aria-hidden':'true',class:'rc-mini'});
  const rect=(x,y,w,h,fill)=>paper.append(svg('rect',{x,y,width:w,height:h,rx:.45,fill}));
  const centered=['classic','formal'].includes(key);
  const full=key==='executive', dark=full?'#fff':ink;
  if(full)rect(0,0,44,15,'#152947');
  if(key==='campus'||key==='editorial')rect(0,0,44,2,ink);
  if(key==='minimalInk')rect(5,13,11,1,ink);
  if(key==='timeline')rect(2,18,1,33,ink);
  if(key==='corporate')rect(4,4,2,8,ink);
  const start=centered?15:key==='corporate'?8:5;
  rect(start,5,14,2.5,dark);
  rect(centered?10:start,10,centered?24:18,1,full?'#cad6ec':'#9baabc');
  if(key==='formal')rect(4,14,36,1,ink);
  for(const y of [18,31,44]){
    if(key==='corporate')rect(4,y-1,36,4,'#e4efff');
    if(key==='campus')rect(4,y-1,1.8,4,ink);
    if(key==='timeline')rect(1,y,3,3,ink);
    rect(key==='campus'?8:5,y,12,1.7,ink);
    if(['classic','executive','global'].includes(key))rect(19,y+1,20,.6,ink);
    rect(5,y+4,34,1.3,'#bdc9dc');
    rect(5,y+7,y===31?31:25,1.2,'#d2dce8');
  }
  return paper;
}
function measureText(){
  const ctx=typeof window.CanvasRenderingContext2D==='function'&&document.createElement('canvas').getContext('2d');
  return (str,size,bold,font)=>{
    if(!ctx)return Array.from(str).reduce((n,c)=>n+(c.charCodeAt(0)<128 ? 0.56 : 1)*size,0);
    ctx.font=(bold?'700 ':'400 ')+size+'px '+font;
    return ctx.measureText(str).width;
  };
}
function drawPage(ops,page,total){
  const paper=svg('svg',{viewBox:'0 0 595 842',class:'rc-sheet',role:'img','aria-label':'简历预览，第 '+page+' 页，共 '+total+' 页'});
  for(const op of ops){
    const {x,y,color:fill}=op;
    if(op.type==='rect')paper.append(svg('rect',{x,y,width:op.w,height:op.h,fill}));
    else{
      const t=svg('text',{x,y,fill,'font-size':op.size,'font-weight':op.bold?700:400,'font-family':op.font,'xml:space':'preserve'});
      t.textContent=op.text;
      paper.append(t);
    }
  }
  return paper;
}
function saveFile(bytes,type,title,ext){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob([bytes],{type}));
  link.download=(title.replace(/[\\/:*?"<>|\u0000-\u001f\u202a-\u202e]/g,' ').trim()||'JobWin')+'.'+ext;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}

export async function applicationPDF(doc){
  if(!doc||doc.needsReview||!data.populated(doc))throw Error('Review the resume first');
  return resumePdf(resumeLayout(data.model(doc),measureText()));
}

export async function downloadResume(doc,kind,measure=measureText()){
  const current=data.model(doc);
  const fileName=doc.title.trim()&&doc.title!=='未命名简历'?doc.title:[current.name,current.target].filter(Boolean).join('-')||'个人简历';
  const bytes=kind==='pdf'?await resumePdf(resumeLayout(current,measure)):await resumeWord(current);
  const type=kind==='pdf'?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  saveFile(bytes,type,fileName,kind);
  return fileName;
}

export function mountResumeCenter(container,state,market,signal,coach){
  const scope=state.resumeScope||'local';
  const scopeNote=scope==='guest'?'访客简历仅留在当前页面，刷新或登录前请先下载。':
    scope==='account'?'保存时同步简历及最近 5 次历史。新导入的原文默认不保存。':'手动保存的简历保存在此浏览器。';
  let library;
  try{library=data.library(state.get('resumeDraft',null));}
  catch(error){container.replaceChildren(node('p','rc-error',error.message));return;}
  const linked=library.items.find(d=>d.id===(coach.intent?.job.resumeId||coach.intent?.selectedResumeId));
  let doc=data.normalize(linked||library.items.find(d=>d.id===library.activeId),market);
  let dirty=false,saving=false,downloading=false,importer=null,tab='edit',page=0,pages=[],timer;
  let source=doc.text,original=source,candidate=null,reviewReady=false;
  const measure=measureText();
  const shell=node('div','jw-tool rc-center');
  const message=node('div','rc-message');
  message.setAttribute('role','status');
  const alert=(s='',error=false)=>{
    message.textContent=s;
    message.classList.toggle('rc-error',error);
  };
  const title=node('input','rc-title');
  title.type='text';
  title.id=id('title');
  title.setAttribute('aria-label','简历名称');
  title.placeholder='未命名简历';
  title.maxLength=70;
  title.autocomplete='off';
  title.oninput=()=>{doc.title=title.value;mark(false);};
  title.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();saveButton.click();}};
  const showName=()=>{title.value=doc.title==='未命名简历'?'':doc.title;};
  const status=node('span','rc-status');
  status.setAttribute('role','status');
  const libraryButton=btn('我的简历','folder',()=>openList());
  const count=node('span','rc-count');
  libraryButton.append(count);
  const newButton=btn('新建简历','new',()=>start(data.normalize({},market),'edit'),'rc-soft');
  const saveButton=btn('保存简历','save',()=>save(),'rc-primary');
  saveButton.id=id('save');
  const word=btn('Word','file',()=>download('docx'));
  word.id=id('word');
  word.title='下载可编辑的 Word 文档';
  const pdf=btn('下载 PDF','download',()=>download('pdf'));
  pdf.id=id('pdf');
  const toolbar=node('div','rc-toolbar',
    node('div','rc-document',icon('file'),title,tool('修改简历名称','edit',()=>{title.focus();title.select();})),
    status,node('div','rc-exports',saveButton,pdf,word));
  const top=node('header','rc-top',node('div','rc-heading',node('h1','','简历中心'),node('p','',scopeNote)),
    node('div','rc-actions',libraryButton,newButton));
  const strip=node('div','rc-templates');
  strip.setAttribute('role','group');
  strip.setAttribute('aria-label','选择简历模板');
  const choices=data.templates.map(t=>{
    const button=btn('',null,()=>{
      if(doc.template===t[0])return;
      const automatic=doc.order.join()===data.orderFor(doc.template).join();
      doc.template=t[0];
      if(automatic){doc.order=data.orderFor(doc.template);reorderSections();}
      page=0;mark();syncTemplates();
    },'rc-template');
    button.dataset.template=t[0];
    button.setAttribute('aria-label',t[1]+'模板');
    button.append(mini(t),node('span','rc-template-name',node('strong','',t[1]),node('span','',t[2])),node('span','rc-tick',icon('check')));
    strip.append(button);
    return button;
  });
  function syncTemplates(){
    chosen.textContent=templateName(doc.template);
    for(const b of choices)b.setAttribute('aria-pressed',String(b.dataset.template===doc.template));
  }
  const menu=node('div','rc-nav');
  const editor=node('section','rc-editor'),content=node('div','rc-edit-body');
  const preview=node('aside','rc-preview');
  const stage=node('div','rc-stage'),pageInfo=node('span','rc-pages'),caption=node('span','rc-caption');
  const prev=tool('上一页','prev',()=>{page--;showPage();});
  const next=tool('下一页','next',()=>{page++;showPage();});
  const expand=tool('放大预览','expand',()=>{
    flush();
    const sheets=pages.map((ops,i)=>drawPage(ops,i+1,pages.length));
    const dialog=modal(tab==='import'&&candidate?'导入预览':data.populated(doc)&&tab!=='import'?'打印预览':'模板示例 · 不会导出','rc-zoom');
    dialog.body.append(...sheets);
  });
  const pager=node('div','rc-pageset',prev,pageInfo,next,expand);
  const layoutChoice=node('select','ri-template');
  layoutChoice.setAttribute('aria-label','导入排版模板');
  for(const [key,name] of data.templates)layoutChoice.add(new Option(name,key));
  layoutChoice.onchange=()=>{page=0;importer.review.update();flush();};
  preview.append(node('div','rc-previewbar',node('strong','',icon('eye'),'实时预览'),caption,layoutChoice,pager),stage);
  const tabs=[['import','导入简历','import'],['edit','编辑内容','edit'],['practice','面试练习','practice'],['preview','预览','eye']];
  const tabButtons=tabs.map(([key,label,glyph])=>{
    const item=btn(label,glyph,()=>showTab(key),'rc-tab');
    item.dataset.view=key;
    menu.append(item);
    return item;
  });
  editor.append(menu,content);
  const work=node('div','rc-work',editor,preview);
  const jobbar=node('section','rc-job');
  const planButton=btn('整份优化','spark',openPlan,'rc-soft');
  planButton.id=id('plan');
  const versions=btn('版本对比','copy',openHistory);
  versions.id=id('versions');
  const styleButton=btn('排版与页数','edit',()=>{
    resumeStyle({node,btn,modal,doc:data.normalize(doc),measure,drawPage,apply(style){
      doc.style=style;page=0;mark();flush();
    }});
  });
  styleButton.id=id('style');
  const mock=btn('模拟面试','practice',openMock);
  mock.id=id('mock');
  const browse=node('a','rc-btn rc-browse','选岗位');browse.href='#recruitment';
  async function chooseJob(event){
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    const hash=event.currentTarget.hash;
    const resumeApply=event.currentTarget.classList.contains('rc-return-apply');
    event.preventDefault();
    if(!ready())return;
    if(dirty){
      if(!confirmUI('先保存当前简历，再去选择岗位？取消后将留在编辑器中。'))return;
      await save();
      if(dirty||signal?.aborted)return;
    }
    coach.rememberSelection?.(doc.id,resumeApply);
    location.hash=hash;
  }
  browse.onclick=chooseJob;
  const match=node('a','rc-btn rc-matches','匹配职位');
  match.dataset.jwEn='Find matches';
  match.href='#recruitment/matches';
  match.onclick=chooseJob;
  const extra=node('div','rc-extras',planButton,styleButton,versions,mock,browse,match);
  const templates=node('details','rc-picker');
  const chosen=node('strong','');
  templates.append(node('summary','',node('span','',icon('file'),'简历模板',chosen),node('span','',data.templates.length+' 款可选',icon('down'))),strip);
  let target=data.jobInfo(coach.intent?.job);
  let activeJob=null,loading=false,request=null,launch=null,hiddenJob='',applications=null;
  const descriptions=new Map();
  if(target&&coach.intent.job.description)descriptions.set(target.id,coach.intent.job.description.slice(0,20000));
  function jobLink(url,text,external=false){
    const anchor=node('a','rc-btn',text);
    anchor.href=url;
    if(external){anchor.target='_blank';anchor.rel='noopener noreferrer';}
    return anchor;
  }
  function jobView(){
    const job=activeJob;
    browse.hidden=!!job;
    jobbar.replaceChildren();
    const returnLink=jobLink(coach.intent?.back||'#recruitment',coach.intent?.back?.includes('applications')?'返回我的申请':'全球职位');
    if(coach.intent?.quick&&job?.id===coach.intent.job.id){
      returnLink.classList.add('rc-return-apply');
      returnLink.textContent='继续投递';
      returnLink.dataset.jwEn='Continue application';
    }
    returnLink.onclick=chooseJob;
    if(!job){
      jobbar.hidden=tab!=='import';
      jobbar.className='rc-job rc-invite';
      jobbar.append(node('p','','在「全球职位」选中岗位，就能用这份简历生成定制副本。'),returnLink);
      return;
    }
    jobbar.hidden=false;
    jobbar.className='rc-job rc-target';
    const saved=applications?.get(job.id);
    const associated=doc.job?.id===job.id;
    const jobField=(tag,kind)=>{
      const text=node(tag,'',job[kind]);
      if(!job.manual&&!job.id?.startsWith('manual-'))text.dataset.jwJob=kind;
      else text.setAttribute('translate','no');
      return text;
    };
    const summary=node('div','rc-opening',node('small','',associated?'已关联岗位':'目标岗位'),
      jobField('strong','title'),node('span','',job.company?jobField('span','company'):null,
        job.company&&job.location?' · ':'',job.location?jobField('span','location'):null));
    const prepare=btn(data.populated(doc)?'为此岗位优化简历':'导入或填写简历','spark',()=>{
      if(!data.populated(doc)){showTab('import');importer.panel.scrollIntoView({block:'center'});return;}
      openPlan();
    },'rc-primary rc-tailor');
    const actions=node('div','rc-actions',prepare);
    if(job.url||job.notice)actions.append(jobLink(job.url||job.notice,job.url?'查看与申请 ↗':'官方公告 ↗',true));
    const record=btn(saved?'编辑申请 · '+saved.status:'记录申请','check',()=>{
      const linkable=!dirty&&associated&&library.items.some(d=>d.id===doc.id);
      applications.open(job,linkable?{id:doc.id,title:doc.title}:null);
    });
    record.id=id('record');
    actions.append(record,returnLink);
    if(saved&&!coach.intent?.back?.includes('applications'))actions.append(jobLink('#recruitment/applications','我的申请'));
    const dismiss=tool('收起目标岗位','close',()=>{
      target=null;hiddenJob=doc.id;syncJob();
    });
    const detail=loading?'正在读取公开职位描述…':
      /^(学历|专业)要求 · /.test(job.description)?'已带入报考或应聘条件，暂无具体职责，可在优化时补充。':
      job.description?'已带入岗位要求，可在优化时核对。':'暂无完整岗位描述，优化时可粘贴招聘原文。';
    const hint=node('p','rc-job-hint',detail);
    hint.setAttribute('role','status');
    if(!loading&&!job.description&&job.token)hint.append(btn('读取岗位描述',null,loadDescription,'rc-inline'));
    if(!data.populated(doc)&&library.items.length)hint.append(btn('选择已有简历','folder',openList,'rc-inline'));
    jobbar.append(summary,actions,dismiss,hint);
    if(associated&&dirty)hint.append(' 保存后才能关联到申请记录。');
    if(launch)prepare.disabled=true;
  }
  function syncJob(){
    const next=target||(doc.id===hiddenJob?null:doc.job);
    if(next?.id!==activeJob?.id){
      request?.abort();
      request=null;loading=false;launch=null;
    }
    activeJob=next?{...next,description:descriptions.get(next.id)||''}:null;
    if(next&&!applications){
      applications=coach.applications(({message})=>{alert(message);jobView();});
      signal?.addEventListener('abort',applications.cleanup,{once:true});
    }
    jobView();
  }
  async function loadDescription(){
    if(!activeJob||loading)return;
    const job=activeJob;
    const task=request=new AbortController();
    loading=true;jobView();
    try{
      const value=await coach.jobDescription(job,task.signal);
      if(!task.signal.aborted)descriptions.set(job.id,String(value||'').slice(0,20000));
    }catch{if(!task.signal.aborted)descriptions.set(job.id,'');}
    if(task.signal.aborted||signal?.aborted)return;
    loading=false;request=null;
    const pending=launch;
    launch=null;
    syncJob();
    if(pending===doc.id&&!shell.querySelector('dialog[open]')&&!document.querySelector('.jw-app-dialog[open]'))openPlan();
  }
  function ready(){
    if(saving)return false;
    if(source!==original){
      showTab('import');
      alert('请先核对并应用导入内容，避免丢失尚未整理的原文。',true);
      message.append(btn('放弃待导入内容',null,()=>{
        if(!confirmUI('放弃尚未应用的导入文字？已编辑的简历内容会保留。'))return;
        source=original;buildFields();showTab('edit');alert();
      }));
      message.scrollIntoView({block:'nearest'});return false;
    }
    return true;
  }
  function openPlan(){
    if(!ready())return;
    if(loading){
      launch=doc.id;jobView();
      alert('正在读取岗位描述，完成后会自动打开优化窗口。');
      return;
    }
    alert();
    resumePlan({node,btn,modal,doc:data.normalize(doc),pages:resumeLayout(data.model(doc),measure),
      job:activeJob,saveCopy:savePlan,focus:focusSection,
      linkOriginal:activeJob&&!dirty&&library.items.some(item=>item.id===doc.id)?
        ()=>applications.open(activeJob,{id:doc.id,title:doc.title}):null});
  }
  function openMock(){
    if(ready())resumeMock({node,btn,modal,doc:data.normalize(doc),job:activeJob});
  }
  function openHistory(compareId){
    if(!ready())return;
    resumeVersions.compare({node,btn,modal,doc,items:compareId&&typeof compareId==='string'?
      library.items.slice().sort((a,b)=>Number(b.id===compareId)-Number(a.id===compareId)):library.items,dirty,
      restore:async prior=>{
        const copy=data.normalize({...prior,id:data.uid(),title:unique(prior.title.slice(0,56)+' · 恢复版'),
          history:[],text:'',needsReview:false,updated:Date.now()});
        return saveVariant(copy,'已另存恢复版。');
      },
      clear:async()=>{
        const ok=await write(library.items.map(d=>d.id===doc.id?{...d,history:[]}:d),library.activeId);
        if(ok){doc.history=[];alert('已清空这份简历的历史快照。');}
        return ok;
      }});
  }
  async function savePlan(edited,job,changeSummary){
    const sameBody=doc.order.every(k=>JSON.stringify(edited.groups[k])===JSON.stringify(doc.groups[k]));
    if(sameBody)return false;
    const sourceId=doc.id;
    const savedIds=new Set(library.items.map(item=>item.id));
    const label=[job?.company,edited.contact.target||job?.title].filter(Boolean).join(' · ')||doc.title;
    const copy=data.normalize({...edited,id:data.uid(),title:unique(label.slice(0,58)+(job?' · 定制版':' · 优化版')),
      job,history:[],text:'',needsReview:false,updated:Date.now()});
    if(!await saveVariant(copy,'已另存新版。'+changeSummary+'。'))return false;
    const prior=library.items.find(item=>item.id!==copy.id&&!savedIds.has(item.id));
    target=null;syncJob();
    message.append(btn('对比原稿与新版','copy',()=>openHistory(prior?.id||sourceId),'rc-soft'));
    message.scrollIntoView({block:'nearest'});
    return true;
  }
  async function saveVariant(copy,notice){
    if(saving||signal?.aborted||original!==source)return false;
    const items=[...library.items];
    const exists=items.some(d=>d.id===doc.id);
    if((!exists||dirty)&&(data.populated(doc)||doc.text.trim())){
      const label=doc.title==='未命名简历'?[doc.contact.name,doc.contact.target].filter(Boolean).join(' · ')||'我的简历':doc.title;
      items.unshift(data.normalize({...doc,history:[],updated:Date.now(),id:exists?data.uid():doc.id,
        title:unique(exists?label.slice(0,54)+' · 原文编辑版':label.slice(0,65))}));
    }
    if(!await write([copy,...items],copy.id)||signal?.aborted)return false;
    start(copy,'edit',true);
    alert(notice+'原稿可在「我的简历」中打开。'+(scope==='guest'?'访客副本仅在本页暂存，刷新前请下载。':''));
    return true;
  }
  const assistant=resumeAssistant({node,btn,icon,modal,scope,plan:openPlan,
    snapshot:()=>({doc:data.normalize(doc),pages:resumeLayout(data.model(doc),measure)}),
    focus:focusSection,apply:applySuggestion,createCopy:saveTranslation});
  const options=node('div','rc-options',templates,extra);
  shell.append(top,jobbar,toolbar,message,assistant,options,work);
  container.replaceChildren(shell);

  function showPage(){
    page=Math.max(0,Math.min(page,pages.length-1));
    prev.disabled=page===0;
    next.disabled=page===pages.length-1;
    pageInfo.textContent=(page+1)+' / '+pages.length;
    stage.replaceChildren(drawPage(pages[page],page+1,pages.length));
    caption.textContent=tab==='import'?(candidate?'待应用':source.trim()?'待归类':'模板示例'):data.populated(doc)?'A4':'示例 · 不会导出';
  }
  function flush(){
    clearTimeout(timer);
    const importing=tab==='import';
    const render=importing?candidate:doc;
    const model=render&&data.populated(render)?data.model(render):
      importing&&source.trim()?data.model(data.normalize({})):data.example(importing?layoutChoice.value:doc.template,document.documentElement.lang==="en"?"en":doc.language,doc.style);
    pages=resumeLayout(model,measure);
    showPage();
    controls();
  }
  function controls(){
    libraryButton.disabled=newButton.disabled=saving;
    for(const b of extra.querySelectorAll('button'))b.disabled=saving;
    const stateKey=[dirty,saving,data.populated(doc),tab].join();
    if(jobbar.dataset.status!==stateKey){
      jobbar.dataset.status=stateKey;
      jobView();
    }
    jobbar.inert=saving;
    for(const b of assistant.querySelectorAll('button'))b.disabled=saving;
    count.textContent=String(library.items.length);
    importer.edit.textContent=data.populated(doc)?'返回当前简历':'从空白开始';
    warning.hidden=!doc.needsReview&&source===original;
    warning.textContent=source!==original?'导入内容尚未应用。保存和下载只包含当前编辑的内容。':'导入原文尚未整理，预览和下载仅包含已填写的栏目。';
    const saved=library.items.some(d=>d.id===doc.id);
    status.textContent=saving?'保存中…':dirty?'有未保存的修改':saved?(scope==='guest'?'本页暂存':'已保存'):'新简历';
    status.classList.toggle('rc-dirty',dirty);
    const canDownload=data.populated(doc);
    saveButton.disabled=saving||(!dirty&&saved)||(!canDownload&&!doc.text.trim());
    word.disabled=pdf.disabled=downloading||!canDownload;
  }
  function mark(updatePreview=true){
    dirty=!!(data.populated(doc)||doc.text.trim()||library.items.some(d=>d.id===doc.id));
    alert();controls();
    if(updatePreview){
      confirmation.checked=false;
      run.disabled=true;
      answers.replaceChildren();
      clearTimeout(timer);timer=setTimeout(flush,85);
    }
  }
  function mayLeave(){
    if(saving){alert('正在保存，请稍候。');return false;}
    return (!dirty&&original===source)||confirmUI('当前简历有未保存的更改，放弃更改并继续？');
  }
  function warnLeave(e){
    if(dirty||saving||source!==original){e.preventDefault();e.returnValue='';}
  }
  window.addEventListener('beforeunload',warnLeave);
  signal?.addEventListener('abort',()=>{
    request?.abort();clearTimeout(timer);importer?.cancelImport();
    window.removeEventListener('beforeunload',warnLeave);
    for(const el of shell.querySelectorAll('dialog[open]'))el.close();
  },{once:true});

  async function download(kind){
    if(downloading||!data.populated(doc))return;
    if(doc.needsReview&&!confirmUI('导入的原文还没有核对，只会导出预览中已填写的栏目。继续下载？'))return;
    flush();
    downloading=true;
    controls();
    alert('正在生成 '+(kind==='pdf'?'PDF':'Word')+'…');
    try{
      const fileName=await downloadResume(doc,kind,measure);
      alert('已生成 '+fileName+'.'+kind+'，请在浏览器下载列表中查看。');
    }catch{
      alert('生成文件失败。请检查浏览器下载权限，或尝试另一种格式。',true);
    }finally{downloading=false;controls();}
  }
  function modal(label,cls){
    const el=node('dialog','rc-dialog '+cls);
    el.setAttribute('aria-label',label);
    const body=node('div','rc-dialogbody');
    const close=()=>el.close();
    el.append(node('header','rc-dialoghead',node('h2','',label),tool('关闭','close',close)),body);
    shell.append(el);
    el.addEventListener('close',()=>el.remove(),{once:true});
    el.showModal();
    return {el,body,close};
  }
  function unique(name,except){
    const exists=s=>library.items.some(d=>d.id!==except&&d.title===s);
    let n=1,s=name;
    while(exists(s))s=name+' ('+(++n)+')';
    return s;
  }
  async function write(items,activeId){
    if(saving)return false;
    const next={version:2,items,activeId};
    const value=items.length?next:undefined;
    if(state.canStoreResumes&&!state.canStoreResumes(value)){
      alert('账号存储空间不足，本次未保存。请先下载备份，可在「版本对比」清空不需要的历史快照。',true);
      return false;
    }
    saving=true;
    controls();
    shell.setAttribute('aria-busy','true');
    let ok=false;
    try{
      const saved=state.writeResumes?await state.writeResumes(value):
        value?state.set('resumeDraft',value):state.remove('resumeDraft');
      ok=saved!==false;
      if(ok)library=next;
    }catch{ok=false;}
    finally{
      saving=false;
      shell.removeAttribute('aria-busy');
      controls();
    }
    if(!ok)alert(scope==='account'?'未能同步，请检查顶部提示。请先导出简历，保留这次修改。':'无法保存，请检查浏览器存储空间并下载备份。',true);
    return ok;
  }
  async function save(){
    if(saving)return;
    if(!data.populated(doc)&&!doc.text.trim()){alert('请先填写一项简历内容，或导入已有简历。',true);return;}
    const name=doc.title.trim();
    if(!name||name==='未命名简历'){
      doc.title=unique([doc.contact.name,doc.contact.target].map(v=>v.trim()).filter(Boolean).join(' · ').slice(0,65)||'我的简历',doc.id);
    }else doc.title=unique(name,doc.id);
    showName();
    const copy=data.normalize({...doc,updated:Date.now()});
    copy.history=resumeVersions.remember(library.items.find(d=>d.id===doc.id),copy);
    const before=JSON.stringify(doc);
    if(await write([copy,...library.items.filter(d=>d.id!==doc.id)],copy.id)){
      if(JSON.stringify(doc)===before){
        dirty=false;
        doc.updated=copy.updated;doc.history=copy.history;
        alert(scope==='guest'?'已暂存在本页，关闭或刷新前请下载文件。':scope==='account'?'简历已保存到当前账号。':'简历已保存到此浏览器。');
      }else alert('已保存上一次修改，新的编辑尚未保存。');
      controls();
    }
  }
  function focusSection(section,index=0){
    showTab(section==='import'?'import':'edit');
    const box=sectionNodes.get(section);
    if(box?.querySelector('.rc-section-body').hidden)box.querySelector('.rc-toggle').click();
    const field=section==='import'?panels.import.querySelector('textarea'):
      box?.querySelectorAll('textarea')[index]||shell.querySelector('#'+id('name'));
    field?.focus({preventScroll:true});
    field?.scrollIntoView({block:'center'});
  }
  function applySuggestion(key,index,before,after){
    const row=doc.groups[key]?.[index];
    if(!row||row.details!==before||saving){alert('原文已变动，请重新打开润色工具。',true);return;}
    const wasDirty=dirty;
    const replace=value=>{
      row.details=value;
      buildFields();showTab('edit');mark();flush();
    };
    replace(after);
    alert('已应用润色。请核对后保存简历。');
    const undo=btn('撤销润色',null,()=>{
      if(row.details!==after||saving)return;
      replace(before);
      dirty=wasDirty;controls();
      alert('已恢复原文。');
      focusSection(key,index);
    },'rc-soft');
    message.append(undo);
    message.scrollIntoView({block:'nearest'});
  }
  async function saveTranslation(target,edits){
    if(!edits.length||saving||signal?.aborted)return false;
    const label=doc.title.trim()&&doc.title!=='未命名简历'?doc.title.trim():
      [doc.contact.name,doc.contact.target].filter(Boolean).join(' · ')||'我的简历';
    const title=label.slice(0,54);
    const copy=data.normalize({...doc,id:data.uid(),language:target,history:[],updated:Date.now(),text:'',needsReview:false,
      title:unique(title+(target==='en'?' · 英文版':' · 中文版'))});
    for(const {path,before,after} of edits){
      const [root,key,index,field]=path;
      const contact=root==='contact'&&path.length===2&&['target','city'].includes(key);
      const group=root==='groups'&&path.length===4&&copy.order.includes(key)&&Number.isInteger(index)&&
        (['details','position'].includes(field)||key==='projects'&&field==='org');
      const obj=contact?copy.contact:group?copy.groups[key][index]:null;
      const prop=contact?key:field;
      if(!obj||obj[prop]!==before||!after.trim())return false;
      obj[prop]=after;
    }
    return saveVariant(copy,'译文已另存为副本。');
  }
  function start(next,view='edit',force=false){
    if(!force&&!mayLeave())return false;
    importer?.cancelImport();
    doc=data.normalize(next);launch=null;
    syncJob();
    original=source=doc.text;
    layoutChoice.value=doc.template;
    dirty=false;page=0;
    showName();
    syncTemplates();
    alert();
    buildFields();
    showTab(view);flush();
    return true;
  }
  function openList(){
    const dialog=modal('我的简历','rc-library');
    function refresh(){
      dialog.body.replaceChildren(node('p','rc-muted',scopeNote));
      if(!library.items.length){
        dialog.body.append(node('p','rc-empty','还没有保存的简历。编辑内容后点击「保存简历」，就能在这里管理多个版本。'));
      }
      for(const item of library.items){
        const active=item.id===doc.id;
        const titleLine=node('strong','',item.title);
        if(active)titleLine.append(node('span','rc-active','当前'));
        const date=item.updated?new Date(item.updated).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}):'旧版草稿';
        const info=node('div','rc-entry-info',titleLine,node('small','',templateName(item.template)+' · '+date));
        const open=btn(active?'继续编辑':'打开',null,()=>{
          if(!active&&!start(item))return;
          dialog.close();
        },'rc-soft');
        const rename=tool('重命名 '+item.title,'edit',()=>{
          if(!active&&!start(item))return;
          dialog.close();title.focus();title.select();
          alert('修改名称后点击「保存简历」。');
        });
        const copy=btn('复制','copy',async()=>{
          if(!mayLeave())return;
          const clone=data.normalize({...item,history:[],id:data.uid(),title:unique(item.title.slice(0,60)+' 副本'),updated:Date.now()});
          dialog.close();
          if(await write([clone,...library.items],clone.id)){
            start(clone,'edit',true);
            alert('已创建独立副本，修改不会影响原件。');
            title.focus();title.select();
          }
        });
        const remove=tool('删除 '+item.title,'remove',async()=>{
          if(!confirmUI('删除「'+item.title+'」'+(active&&dirty?'和当前未保存的修改':'')+'？删除后无法恢复，其他简历将保留。'))return;
          const rest=library.items.filter(d=>d.id!==item.id);
          dialog.close();
          const next=rest.find(d=>d.id===doc.id)||rest[0];
          if(await write(rest,next?.id||'')){
            if(active)start(next||data.normalize({},market),'edit',true);
            alert('已删除「'+item.title+'」。');
          }
        });
        remove.classList.add('rc-delete');
        dialog.body.append(node('div','rc-listitem',mini(data.templates.find(t=>t[0]===item.template)),info,
          node('div','rc-actions',open,copy,rename,remove)));
      }
      dialog.body.append(btn('新建简历','new',()=>{if(start(data.normalize({},market)))dialog.close();},'rc-primary'));
    }
    refresh();
  }

  const panels={},sectionNodes=new Map();
  let confirmation,run,answers,writing,tips,warning;
  function showTab(key){
    tab=key;
    for(const b of tabButtons)b.setAttribute('aria-pressed',String(b.dataset.view===key));
    for(const [name,panel] of Object.entries(panels))panel.hidden=name!==key;
    work.dataset.tab=key;
    const importing=key==='import';
    shell.classList.toggle('rc-importing',importing);
    toolbar.hidden=assistant.hidden=options.hidden=strip.hidden=importing;
    layoutChoice.hidden=!importing;
    if(importing){
      if(!reviewReady)layoutChoice.value=doc.template;
      if(!reviewReady){reviewReady=true;importer.review.read(source);}
      else importer.review.update();
    }else if(importer)importer.cancelImport();
    flush();
    if(key==='practice')refreshGuide();
  }
  function control(label,el){
    const cap=node('label','',label);
    cap.htmlFor=el.id;
    return node('div','rc-field',cap,el);
  }
  function input(label,obj,key,suffix,hint='',multiline=false,max=160){
    const el=node(multiline?'textarea':'input');
    if(!multiline)el.type='text';
    else el.rows=3;
    el.id=id(suffix);
    el.maxLength=max;
    el.value=obj[key]||'';
    el.autocomplete='off';
    el.placeholder=hint;
    el.oninput=()=>{obj[key]=el.value;mark();};
    return control(label,el);
  }
  function select(label,key,options){
    const el=node('select');
    el.id=id(key);
    for(const [k,label] of options)el.add(new Option(label,k));
    el.value=doc[key];
    el.onchange=()=>{doc[key]=el.value;mark();refreshGuide();};
    return control(label,el);
  }
  function refreshGuide(){
    writing.replaceChildren(coach.guide(doc));
    tips.textContent=doc.contact.target.trim()?'目标岗位 · '+doc.contact.target:'请先在「编辑内容」填写目标岗位。';
  }
  function move(array,i,delta){
    const j=i+delta;
    if(i<0||j<0||j>=array.length)return;
    [array[i],array[j]]=[array[j],array[i]];
    mark();
  }
  function reorderSections(){
    for(const key of doc.order){
      const block=sectionNodes.get(key);
      panels.edit.append(block);
      block.querySelector('.rc-move-up').disabled=doc.order[0]===key;
      block.querySelector('.rc-move-down').disabled=doc.order.at(-1)===key;
    }
  }
  function section(key){
    const [label,,hint,org,position]=data.sections[key];
    const list=doc.groups[key];
    const body=node('div','rc-section-body');
    const name=node('span','rc-section-title',label);
    const toggle=btn('','down',()=>setOpen(body.hidden),'rc-toggle');
    toggle.append(name);
    const up=tool('上移'+label,'up',()=>shift(-1));
    const down=tool('下移'+label,'down',()=>shift(1));
    up.classList.add('rc-move-up');down.classList.add('rc-move-down');
    const root=node('section','rc-section',node('div','rc-sectionhead',toggle,up,down),body);
    root.dataset.section=key;
    function shift(dir){
      move(doc.order,doc.order.indexOf(key),dir);reorderSections();
      toggle.focus({preventScroll:true});
      root.scrollIntoView({block:'nearest'});
    }
    function setOpen(open){
      body.hidden=!open;
      toggle.setAttribute('aria-expanded',String(open));
    }
    function render(){
      body.replaceChildren();
      list.forEach((row,i)=>{
        const base='fact-'+key+(i?'-'+i:'');
        const fields=node('div','rc-record');
        if(org){
          if(list.length>1){
            const u=tool('上移第 '+(i+1)+' 条'+label,'up',()=>{move(list,i,-1);render();});
            const d=tool('下移第 '+(i+1)+' 条'+label,'down',()=>{move(list,i,1);render();});
            u.disabled=i===0;d.disabled=i===list.length-1;
            const remove=tool('删除第 '+(i+1)+' 条'+label,'remove',()=>{
              if(!data.hasEntry(row)||confirmUI('删除这一条'+label+'？')){
                list.splice(i,1);render();mark();
              }
            });
            fields.append(node('div','rc-recordhead',node('strong','',label+' '+(i+1)),u,d,remove));
          }
          fields.append(node('div','rc-grid',input(org,row,'org',base+'-org'),input(position,row,'position',base+'-position')),
            input('起止时间',row,'dates',base+'-dates','如 2023.09 – 至今',false,72));
        }
        const bodyInput=input(org?'经历描述':label,row,'details',base,hint,true,30000);
        if(!org)bodyInput.classList.add('rc-short');
        const polish=btn('润色此段','spark',()=>assistant.polishSection(key,i),'rc-polish');
        const area=bodyInput.querySelector('textarea');
        const togglePolish=()=>{polish.hidden=!area.value.trim();};
        area.addEventListener('input',togglePolish);togglePolish();
        fields.append(bodyInput,polish);
        body.append(fields);
      });
      if(org){
        const add=btn('添加'+label,'new',()=>{
          list.push(data.entry());render();mark();
          body.querySelector('.rc-record:last-of-type input')?.focus();
        },'rc-add');
        add.dataset.add=key;
        body.append(add);
      }
    }
    render();
    setOpen(key==='summary'||key===doc.order.find(k=>data.sections[k][3])||list.some(data.hasEntry));
    return root;
  }

  const hasDocument=()=>data.populated(doc)||library.items.some(item=>item.id===doc.id);
  function imported(proposal,forPreview=false){
    const {groups,contact,source,saveText,merge,language}=proposal;
    const template=layoutChoice.value;
    const keepOrder=doc.order.join()!==data.orderFor(doc.template).join();
    const base=merge?data.normalize(doc):data.normalize({market:doc.market,role:doc.role,
      id:forPreview||!hasDocument()?doc.id:undefined,template,language});
    if(!merge&&!hasDocument())base.title=doc.title;
    if(!keepOrder||!merge)base.order=data.orderFor(template);
    base.template=template;base.style=doc.style;
    Object.assign(base.contact,contact);
    for(const [key,rows] of Object.entries(groups))base.groups[key]=rows.map(data.entry);
    base.text=saveText?source:'';
    base.needsReview=false;
    return base;
  }
  function transfer(proposal,polish=false){
    if(saving)return;
    const old=doc,wasDirty=dirty,oldSource=original,priorPending=source;
    const {merge,groups,contact,omitted}=proposal;
    if(merge&&!confirmUI('用勾选的内容替换当前简历中的对应栏目和基本信息？未选栏目会保留，原文按本次选择处理。'))return;
    if(!merge&&hasDocument()&&dirty&&!confirmUI('当前简历有未保存的修改。要放弃这些修改并导入为新简历吗？'))return;
    const next=imported(proposal);
    doc=next;syncJob();
    original=source=proposal.source;
    showName();
    page=0;syncTemplates();
    buildFields();showTab('edit');mark();flush();
    alert('已导入 '+Object.keys(groups).length+' 个栏目、'+Object.keys(contact).length+' 项基本信息。'+
      (omitted?'有 '+omitted+' 行未归类，未写入正文。':'')+'请核对后保存。');
    message.append(btn('撤销导入',null,()=>{
      if(doc!==next||saving)return;
      doc=old;syncJob();dirty=wasDirty;original=oldSource;source=priorPending;
      showName();page=0;syncTemplates();buildFields();showTab('import');
      alert('已恢复导入前的简历，可重新核对。');
    },'rc-soft'));
    message.scrollIntoView({block:'nearest'});
    if(activeJob)message.append(btn('定制岗位简历','spark',openPlan,'rc-primary'));
    if(polish){
      const key=['experience','projects','summary',...doc.order].find(k=>groups[k]?.some(r=>r.details.trim()));
      if(key)assistant.polishSection(key,groups[key].findIndex(r=>r.details.trim()));
    }
  }
  function buildFields(){
    importer?.cancelImport();
    const c=doc.contact;
    const basics=node('div','rc-basics',
      node('div','ri-head',node('h2','','基本信息'),
        original.trim()?btn('对照原文','scan',()=>{
          const {body}=modal('导入原文 · 仅供核对','ri-source-dialog');
          body.append(node('p','rc-muted',doc.text?'导入原文会随这份简历保存。':'原文仅临时保留，切换简历或离开页面后将清除。'),node('pre','',original));
        },'ri-zoom'):null),
      node('div','rc-grid',
        input('姓名',c,'name','name','你的姓名',false,70),
        input('目标岗位',c,'target','fact-target','如 产品经理'),
        input('联系电话',c,'phone','phone','含地区号（选填）',false,60),
        input('电子邮箱',c,'email','email','name@example.com'),
        input('所在城市',c,'city','city','如 杭州'),
        input('个人主页 / 作品集',c,'web','web','https://…',false,400)),
      select('简历栏目语言','language',[['zh','中文'],['en','English']]),
      node('p','rc-muted','空栏自动省略。此处只切换栏目标题，翻译正文请使用「中英翻译」。'));
    warning=node('div','rc-warning','导入原文尚未整理，预览和下载仅包含已填写的栏目。');
    warning.hidden=!doc.needsReview;
    panels.edit=node('div','rc-edit',warning,basics);
    sectionNodes.clear();
    for(const k of doc.order)sectionNodes.set(k,section(k));
    reorderSections();
    reviewReady=false;candidate=null;
    const review=resumeReview({node,btn,scope,hasContent:hasDocument,
      preview:proposal=>{
        candidate=proposal?imported(proposal,true):null;
        page=0;
        if(tab==='import'){clearTimeout(timer);timer=setTimeout(flush,90);}
      },
      apply:transfer,zoom:()=>expand.click()});
    importer=coach.importPanel(container,signal,source,review,value=>{
      source=value;
      reviewReady=true;
      alert();controls();
    },()=>showTab('edit'));
    panels.import=importer.panel;
    writing=node('div','rc-writing');
    tips=node('p','rc-muted');
    answers=node('div','rc-answers');
    confirmation=node('input');confirmation.type='checkbox';confirmation.id=id('facts-confirm');
    run=btn('生成练习提纲',null,()=>{
      const facts=data.practiceFacts(doc);
      if(!facts.target||!Object.entries(facts).some(([k,v])=>k!=='target'&&v.trim())){
        answers.replaceChildren(node('p','rc-warning','请在编辑器中填写目标岗位，以及至少一项工作、项目、教育、技能或成果。'));
        return;
      }
      answers.replaceChildren(...coach.practice(doc,facts));
      answers.scrollIntoView({block:'nearest'});
    },'rc-primary');
    run.disabled=true;
    confirmation.onchange=()=>{run.disabled=!confirmation.checked;answers.replaceChildren();};
    panels.practice=node('div','rc-coach',
      node('h2','','用这份简历练面试'),tips,
      btn('开始 5 题模拟面试','practice',openMock,'rc-soft'),
      node('div','rc-grid',select('求职方向','market',Object.entries(coach.markets)),
        select('岗位方向','role',[['','通用岗位'],...coach.roles.map(r=>[r,r])])),
      node('label','rc-verify',confirmation,'我已核对简历中的经历和成果'),run,answers,
      node('h3','','简历写法与示例'),writing);
    refreshGuide();
    content.replaceChildren(panels.edit,panels.import,panels.practice);
  }
  const switchLanguage=document.getElementById('jw-language');
  const updateExample=()=>{
    if(!source.trim()&&!candidate&&!data.populated(doc))flush();
  };
  switchLanguage?.addEventListener('click',updateExample);
  signal?.addEventListener('abort',()=>switchLanguage?.removeEventListener('click',updateExample),{once:true});
  const compact=window.matchMedia?.('(max-width: 820px)');
  const screenChange=()=>{if(!compact?.matches&&tab==='preview')showTab('edit');};
  compact?.addEventListener?.('change',screenChange);
  signal?.addEventListener('abort',()=>compact?.removeEventListener?.('change',screenChange),{once:true});
  start(doc,data.populated(doc)?'edit':'import',true);
  if(target&&!descriptions.has(target.id))loadDescription();
  if(coach.intent?.job.resumeId&&!linked)alert('关联的简历已移除，请重新选择一份简历。');
  return mayLeave;
}

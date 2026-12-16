import { postingParagraphs } from './contentLanguage.js';
import { confirmUI } from './language.js';
import { resumeData } from './resumeData.js';
import { resumeChecks, resumeKeywords } from './resumeChecks.js';
import { resumeSignals } from './resumeSignals.js';
import { reviewRewrite } from './resumePolish.js';
import { resumeTailor } from './resumeTailor.js';

// A job feed often supplies only a title. Keep inferred topics separate from
// employer requirements. Neither list is a source for text written to a CV.
const topics=[
  [/数据分析|商业分析|data analyst|business analyst|business intelligence/i,'数据分析 SQL Excel 数据可视化'],
  [/算法|机器学习|数据科学|machine learning|data scien/i,'机器学习 数据建模 Python'],
  [/前端|front[ -]?end/i,'JavaScript TypeScript HTML CSS'],
  [/后端|back[ -]?end|软件开发|software engineer/i,'Git SQL REST API 自动化测试'],
  [/产品经理|product manager/i,'产品管理 需求分析 用户研究 跨部门协作'],
  [/项目经理|项目工程师|project engineer|project manager|project coordinator/i,'项目管理 项目协调 跨部门协作'],
  [/用户体验|交互设计|UX designer|product designer/i,'用户研究 交互设计 Figma'],
  [/市场营销|市场推广|marketing|新媒体/i,'市场调研 内容营销 社交媒体 数字营销'],
  [/销售|客户经理|sales|account manager/i,'客户开发 客户沟通 CRM 商务谈判'],
  [/客服|客户成功|customer (?:success|support|service)/i,'客户服务 客户沟通 问题解决'],
  [/供应链|采购|procurement|supply chain/i,'供应链 采购 供应商管理 库存管理'],
  [/会计|财务|accountant|finance|financial analyst/i,'财务报表 财务分析 Excel 内部控制'],
  [/人力资源|招聘|human resources|recruiter/i,'人力资源 人才招聘 员工关系'],
  [/行政|administrative|office manager/i,'行政管理 档案管理 项目协调'],
];
const name=key=>resumeData.sections[key]?.[0]||'基本信息';
const cue={
  experience:'具体说明你做了什么、交付给谁，以及工作带来的可核实变化。',
  projects:'写清项目要解决的问题、你负责的环节和最终交付物。',
  summary:'用一段真实经历支撑优势，优先说明和目标岗位有关的能力。',
  education:'核对专业、时间与学历。可以补充和岗位相关的课程或作品。',
  achievements:'核对成果名称、获得时间和个人贡献，区分团队成果与个人成果。',
  skills:'优先列出在项目中实际使用过的工具，确保可以举例说明。',
  languages:'核对证书成绩、语言水平或实际工作中的使用场景。',
  certificates:'核对证书全称、颁发机构与有效期。',
};

// Reorder complete labels only. Sentences, proficiency levels, qualifications
// and mixed separators can express dependencies, so leave them undisturbed.
function skillList(source){
  const separator=source.match(/ *(?:[、，,|·;；]|\n) */)?.[0];
  if(!separator)return;
  const labels=source.split(separator);
  if(labels.length<2||labels.length>40||labels.some(s=>!s||s.length>32))return;
  const entries=labels.map(text=>({text,term:resumeKeywords(text,'').missing.find(k=>k.toLowerCase()===text.toLowerCase())}));
  if(entries.every(e=>e.term))return {separator,entries};
}

function rankSkills({source,hits,list}){
  if(!list||!hits.length)return source;
  const sorted=list.entries.slice().sort((a,b)=>Number(hits.includes(b.term))-Number(hits.includes(a.term)));
  const next=sorted.map(e=>e.text).join(list.separator);
  return reviewRewrite(source,next).length?source:next;
}

// Work through every populated entry separately so similar statements in one
// project cannot displace findings from another in the classifier's top results.
function paragraphs(doc){
  const result=[];
  for(const section of doc.order){
    doc.groups[section].forEach((row,index)=>{
      if(!resumeData.hasEntry(row))return;
      const source=row.details;
      const title=name(section)+(doc.groups[section].length>1?' '+(index+1):'');
      result.push({section,index,row,title,label:[title,row.org,row.position].filter(Boolean).join(' · '),
        list:section==='skills'?skillList(source):null,
        source,proposal:source,value:source,
        signals:resumeSignals({groups:{[section]:[row]}})});
    });
  }
  return result;
}

function assess(items,title,description){
  const jd=description.trim();
  const inferred=jd?'':topics.find(([pattern])=>pattern.test(title))?.[1]||'';
  const terms=jd||[title,inferred].join(' ');
  const {missing:keywords}=resumeKeywords(terms,'');
  const evidence=new Map(keywords.map(k=>[k,[]]));
  for(const item of items){
    // Never count the destination job, imported text, dates or sample preview.
    const {row}=item;
    item.hits=resumeKeywords(terms,row.position+' '+row.details).matched;
    for(const skill of item.hits)evidence.get(skill).push(item);
  }
  const matched=keywords.filter(k=>evidence.get(k).length);
  const missing=keywords.filter(k=>!evidence.get(k).length);
  return {evidence,matched,missing,inferred:!!inferred};
}

function prioritized(items){
  // Keep work history and education chronological. Only move independent projects.
  const projects=items.filter(item=>item.section==='projects');
  const ranked=projects.slice().sort((a,b)=>b.hits.length-a.hits.length);
  if(projects.every((p,i)=>p===ranked[i]))return null;
  return {projects,ranked};
}

function makeCopy(doc,items,target,sort){
  const groups=Object.fromEntries(Object.entries(doc.groups).map(([key,rows])=>[key,rows.map(r=>({...r}))]));
  for(const item of items)groups[item.section][item.index].details=item.value;
  if(sort){
    const reordered=sort.ranked.map(item=>groups.projects[item.index]);
    sort.projects.forEach((item,i)=>{groups.projects[item.index]=reordered[i];});
  }
  return {...doc,groups,order:doc.order.slice(),contact:{...doc.contact,target}};
}

export function resumePlan({node,btn,modal,doc,pages,job=null,saveCopy,focus,linkOriginal}){
  const {el,body,close}=modal(job?'定制岗位简历':'整份简历优化','ra-dialog rp-dialog');
  const help=value=>node('p','ra-help',value);
  const heading=value=>node('h3','ra-heading',value);
  const field=(label,input)=>{
    input.autocomplete='off';
    input.setAttribute('aria-label',label);
    return node('label','ra-field',node('span','',label),input);
  };
  const checkbox=()=>{const box=node('input');box.type='checkbox';return box;};
  const items=paragraphs(doc);
  let modified=false;
  function go(section,index=0){
    if(modified&&!confirmUI('离开后将丢失此窗口的手动修改，继续编辑原稿吗？'))return;
    close();
    focus(section,index);
  }
  if(!items.length){
    body.append(heading(doc.text?'请先核对导入内容':'先添加简历内容'),
      help('请先填写经历或导入简历。示例和待整理的原文不会用于岗位分析。'),
      node('div','ra-row',btn('填写经历','edit',()=>go('experience')),btn('导入简历','import',()=>go('import'),'rc-primary')));
    return;
  }
  const target=node('input','rp-target');
  target.type='text';
  target.maxLength=160;
  target.value=job?.title||doc.contact.target;
  target.placeholder='输入要申请的职位名称';
  const jd=node('textarea','rp-jd');
  jd.rows=3;
  jd.value=job?.description||'';
  jd.placeholder='粘贴岗位职责、任职要求，查看哪些经历可以作为依据';
  const hints=node('p','ra-help');
  const compare=node('div','rp-compare');
  const work=node('div','rp-work');
  const ordered=checkbox();
  const orderHint=node('label','ra-agree',ordered,node('span'));
  const accept=checkbox();
  const acknowledgment=node('label','ra-agree',accept,'我已核对标出的变化，确认与实际经历相符');
  const status=node('p','ra-live');
  status.setAttribute('role','status');
  const count=node('div','ra-help');
  const save=btn('保存为新版本','copy',submit,'rc-primary');
  const footer=node('div','rp-footer',status,acknowledgment,node('div','ra-row',count,save));
  let sort=null,pending=false;

  const preview=node('div','rp-preview');
  const profileChoice=checkbox();
  profileChoice.checked=true;
  profileChoice.onchange=()=>{modified=true;refresh();};
  const profileText=node('span');
  const include=node('label','ra-agree rp-profile',profileChoice,profileText);
  const attach=linkOriginal&&job?btn('用原稿记录申请',null,()=>{close();linkOriginal();},'rc-soft'):null;
  const detailsHint=node('div','rp-outcome');
  let at=0,profile=null;

  function reveal(item){
    item.card.open=true;
    item.card.scrollIntoView({block:'center'});
    item.input.focus({preventScroll:true});
  }
  function proposalType(item){
    if(item.value===item.source)return '保留原文';
    if(item.value!==item.proposal)return '手动修改';
    if(item.list)return '技能重排';
    if(item.move)return item.rewrite?'改写并调整顺序':'重点前移';
    return '改写措辞';
  }
  function changes(){
    const diffs=items.filter(it=>it.value!==it.source&&it.value.trim()!==it.source.trim())
      .map(it=>({item:it,label:it.label,kind:proposalType(it),from:it.source,to:it.value,
        weight:(it.weight||0)+(['experience','projects'].includes(it.section)?100:0),
        why:it.value===it.proposal?it.notesLabel.textContent:'已保留你输入的内容。请核对每项事实。'}))
      .sort((a,b)=>b.weight-a.weight);
    if(profile&&profileChoice.checked&&!include.hidden)diffs.push({label:'个人简介',kind:'新增简介',from:'',to:profile.text,
      why:'仅使用「'+profile.item.label+'」中出现的岗位和相关内容。'});
    if(sort&&ordered.checked)diffs.push({label:'项目经历',kind:'项目重排',from:sort.projects.map(p=>p.label).join('\n'),
      to:sort.ranked.map(p=>p.label).join('\n'),why:'先列出与岗位相关词匹配更多的项目，工作经历仍按原顺序展示。'});
    return diffs;
  }
  function sample(value,other){
    const lines=value.split('\n'),others=other.split('\n');
    const total=Math.max(lines.length,others.length);
    const compact=total<=4&&Math.max(value.length,other.length)<=200;
    let n=0;
    while(n+1<total&&lines[n]===others[n])n++;
    const before=lines[n]||'',after=others[n]||'';
    const box=node('div','rp-excerpt');
    if(!value){box.textContent='原稿未填写';return box;}
    if(n>=lines.length){box.textContent=compact?value:'此处无内容';return box;}
    let start=0,end=0;
    while(start<before.length&&before[start]===after[start])start++;
    while(end<Math.min(before.length,after.length)-start&&before.at(-end-1)===after.at(-end-1))end++;
    // Show the changed stretch, including edits far down a long paragraph.
    const begin=Math.max(0,start-42),finish=Math.min(before.length,begin+220);
    const right=Math.min(finish,before.length-end);
    if(compact&&n>0)box.append(lines.slice(0,n).join('\n')+'\n');
    else if(n>0||begin>0)box.append('… ');
    box.append(before.slice(begin,start),node('mark','',before.slice(start,right)),before.slice(right,finish));
    if(compact&&n<lines.length-1)box.append('\n'+lines.slice(n+1).join('\n'));
    else if(finish<before.length||n<lines.length-1)box.append(' …');
    return box;
  }
  function showChange(diffs){
    preview.replaceChildren();
    preview.classList.toggle('rp-none',!diffs.length);
    if(!diffs.length){
      const best=items.find(it=>it.section==='experience'||it.section==='projects');
      preview.append(node('strong','','这次没有改动正文'),
        help('仅更换目标岗位或名称不会生成新版本。可以补充招聘方的具体要求，或在经历中写明做法和结果。'),
        node('div','ra-row',best?btn('补充一条真实经历','edit',()=>best.add(), 'rc-soft'):
          btn('填写工作经历','edit',()=>go('experience'),'rc-soft'),attach));
      return;
    }
    at=Math.max(0,Math.min(at,diffs.length-1));
    const d=diffs[at];
    const nav=node('div','rp-stepper');
    if(diffs.length>1){
      const step=delta=>{at=(at+delta+diffs.length)%diffs.length;showChange(diffs);navFocus(delta);};
      const navFocus=delta=>preview.querySelector(delta<0?'.rp-prev':'.rp-next')?.focus({preventScroll:true});
      const prev=btn('','prev',()=>step(-1),'rc-icon rp-prev');
      const next=btn('','next',()=>step(1),'rc-icon rp-next');
      prev.setAttribute('aria-label','上一处改动');
      next.setAttribute('aria-label','下一处改动');
      nav.append(prev,(at+1)+' / '+diffs.length,next);
    }
    preview.append(node('div','rp-head',node('strong','',d.label),node('span','rp-state rp-changed',d.kind),nav),
      node('div','rp-pair',node('section','',node('b','','原文'),sample(d.from,d.to)),
        node('section','',node('b','','新版'),sample(d.to,d.from))),
      node('div','rp-basis',help(d.why),d.item?btn('核对整段','edit',()=>reveal(d.item),'rc-soft'):null));
  }

  function refresh(){
    status.textContent='';
    const warnings=items.filter(item=>item.warning.textContent);
    acknowledgment.hidden=!warnings.length;
    const diffs=changes();
    const rewritten=diffs.filter(d=>d.kind.includes('改写')).length;
    const reordered=diffs.filter(d=>d.kind.includes('重排')||d.kind==='重点前移'||d.item?.move&&d.kind.includes('改写')).length;
    count.textContent=[rewritten?'改写 '+rewritten+' 段':'',reordered?'重排 '+reordered+' 处':'',
      diffs.some(d=>d.kind==='新增简介')?'新增简介':'',diffs.some(d=>d.kind==='手动修改')?'含手动修改':'',
      warnings.length?warnings.length+' 段需核对':''].filter(Boolean).join(' · ')||'正文无变化';
    const unfinished=items.find(item=>item.fact?.value.trim());
    if(unfinished)status.textContent='请先将「'+unfinished.label+'」的补充内容加入本段，或清空补充框。';
    save.disabled=pending||!!unfinished||!diffs.length;
    showChange(diffs);
  }
  async function submit(){
    if(pending||items.some(item=>item.fact?.value.trim())||!changes().length)return;
    const issue=items.find(item=>item.source.trim()&&!item.value.trim());
    const warning=items.find(item=>item.warning.textContent);
    if(issue||(!accept.checked&&warning)){
      const item=issue||warning;
      item.card.open=true;
      item.input.focus();
      status.textContent=issue?'请保留原文或填写修改后的内容。':'请先核对标出的事实变化，再勾选确认。';
      return;
    }
    if(target.value.length>160){
      target.focus();
      status.textContent='请将目标岗位缩短到 160 个字符以内。';
      return;
    }
    pending=true;
    const controls=[...body.querySelectorAll('input,button,textarea')].filter(c=>!c.disabled);
    for(const control of controls)control.disabled=true;
    status.textContent='正在保存新版本…';
    try{
      const copy=makeCopy(doc,items,target.value.trim(),ordered.checked?sort:null);
      if(profile&&profileChoice.checked&&!include.hidden)copy.groups.summary[0].details=profile.text;
      if(await saveCopy(copy,job,count.textContent)){close();return;}
    }catch{
      // Retain the editable draft so the user can retry after a failed save.
    }finally{
      for(const control of controls)control.disabled=false;
      pending=false;
    }
    status.textContent='未能保存新版本，修改仍在此窗口。请检查简历容量和登录状态后重试。';
  }

  function card(item){
    const {source,signals,section,label}=item;
    const warning=node('p','ra-risk');
    const input=node('textarea');
    input.rows=Math.min(9,Math.max(3,source.split('\n').length+1));
    input.maxLength=30000;
    input.placeholder=cue[section];
    const state=node('span','rp-state');
    const hits=node('span','rp-hits');
    const strip=node('div','ra-row');
    const reset=btn('还原原文',null,()=>update(source),'rc-soft');
    const apply=btn('采用建议',null,()=>update(item.proposal),'rc-soft');
    function update(value,manual=true){
      const {proposal}=item;
      if(input.value!==value)input.value=value;
      item.value=value;
      state.textContent=proposalType(item);
      state.classList.toggle('rp-changed',value!==source);
      reset.disabled=source===value;
      apply.hidden=source===proposal;
      apply.disabled=proposal===value;
      warning.textContent=reviewRewrite(source,value).join(' ');
      if(value!==source&&value!==proposal&&!warning.textContent)warning.textContent='手动编辑后，请确认新增描述和能力均有真实依据。';
      accept.checked=false;
      if(manual){
        modified=true;item.manual=value!==item.proposal||value===item.source;
        if(profile?.item===item)include.hidden=value!==item.proposal;
        at=0;
        const idx=changes().findIndex(d=>d.item===item);
        if(idx>=0)at=idx;
        refresh();
      }
    }
    input.oninput=()=>update(input.value);
    update(item.proposal,false);
    const supplement=node('div','rp-supplement');
    supplement.hidden=true;
    if(['experience','projects'].includes(section)){
      const fact=node('input','rp-fact');
      item.fact=fact;
      fact.type='text';fact.maxLength=600;
      fact.placeholder='例如，具体核对了哪些数据，交给谁使用，发现了什么问题？';
      const insert=btn('加入本段',null,()=>{
        if(!/[\p{L}\p{N}]/u.test(fact.value))return;
        const line=fact.value.trim().replace(/^[•●▪◦◆‣-]\s*/,'');
        const value=[item.value.trimEnd(),'• '+line].filter(Boolean).join('\n');
        if(value.length>30000){fact.setCustomValidity('本段请控制在 30,000 个字符内。');fact.reportValidity();return;}
        fact.value='';insert.disabled=true;supplement.hidden=true;update(value);
        input.focus();
      },'rc-soft');
      fact.oninput=()=>{fact.setCustomValidity('');insert.disabled=!/[\p{L}\p{N}]/u.test(fact.value);modified=true;refresh();};
      insert.disabled=true;
      supplement.append(field('补充实际做法和结果',fact),insert);
      item.add=()=>{item.card.open=true;supplement.hidden=false;fact.scrollIntoView({block:'center'});fact.focus({preventScroll:true});};
      strip.append(btn('补充经历','new',item.add,'rc-soft'));
    }
    strip.prepend(reset,apply);
    const advice=signals.map(s=>node('div','rp-signal',node('strong','',s.label),
      node('q','',s.excerpt),help(s.detail)));
    const notes=help('');
    const contents=node('div','rp-content',hits,notes,
      node('div','rt-compare',node('div','rt-source',heading('原文'),node('blockquote','',source||'尚未填写')),
        field(label+' · 新版内容',input)),warning,strip,supplement,advice.length?advice:help(cue[section]));
    const panel=node('details','ra-details rp-card',
      node('summary','',node('span','rp-label',label),state),contents);
    Object.assign(item,{warning,input,card:panel,hitsLabel:hits,notesLabel:notes,update});
    return panel;
  }

  function analyze(){
    const title=target.value.trim();
    const description=jd.value.trim();
    const {evidence,matched,missing,inferred}=assess(items,title,description);
    hints.textContent=description.length>20000?'仅对照岗位描述的前 20,000 个字符。':
      description?'按岗位描述对照中英文技能词。手动粘贴的内容仅在本窗口使用。':
      inferred?'暂无岗位描述。下方按职位名称提示同类岗位常见技能，仅供参考。':
      title?'目前只对照职位名称。补充岗位要求可获得更准确的建议。':'可直接优化整份简历，也可以填写岗位后定制。';
    compare.replaceChildren();
    const total=matched.length+missing.length;
    if(total){
      compare.append(heading((inferred?'同类岗位参考词':'岗位关键词')+' · 原稿提及 '+matched.length+' / '+total+' 项'));
      if(matched.length){
        const links=node('div','rp-links');
        for(const skill of matched){
          const entry=evidence.get(skill)[0];
          const jump=btn(skill+' · '+entry.title,null,()=>{
            entry.card.open=true;
            entry.card.scrollIntoView({block:'center'});
            entry.input.focus({preventScroll:true});
          },'rp-evidence');
          links.append(jump);
        }
        compare.append(links);
        const unsupported=matched.filter(skill=>!evidence.get(skill).some(r=>['experience','projects'].includes(r.section)));
        if(unsupported.length)compare.append(help('工作和项目中还没提到「'+unsupported.slice(0,3).join('、')+'」。如果实际用过，可说明在什么任务中如何使用、交付了什么。'));
      }
      if(missing.length)compare.append(help('原稿中未找到，只有具备相关经历时再补充'),
        node('div','ra-pills ra-missing',missing.map(k=>node('span','',k))));
      compare.append(help('点击已提及的词查看第一处依据。词语出现不代表技能水平或录用概率。'));
    }else if(description||title)compare.append(help('未识别到词表中的技能，请手动核对岗位职责。'));
    const proposed=resumeTailor(doc,items,title,description);
    at=0;
    items.forEach((item,i)=>{
      const draft=proposed.suggestions[i];
      item.hitsLabel.textContent=item.hits.length?(inferred?'参考词':'相关词')+' · '+item.hits.join('、'):'';
      item.proposal=item.list?rankSkills(item):draft?.text??item.source;
      item.move=draft?.move;
      item.rewrite=draft?.rewrite;
      item.weight=draft?.weight||0;
      const keywords=draft?.reasons.slice(0,3).join('、')||'';
      const why=keywords?'原稿中的「'+keywords+'」与'+(description&&item.weight>=20?'招聘要求':'岗位方向')+'相关。':'';
      const shift=draft?.shift;
      const movement=shift?'将第 '+shift.from+' 条移到第 '+shift.to+' 条，保留其他职责。':
        item.move?'在同一句中先列出相关工作。':'';
      item.notesLabel.textContent=item.list&&item.proposal!==item.source?'优先展示原稿中符合要求的技能，保留其他技能。':
        why+movement+(item.rewrite?'精简措辞，保留原有分工和数字。':'');
      item.update(item.manual?item.value:item.proposal,false);
    });
    profile=proposed.profile;
    include.hidden=!profile||profile.item.value!==profile.item.proposal;
    profileText.textContent=profile?'加入个人简介 · '+profile.text:'';
    const related=items.some(item=>item.weight>0||item.hits.length);
    detailsHint.textContent=(title||description)&&!related?'暂未找到直接相关的经历。可先核对岗位要求，已有的措辞建议只针对表达。':'';
    sort=prioritized(items);
    orderHint.hidden=!sort;
    if(sort)orderHint.lastChild.textContent='按原稿相关词数量调整项目顺序（'+sort.ranked.map(p=>p.index+1).join(' → ')+'），保留工作经历顺序';
    ordered.checked=false;
    refresh();
  }

  const {diagnosis,ats}=resumeChecks(doc,pages);
  const issues=[...diagnosis.checks,...ats.checks].filter(c=>!c.pass);
  const overview=node('details','ra-details rp-checks',node('summary','',
    '原稿检查 · 内容 '+diagnosis.score+'% · ATS 可读性 '+ats.score+'%'),
    help('百分比为适用检查项的通过率。以下修改入口会返回原稿。'),
    issues.length?issues.map(c=>node('div','ra-check',node('div','',node('strong','',c.label),help(c.detail)),
      btn('改原稿',null,()=>go(c.section),'rc-soft'))):help('当前检查项均已通过。'));
  const jobInfo=[job?.company,job?.location].filter(Boolean).join(' · ');
  const panel=node('div','rp-panel',field('岗位描述（选填）',jd),hints,compare,orderHint);
  // Never translate a user's draft or hand-entered job description.
  if(job?.description&&!job.manual&&!job.id?.startsWith('manual-')&&/[\u3400-\u9fff]/.test(job.description)){
    const translation=node('details','rp-translation',node('summary','','岗位要求译文'),
      help('译文仅供参考。编辑和分析使用上方原文。'));
    for(const line of postingParagraphs(job.description)){
      const piece=node('p','',line);
      piece.dataset.jwJob='body';
      translation.append(piece);
    }
    panel.insertBefore(translation,hints);
    jd.addEventListener('input',()=>{translation.hidden=jd.value!==job.description;});
  }
  work.append(...items.map(card));
  const roleHeader=node('div','rp-role',jobInfo?heading(jobInfo):null,field('新版目标岗位',target));
  body.append(roleHeader,preview,include,detailsHint,panel,overview,
    node('div','',heading('逐段核对 · '+items.length+' 段'),
    help('可以手动编辑或还原任意一段。更换岗位要求会重新分析原稿，保留你的手动修改。')),
    work,footer);
  target.oninput=jd.oninput=()=>{modified=true;analyze();};
  ordered.onchange=refresh;
  accept.onchange=refresh;
  analyze();
  (items.find(p=>p.value!==p.source)||items.find(p=>p.signals.length))?.card.setAttribute('open','');
  return el;
}

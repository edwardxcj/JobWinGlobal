import { resumeTarget } from './resumeTarget.js';
import { resumeData } from './resumeData.js';
import { resumeChecks } from './resumeChecks.js';
import { resumeSignals } from './resumeSignals.js';
import { resumePolish, reviewRewrite } from './resumePolish.js';
import { resumeBrain } from './resumeBrain.js';
import { resumeEngine } from './resumeEngine.js';
import { resumeTranslate } from './resumeTranslate.js';

const features=[
  ['diagnosis','AI 简历诊断','scan'],
  ['polish','智能润色','spark'],
  ['translate','中英翻译','translate'],
  ['ats','ATS 检测','ats'],
];
const sectionName=k=>resumeData.sections[k]?.[0]||'基本信息';
const isChinese=value=>/[\u3400-\u9fff]/.test(value);
function descriptions(doc){
  return doc.order.flatMap(section=>doc.groups[section].map((row,index)=>({
    row,index,section,label:[sectionName(section)+(doc.groups[section].length>1?' '+(index+1):''),row.org||row.position].filter(Boolean).join(' · '),
  })).filter(item=>item.row.details.trim()));
}

export function resumeAssistant({node,btn,icon,modal,snapshot,focus,apply,createCopy,scope,plan}){
  const text=(value,cls='ra-help')=>node('p',cls,value);
  const heading=(value)=>node('h3','ra-heading',value);
  function field(label,input){
    const labelNode=node('label','ra-field',node('span','',label),input);
    input.setAttribute('aria-label',label);
    input.autocomplete='off';
    return labelNode;
  }
  function select(options,value){
    const el=node('select');
    for(const [k,v] of options)el.add(new Option(v,k));
    el.value=value;
    return el;
  }
  const bar=node('div','ra-bar');
  bar.setAttribute('role','group');
  bar.setAttribute('aria-label','简历智能工具');
  const intro=node('div','ra-intro',icon('spark'),node('strong','','智能工具'),node('span','','默认本机处理'));
  bar.append(intro);
  for(const [key,label,glyph] of features){
    const button=btn(label,glyph,()=>open(key,label),'ra-tool');
    button.dataset.assistant=key;
    bar.append(button);
  }
  bar.polishSection=(section,index)=>open('polish','智能润色',{section,index});
  return bar;

  function open(key,label,selected){
    const {doc,pages}=snapshot();
    const dialog=modal(label,key==='polish'?'ra-dialog rt-dialog':'ra-dialog');
    const {el,body,close}=dialog;
    function go(section,index){
      close();
      focus(section,index);
    }
    if(!resumeData.populated(doc)){
      body.append(heading(doc.text?'先整理导入的原文':'先准备一份简历'),
        text('工具只使用编辑器中的实际内容。空白简历展示的样稿不会参与分析。'),
        node('div','ra-row',btn('填写简历','edit',()=>go('contact'),'rc-primary'),btn('导入简历','import',()=>go('import'))));
      return;
    }
    let job=null,refreshControls=()=>{};
    const progress=node('div','ra-progress');
    const status=text('','ra-live');
    status.setAttribute('role','status');
    const cancel=btn('取消',null,()=>stop(),'rc-soft');
    cancel.hidden=true;
    progress.append(status,cancel);
    const report=(s,error=false)=>{
      status.textContent=s;
      status.classList.toggle('rc-error',error);
    };
    function stop(){
      job?.abort();
      job=null;
      cancel.hidden=true;
      for(const input of body.querySelectorAll('[data-locked]')){
        input.disabled=false;
        delete input.dataset.locked;
      }
      refreshControls();
      report('操作已取消，简历未改动。');
    }
    el.addEventListener('close',()=>job?.abort(),{once:true});
    async function task(operation){
      if(job)return;
      const active=new AbortController();
      job=active;
      for(const input of body.querySelectorAll('button,select,textarea,input')){
        if(input===cancel||input.disabled)continue;
        input.disabled=true;input.dataset.locked='';
      }
      cancel.hidden=false;
      report('正在准备…');
      const update=s=>{if(active===job)report(s);};
      try{
        await operation(active.signal,update);
      }catch(e){
        if(job===active)report(/[\u4e00-\u9fff]/.test(e.message)?e.message:'此设备暂时无法运行模型。请使用基础工具或切换翻译方式。',true);
      }finally{
        if(job===active){
          const msg=status.textContent, error=status.classList.contains('rc-error');
          stop();
          report(msg,error);
        }
      }
    }

    function enhanced(kind,getText,mode,callback){
      const area=node('div','ra-advanced');
      const hint=text('正在检查浏览器内置模型…');
      const run=btn(kind==='diagnosis'?'生成深度建议':'用设备 AI 润色','spark',()=>{
        const source=getText();
        if(!source.trim())return;
        if(kind==='polish'&&source.length>1600){
          report('这一段超过 1,600 字，建议分开编辑。基础润色可以处理完整段落。',true);return;
        }
        task(async(signal,update)=>{
          const value=await resumeBrain.run(kind,source,mode(),signal,update);
          if(!signal.aborted){callback(value);update('已生成建议。请核实原意、职责和数字。');}
        });
      },'rc-soft');
      run.hidden=true;
      area.append(hint,run);
      resumeBrain.availability().then(level=>{
        if(level==='unavailable'){
          hint.textContent=kind==='diagnosis'?'当前浏览器不支持生成式深度建议，已使用本机轻量分类模型和检查规则。':
            '此设备未提供生成式模型，当前使用本机措辞规则。';
          return;
        }
        run.hidden=false;
        hint.textContent='可选增强使用浏览器内置模型。'+(level==='available'?'':'首次使用可能需下载数 GB。')+
          '中文会经英文中转，缺少内置翻译时会从本站下载翻译包（合计约 78 MB）。请核对语义。';
      });
      return area;
    }

    if(key==='diagnosis'||key==='ats'){
      const result=resumeChecks(doc,pages);
      const diagnostic=key==='diagnosis';
      const {score,checks}=diagnostic?result.diagnosis:result.ats;
      const issues=checks.filter(c=>!c.pass),passed=checks.filter(c=>c.pass);
      const scoreBox=node('div','ra-score',node('b','',score+'%'),
        node('div','',heading(diagnostic?'内容检查通过率':'机器可读性检查通过率'),
          text('通过 '+passed.length+' / '+checks.length+' 项检查。'+(diagnostic?'仅供修改简历参考。':'模拟预览文本的读取过程，不能预测企业筛选结果。'))));
      body.append(scoreBox);
      const issueNode=c=>node('div','ra-check',node('div','',node('strong','',c.label),text(c.detail)),
        c.pass?icon('check'):btn('去修改',null,()=>go(c.section),'rc-soft'));
      if(diagnostic){
        if(plan)body.append(btn('逐段优化并另存副本','spark',()=>{close();plan();},'rc-soft'));
        const signals=resumeSignals(doc);
        const snippets=descriptions(doc);
        body.append(heading('逐句诊断 · 本机轻量模型'));
        if(!signals.length)body.append(text(snippets.length?'暂未识别到典型写作模式。请结合下方检查项核对经历。':'补充工作、项目或实习内容后可以获得逐句建议。'));
        for(const s of signals){
          const index=doc.groups[s.section]?.findIndex(r=>r.details.includes(s.excerpt));
          body.append(node('div','ra-finding',node('div','ra-between',node('strong','',sectionName(s.section)+' · '+s.label),
            btn('查看原句',null,()=>go(s.section,Math.max(0,index)),'rc-soft')),
            node('blockquote','',s.excerpt),text(s.detail)));
        }
        if(snippets.length){
          const supports=node('div','ra-answer');
          const source=()=>[doc.contact.target,...snippets.map(s=>s.row.details)].filter(Boolean).join('\n').slice(0,1600);
          body.append(enhanced('diagnosis',source,()=>'',v=>supports.textContent=v),progress,supports);
          if(snippets.reduce((n,r)=>n+r.row.details.length+1,doc.contact.target.length)>1600)
            body.append(text('深度建议只分析目标岗位及经历描述的前 1,600 字。'));
        }
      }
      if(issues.length)body.append(heading('建议检查 · '+issues.length),node('div','ra-group',issues.map(issueNode)));
      if(passed.length)body.append(node('details','ra-details',node('summary','','已通过 · '+passed.length),...passed.map(issueNode)));
      if(!diagnostic){
        const jd=node('textarea');
        jd.rows=4;jd.maxLength=20000;
        jd.placeholder='粘贴岗位要求，例如“熟练使用 Excel、SQL 和 Power BI”。仅在本次窗口使用。';
        const matches=node('div','ra-matches');
        const compare=btn('对照岗位关键词',null,()=>{
          matches.replaceChildren();
          if(!jd.value.trim()){jd.focus();matches.append(text('请先粘贴岗位要求。'));return;}
          const {matched,missing}=resumeChecks(doc,pages,jd.value);
          if(!matched.length&&!missing.length){matches.append(text('暂未识别到词表中的技能，请手动对照职责。'));return;}
          for(const [description,list] of [['简历中已提到',matched],['未在简历中识别',missing]]){
            if(list.length)matches.append(heading(description+' · '+list.length),node('div',list===missing?'ra-pills ra-missing':'ra-pills',list.map(t=>node('span','',t))));
          }
          matches.append(text('仅比对常见中英文技能词，不计入通过率。只补充确实掌握的技能。'));
        },'rc-primary');
        jd.oninput=()=>matches.replaceChildren();
        body.append(field('岗位要求（选填）',jd),compare,matches,node('details','ra-details',
          node('summary','','查看模拟读取的纯文本'),node('pre','',result.plainText)));
      }
      return;
    }

    if(key==='polish'){
      const rows=descriptions(doc);
      if(!rows.length){
        body.append(text('先补充一段个人简介、工作或项目描述，再回来润色。'),btn('填写经历','edit',()=>go('experience'),'rc-primary'));
        return;
      }
      const selectedIndex=rows.findIndex(r=>r.section===selected?.section&&r.index===selected?.index);
      const which=select(rows.map((r,i)=>[String(i),r.label]),String(Math.max(0,selectedIndex)));
      const mode=select([['clear','专业表达'],['concise','精简措辞'],['bullets','分条呈现']],'clear');
      const before=node('blockquote','ra-before'),after=node('textarea');
      after.rows=6;after.maxLength=30000;
      const notes=text(''),risk=text('','ra-risk');
      const agree=node('input');agree.type='checkbox';
      const consent=node('label','ra-agree',agree,'我已逐项核对数字、职责和事实，确认保留这些变化。');
      const row=()=>rows[Number(which.value)];
      const accept=btn('应用到这一段','check',()=>{
        if(accept.disabled)return;
        const r=row();
        close();
        apply(r.section,r.index,r.row.details,after.value);
      },'rc-primary');
      let generated=false;
      function review(){
        const source=row().row.details;
        const warnings=reviewRewrite(source,after.value);
        if(generated)warnings.push('请核实生成内容，并还原已隐去的名称。');
        risk.textContent=warnings.join(' ');
        consent.hidden=!warnings.length;
        accept.disabled=!after.value.trim()||after.value===source||after.value.length>30000||(warnings.length>0&&!agree.checked);
      }
      function offer(value,explanation,fromAI=false){
        generated=fromAI;
        agree.checked=false;
        after.value=value;
        notes.textContent=explanation;
        review();
      }
      const target=resumeTarget({doc,row,mode,node,btn,field,text,scope,dialog:el,task,report,after,offer});
      function change(){
        generated=false;
        agree.checked=false;
        target.reset();
        const original=row().row.details;
        const result=resumePolish(original,mode.value);
        before.textContent=original;
        after.value=result.text;
        notes.textContent=result.notes.join(' ');
        report('');review();
      }
      refreshControls=review;
      after.oninput=()=>{agree.checked=false;review();};
      agree.onchange=review;
      which.onchange=mode.onchange=change;
      const enhancedBox=enhanced('polish',()=>row().row.details,()=>mode.value,value=>{
        offer(value,'设备 AI 建议，请对照原文核实。',true);
      });
      body.append(node('div','ra-pair',field('润色段落',which),field('润色方式',mode)),
        target.matchBox,
        node('div','rt-compare',node('div','rt-source',heading('原文'),before),field('建议稿（可编辑）',after)),notes,risk,consent,
        node('div','ra-row',btn('恢复基础建议',null,change),accept),target.external,enhancedBox,progress);
      change();return;
    }

    const sourceContent=[doc.contact.target,doc.contact.city,...doc.order.flatMap(k=>
      doc.groups[k].flatMap(r=>[r.position,r.details]))].join(' ');
    const target=select([['en','英文版'],['zh','中文版']],isChinese(sourceContent)?'en':'zh');
    const method=select([['pack','本机翻译包'],['terms','仅常用术语 · 免下载']],'pack');
    const hint=text('');
    const output=node('div','ra-output');
    const from=()=>target.value==='en'?'zh':'en';
    function changeMethod(){
      output.replaceChildren();report('');
      hint.textContent=method.value==='terms'?'只转换能准确匹配的岗位、城市和常用术语。其余内容保留原文。':
        method.value==='native'?'使用浏览器内置翻译。首次使用可能需要下载语言包。':
        '首次翻译正文需从本站下载约 40 MB 的语言包，浏览器会尽量缓存。简历正文在本机翻译。';
    }
    let query=0,manual=false;
    async function direction(){
      const id=++query;
      const option=method.querySelector('[value="native"]');
      const wasNative=method.value==='native';
      option?.remove();
      if(wasNative)method.value='pack';
      changeMethod();
      const level=await resumeTranslate.availability(from(),target.value);
      if(id!==query||level==='unavailable'||!el.open)return;
      method.add(new Option('浏览器内置翻译','native'));
      if(!job&&!output.childElementCount&&method.value==='pack'&&(!manual||wasNative)){
        method.value='native';changeMethod();
      }
    }
    function compare({changes,skipped,skippedLabels}){
      output.replaceChildren();
      if(skipped)output.append(text('有 '+skipped+' 项含未翻译或需核实的内容，已保留相应原文。'+(skippedLabels?.join('、')||''),'ra-risk'));
      if(!changes.length){
        output.append(text('没有可直接替换的译文，请检查目标语言或切换翻译方式。'));return;
      }
      output.append(heading('核对译文 · '+changes.length+' 项'),text('勾选要替换的字段，未选项沿用原文。请特别核对专有名词、数字和职责。'));
      const items=changes.map(c=>{
        const checked=node('input');checked.type='checkbox';checked.checked=!c.warning;
        const edit=node('textarea');edit.value=c.after;edit.rows=c.after.length>100?5:c.after.length>42?3:2;
        edit.setAttribute('aria-label',c.label+'译文');
        edit.autocomplete='off';
        edit.maxLength=c.path.at(-1)==='details'?30000:160;
        const warning=text(c.warning||'','ra-risk');
        const card=node('div','ra-finding',node('label','ra-agree',checked,c.label),
          node('blockquote','',c.before),edit,warning);
        output.append(card);
        return {c,checked,edit,warning};
      });
      const save=btn('保存译文副本','copy',async()=>{
        if(save.disabled||job)return;
        const edits=items.filter(i=>i.checked.checked).map(({c,edit})=>({...c,after:edit.value}));
        el.inert=true;
        const lock=e=>e.preventDefault();
        el.addEventListener('cancel',lock);
        let ok=false;
        try{ok=await createCopy(target.value,edits);}
        finally{el.inert=false;el.removeEventListener('cancel',lock);}
        if(ok){close();return;}
        validate();
        error.textContent='副本未保存，请检查存储空间或网络后重试。原件未改动。';
      },'rc-primary');
      const error=text('','ra-risk');
      function validate(){
        let selected=0,blocked=false;
        for(const {checked,edit,warning,c} of items){
          if(!checked.checked)continue;
          selected++;
          if(!edit.value.trim()||edit.value.length>edit.maxLength){
            warning.textContent='请填写有效译文，最长 '+edit.maxLength+' 字。';
            blocked=true;
          }else warning.textContent=c.warning||'';
        }
        save.disabled=!selected||blocked;
      }
      for(const i of items){
        i.checked.onchange=i.edit.oninput=validate;
      }
      output.append(text('原件和未保存的编辑内容都会保留。'+(scope==='account'?'保存时会将原稿和副本同步到当前账号。':
        scope==='guest'?'访客版本仅留在本页，刷新前请下载。':'版本保存在当前浏览器。')),error,save);
      validate();
    }
    const start=btn('开始翻译','translate',()=>task(async(signal,update)=>{
      const language=target.value;
      output.replaceChildren();
      const pct=n=>update('准备本机翻译 · '+Math.floor(n*100)+'%');
      let engine;
      try{
        if(method.value==='native')engine=await resumeTranslate.native(from(),language,signal,pct);
        if(method.value==='pack'){
          const source=from();
          let pack;
          engine={
            async translate(s){
              pack??=await resumeEngine(source,signal,pct);
              return pack.translate(s);
            },
            destroy(){pack?.destroy();}
          };
        }
        const result=await resumeTranslate.run(doc,language,engine,signal,
          (done,total)=>update('正在翻译 · '+done+' / '+total));
        if(!signal.aborted){
          compare(result);
          update(result.changes.length?'已生成译文，请核对后再保存。':'');
        }
      }finally{engine?.destroy();}
    }),'rc-primary');
    target.onchange=direction;
    method.onchange=()=>{manual=true;changeMethod();};
    body.append(node('div','ra-pair',field('翻译为',target),field('翻译方式',method)),hint,
      text('仅翻译编辑区内的简历内容。姓名、公司、院校、联系方式和起止时间保持原样。'),
      start,progress,output);
    direction();
  }
}

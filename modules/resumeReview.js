import { parseResume } from './resumeImport.js';
import { resumeData } from './resumeData.js';

// Pending text, choices and preview live only in the current editor. The source
// file and ignored lines never become part of a document merely by loading one.
export function resumeReview({node,btn,preview,apply,zoom,hasContent,scope}){
  const data=resumeData;
  const root=node('div','ri-review');
  const result=node('div','ri-result');
  const notice=node('p','rc-muted');
  notice.setAttribute('role','status');
  const choices=node('div','ri-choices');
  const leftovers=node('div','ri-extras');
  const persist=node('input');persist.type='checkbox';
  const merge=node('input');merge.type='checkbox';
  const mergeLabel=node('label','ri-check',merge,'仅替换当前简历中选中的栏目');
  const submit=btn('应用到编辑器','check',()=>{
    if(!submit.disabled)apply(value());
  },'rc-primary');
  const polish=btn('应用并润色','spark',()=>apply(value(),true),'rc-soft');
  const enlarge=btn('查看排版','eye',zoom,'ri-zoom');
  const help=node('p','rc-muted');
  result.append(node('div','ri-head',node('h3','','核对识别结果'),enlarge),notice,choices,leftovers,
    mergeLabel,node('label','ri-check',persist,scope==='account'?'保存时将导入原文也同步到账号':'保存时保留导入原文'),
    node('div','ri-submit',submit,polish,help));
  root.append(result);
  let parsed,source='',unmapped=[],fields=[];
  const contactKeys=['name','target','city','phone','email','web'];
  function value(){
    const groups={},contact={};
    for(const {key,input} of fields){
      if(!input.checked)continue;
      if(key==='contact'){
        for(const [k,v] of Object.entries(parsed.contact))if(v)contact[k]=v;
      }else groups[key]=parsed.groups[key].map(data.entry);
    }
    let omitted=0;
    for(const {text,pick} of unmapped){
      if(!pick.value){omitted++;continue;}
      const list=groups[pick.value]??=[];
      if(!list.length||data.sections[pick.value][3])list.push(data.entry({details:text}));
      else list[0].details+='\n'+text;
    }
    return {contact,groups,language:parsed.language,source,saveText:persist.checked,merge:hasContent()&&merge.checked,omitted};
  }
  function update(){
    if(!parsed)return;
    const proposal=value();
    const active=Object.keys(proposal.groups).length;
    const count=Object.keys(proposal.contact).length;
    const entries=['experience','education','projects'].reduce((sum,k)=>sum+(proposal.groups[k]?.length||0),0);
    submit.disabled=enlarge.disabled=!active&&!count;
    polish.hidden=!Object.values(proposal.groups).some(rows=>rows.some(r=>r.details.trim()));
    mergeLabel.hidden=!hasContent();
    notice.textContent=submit.disabled?'请勾选需要导入的内容，或为下方文字指定栏目。':
      '已选 '+count+' 项基本信息、'+active+' 个栏目，含 '+entries+' 段经历。';
    help.textContent=proposal.merge?'未选栏目保留原内容。':hasContent()?'将新建简历，原件保持不变。':'应用后仍可修改或撤销。';
    preview(submit.disabled?null:proposal);
  }
  function add(key,title,detail){
    const input=node('input');input.type='checkbox';input.checked=true;
    const label=node('label','ri-check ri-select',input,node('span','',node('strong','',title),node('small','',detail)));
    input.onchange=update;
    choices.append(label);
    fields.push({input,key});
  }
  function read(raw){
    source=raw;
    parsed=null;
    result.hidden=!source.trim();
    choices.replaceChildren();leftovers.replaceChildren();fields=[];unmapped=[];
    if(result.hidden){preview(null);return;}
    parsed=parseResume(source);
    const names=contactKeys.filter(k=>parsed.contact[k]);
    if(names.length)add('contact','基本信息',names.map(k=>parsed.contact[k]).join('  ·  '));
    for(const [key,labels] of Object.entries(data.sections)){
      const list=parsed.groups[key];
      if(!list?.length)continue;
      const detail=labels[3]?list.map(r=>[r.org,r.position,r.dates].filter(Boolean).join(' · ')||r.details.slice(0,90)).join('\n'):
        list[0].details.slice(0,120);
      add(key,labels[0]+(labels[3]?' · '+list.length+' 段':''),detail);
    }
    for(const text of parsed.warnings)leftovers.append(node('p','rc-warning',text));
    if(parsed.unassigned.length){
      const notes=node('details','ri-remaining',node('summary','','待归类 · '+parsed.unassigned.length+' 行'),
        node('p','rc-muted','默认不写入正文。可选栏目或在上方修改原文后重新识别。'));
      notes.open=!fields.length||parsed.unassigned.length<4;
      // Keep the number of controls bounded for long unstructured documents.
      const chunks=parsed.unassigned.slice(0,24);
      if(parsed.unassigned.length>24)chunks.push(parsed.unassigned.slice(24).join('\n'));
      chunks.forEach((text,index)=>{
        const pick=node('select');
        pick.setAttribute('aria-label','第 '+(index+1)+' 项归入栏目');
        pick.add(new Option('不导入',''));
        for(const [key,[title]] of Object.entries(data.sections))pick.add(new Option(title,key));
        pick.onchange=update;
        notes.append(node('label','ri-remap',node('span','',text),pick));
        unmapped.push({text,pick});
      });
      leftovers.append(notes);
    }
    update();
  }
  merge.onchange=update;
  persist.onchange=update;
  result.hidden=true;
  return {root,read,reset(){merge.checked=persist.checked=false;},update};
}

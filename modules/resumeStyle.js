import { resumeData } from './resumeData.js';
import { resumeLayout } from './resumeLayout.js';

const palette=[
  ['','跟随模板'],['#234270','海军蓝'],['#225cd3','商务蓝'],['#126856','松绿'],
  ['#912e37','酒红'],['#553878','深紫'],['#283545','墨黑'],
];

// The only fit operation is a measured reflow. Try the most compact readable
// settings first, then find a gentler fit in a bounded number of passes.
// A failed fit leaves the draft unchanged and reports the actual lower trial.
function fit(settings,template,limit,layout){
  const initial=layout(settings);
  if(initial.length<=limit)return {settings,pages:initial,message:'当前共 '+initial.length+' 页，无需压缩。'};
  const base=resumeData.resolveStyle(template,settings);
  function trial(step){
    const compact={...settings};
    for(const [key,[min]] of Object.entries(resumeData.styleRanges)){
      const amount=step/16;
      // Keep type large for as long as the available whitespace allows.
      const factor=key==='size'?amount*amount:amount;
      compact[key]=base[key]-(base[key]-min)*factor;
    }
    const next=resumeData.styleOverrides(compact);
    return {settings:next,pages:layout(next)};
  }
  let lo=0,hi=16,best=trial(hi);
  if(best.pages.length>limit){
    return {settings,pages:initial,warning:true,message:'最紧凑排版仍需 '+best.pages.length+' 页。已保留当前设置，可精简内容后再试。'};
  }
  while(hi-lo>1){
    const mid=Math.floor((hi+lo)/2), next=trial(mid);
    if(next.pages.length<=limit){best=next;hi=mid;}
    else lo=mid;
  }
  return {...best,message:'已从 '+initial.length+' 页调整为 '+best.pages.length+' 页，正文完整保留。'};
}

export function resumeStyle({node,btn,modal,doc,measure,drawPage,apply}){
  const {body,close}=modal('排版与页数','rs-dialog');
  const sample=!resumeData.populated(doc);
  const model=sample?resumeData.example(doc.template,doc.language):resumeData.model(doc);
  const defaults=resumeData.resolveStyle(doc.template);
  const layout=style=>resumeLayout({...model,accent:defaults.accent,style},measure);
  let draft=resumeData.styleOverrides(doc.style), beforeFit=null, pages, page=0;
  const sheet=node('div','rs-paper');
  const count=node('strong','rs-count');
  const previous=btn('','prev',()=>{page--;show();},'rc-icon');
  const next=btn('','next',()=>{page++;show();},'rc-icon');
  previous.setAttribute('aria-label','预览上一页');
  next.setAttribute('aria-label','预览下一页');
  const pager=node('div','rs-pager',previous,count,next);
  const preview=node('div','rs-preview',sheet,pager);
  const message=node('p','rs-message');
  message.setAttribute('role','status');
  function show(){
    page=Math.max(0,Math.min(pages.length-1,page));
    previous.disabled=page===0;
    next.disabled=page===pages.length-1;
    count.textContent=(sample?'示例 · ':'A4 · ')+(page+1)+' / '+pages.length;
    sheet.replaceChildren(drawPage(pages[page],page+1,pages.length));
  }

  const update=[];
  function change(style){
    beforeFit=null;
    draft=resumeData.styleOverrides(style);
    render();
  }
  function choices(key,items,label){
    const list=node('div','rs-choices rs-'+key);
    list.setAttribute('role','group');
    list.setAttribute('aria-label',label);
    for(const [value,name] of items){
      const swatch=key==='accent'&&value;
      const button=btn(swatch?'':name,null,()=>change({...draft,[key]:value}));
      button.dataset[key]=value;
      if(swatch){
        button.title=name;
        button.style.setProperty('--rs-ink',value);
        button.setAttribute('aria-label',name);
      }
      update.push(()=>button.setAttribute('aria-pressed',String((draft[key]||'')===value)));
      list.append(button);
    }
    return node('div','rs-option',node('h3','',label),list);
  }
  function slider(key,label,unit,digits){
    const input=node('input'), value=node('span','rs-value');
    const [min,max,step]=resumeData.styleRanges[key];
    Object.assign(input,{type:'range',min,max,step,name:key});
    input.setAttribute('aria-label',label);
    input.addEventListener('input',()=>change({...draft,[key]:input.valueAsNumber}));
    update.push(settings=>{
      input.value=settings[key];
      value.textContent=settings[key].toFixed(digits)+unit;
      input.setAttribute('aria-valuetext',value.textContent);
    });
    return node('label','rs-slider',node('span','',label,value),input);
  }
  function render(result){
    const settings=resumeData.resolveStyle(doc.template,draft);
    for(const reflect of update)reflect(settings);
    pages=result?.pages||layout(draft);
    message.textContent=result?.message||(sample?'正在展示模板示例，填写简历后可自动调整页数。':
      '当前共 '+pages.length+' 页。自动调整字号、行距和边距，保留全部内容。');
    message.classList.toggle('rs-warning',!!result?.warning);
    show();
  }
  function fitButton(limit){
    const button=btn('适配 '+limit+' 页',null,()=>{
      beforeFit??=draft;
      const result=fit(beforeFit,doc.template,limit,layout);
      if(result.warning){
        result.pages=pages;
      }else draft=result.settings;
      page=0;
      render(result);
    },'rc-soft');
    button.disabled=sample;
    return button;
  }
  const controls=node('div','rs-controls',
    node('div','rs-auto',node('h3','','自动排版'),node('div','rs-fit',fitButton(1),fitButton(2)),message),
    choices('accent',palette,'主题色'),
    choices('font',[['','跟随模板'],['sans','无衬线'],['serif','衬线']],'字体'),
    slider('size','正文字号',' pt',1),slider('spacing','行距',' 倍',2),slider('margin','左右页边距',' pt',0),
    node('p','rs-note','页数以当前 PDF 预览为准，Word 可能因设备字体不同而重新分页。'));
  const reset=btn('恢复默认',null,()=>change({}),'rs-reset');
  const confirm=btn('应用排版','check',()=>{apply(draft);close();},'rc-primary');
  body.append(controls,preview,node('div','rs-actions',reset,btn('取消',null,close),confirm));
  render();
}

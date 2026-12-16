import { confirmUI } from './language.js';
import { resumeData } from './resumeData.js';

// A flat, bounded revision list. Never retain an import buffer in a snapshot.
function snapshot(item){
  const row=resumeData.normalize(item);
  delete row.history;
  delete row.text;
  delete row.needsReview;
  return row;
}
function remember(previous,next){
  if(!previous)return [];
  const clean=snapshot(previous);
  if(JSON.stringify({...clean,updated:0})===JSON.stringify({...snapshot(next),updated:0}))return previous.history;
  return [clean,...previous.history.map(snapshot)].slice(0,5);
}
function values(doc){
  const {template,style,contact,order}=doc;
  const titles=key=>resumeData.sections[key][0];
  const chosen=resumeData.resolveStyle(template,style);
  const layout=[resumeData.templates.find(t=>t[0]===template)[1],chosen.accent,chosen.font,
    chosen.size+' pt',chosen.spacing+' 倍行距','边距 '+chosen.margin+' pt'].join(' · ');
  return new Map([
    ['简历名称',doc.title],['目标职位',[doc.job?.company,doc.job?.title,contact.target].filter(Boolean).join(' · ')],
    ['基本信息',[contact.name,contact.city,contact.phone,contact.email,contact.web].filter(Boolean).join('\n')],
    ['模板与排版',layout],['栏目语言',doc.language==='en'?'English':'中文'],['栏目顺序',order.map(titles).join(' → ')],
    ['练习方向',[doc.market==='foreign'?'外企':'中国企业',doc.role].filter(Boolean).join(' · ')],
    ...order.map(key=>[titles(key),doc.groups[key].filter(resumeData.hasEntry).map(r=>
      [[r.org,r.position,r.dates].filter(Boolean).join(' · '),r.details].filter(Boolean).join('\n')).join('\n\n')])
  ]);
}
function compare({node,btn,modal,doc,items,dirty,restore,clear}){
  const {body,close}=modal('历史与版本对比','rv-dialog');
  const saved=items.find(d=>d.id===doc.id);
  const dates=when=>when?new Date(when).toLocaleString('zh-CN',{hour12:false}):'原始版本';
  const choices=[];
  if(saved&&dirty)choices.push(['上次保存',saved]);
  const history=saved?.history||[];
  history.forEach((d,i)=>choices.push(['历史 '+(i+1),resumeData.normalize(d)]));
  items.filter(d=>d!==saved).forEach(d=>choices.push(['其他简历',d]));
  body.append(node('p','rc-muted','每份简历保留最近 5 次保存前的内容，不含导入原文。可与其他简历对照，恢复时会另存一份。'));
  if(!choices.length){
    body.append(node('p','rc-empty','暂时没有可对比的版本。保存后继续编辑，或创建岗位副本，就能在这里比较变化。'));
    return;
  }
  const pick=node('select','rv-select');
  pick.setAttribute('aria-label','对比版本');
  for(const [i,[label,row]] of choices.entries())pick.add(new Option(label+' · '+row.title+' · '+dates(row.updated),String(i)));
  const diff=node('section','rv-diff');
  const result=node('p','rc-muted');
  result.setAttribute('role','status');
  const restoreButton=btn('恢复为独立副本','copy',async()=>{
    const prior=choices[Number(pick.value)][1];
    restoreButton.disabled=true;
    if(await restore(prior))close();
    else{restoreButton.disabled=false;result.textContent='未能创建副本。请检查存储空间或网络连接，编辑内容已保留。';}
  },'rc-primary');
  function refresh(){
    const prior=choices[Number(pick.value)][1];
    const old=values(prior);
    diff.replaceChildren();
    let changes=0;
    for(const [key,value] of values(doc)){
      const was=old.get(key);
      if(was===value)continue;
      changes++;
      diff.append(node('article','',node('h3','',key),node('div','rv-pair',
        node('div','',node('small','','对比版本'),node('p','',was||'未填写')),
        node('div','',node('small','','当前编辑'),node('p','',value||'未填写')))));
    }
    result.textContent=changes?'与「'+doc.title+'」有 '+changes+' 项不同':'两个版本的内容和排版相同。';
    restoreButton.hidden=changes===0;
  }
  const actions=node('div','rc-actions',restoreButton);
  if(history.length)actions.append(btn('清空本份历史',null,async()=>{
    if(confirmUI('清空这份简历的历史快照？保留当前简历和其他副本，清空后无法恢复。')&&await clear())close();
  },'rc-delete'));
  pick.onchange=refresh;
  body.append(pick,result,diff,actions);
  refresh();
}
export const resumeVersions={remember,compare};

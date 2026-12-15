import { resumeKeywords } from './resumeChecks.js';

// Keep the job description and draft prompt inside this dialog. Do not infer
// experience from a vacancy or send an entire profile to any remote service.
function conceal(text,doc){
  const labels={email:'邮箱',phone:'电话',web:'个人主页',name:'姓名'};
  const terms=Object.entries(labels).map(([k,label])=>[doc.contact[k],label]);
  for(const group of ['experience','education','projects']){
    for(const r of doc.groups[group])terms.push([r.org,'机构或项目']);
  }
  for(const [value,label] of terms.sort((a,b)=>b[0].length-a[0].length)){
    if(value.trim().length>=2)text=text.split(value.trim()).join('['+label+']');
  }
  return text.replace(/[\w.+%-]+@[\w.-]+\.[a-z]{2,}/gi,'[邮箱]')
    .replace(/(?:https?:\/\/|www\.)[^\s，。]+/gi,'[网址]')
    .replace(/(^|\D)\+?\d(?:[ ()-]*\d){8,}[xX]?(?!\d)/g,'$1[号码]');
}
const post=async(body,signal)=>{
  const res=await fetch('/resume-gpt',{method:'POST',credentials:'same-origin',redirect:'error',cache:'no-store',
    headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
  if(!res.headers.get('content-type')?.includes('application/json'))throw Error('服务暂不可用，请继续使用本机润色。');
  const result=await res.json();
  if(!res.ok)throw Error(res.status===429?'操作过于频繁，请稍后重试。':result.error||'暂时无法生成建议。');
  return result;
};
export function resumeTarget({doc,row,mode,node,btn,field,text,scope,dialog,task,report,after,offer}){
  const role=node('input');role.maxLength=100;role.value=doc.contact.target.slice(0,100);
  role.placeholder='如 产品分析师';role.type='text';
  const jd=node('textarea');jd.maxLength=1800;jd.rows=3;
  jd.placeholder='粘贴岗位职责或必备技能，优先展示相关经历。';
  const advice=node('div','rt-match');
  const reorder=btn('将匹配的要点排在前面','up',()=>{
    const input=after.value;
    const lines=input.split('\n');
    if(lines.length<2||lines.some(line=>!/^\s*[•●▪◦–—*-]\s*\S/u.test(line))){
      report('请先选择「分条呈现」，并确认每行都是独立的经历要点。');return;
    }
    if(lines.length>80){report('请先把长段经历拆为几段，每次最多调整 80 条要点。');return;}
    const scored=lines.map(line=>({line,n:resumeKeywords(jd.value,line).matched.length}));
    const sorted=scored.sort((a,b)=>b.n-a.n).map(o=>o.line).join('\n');
    if(sorted===input){report('现有要点已按匹配词数量排序。');return;}
    offer(sorted,'按本段各条已提到的岗位技能数量排序，未添加新技能。');
    report('已调整建议稿的顺序，请确认上下文仍然连贯。');
  },'rc-soft');
  function matches(){
    advice.replaceChildren();
    const terms=resumeKeywords(jd.value,row().row.details);
    reorder.hidden=!terms.matched.length;
    if(!jd.value.trim())return;
    if(!terms.matched.length&&!terms.missing.length)advice.append(text('没有识别到常用技能词，请对照岗位要求补充实际做法和结果。'));
    for(const [list,label] of [[terms.matched,'本段已有依据'],[terms.missing,'本段未提到']]){
      if(list.length)advice.append(node('div','ra-pills'+(list===terms.missing?' ra-missing':''),node('strong','',label),
        list.map(word=>node('span','',word))));
    }
    if(terms.matched.length){
      const topic=terms.matched[0];
      advice.append(text('围绕「'+topic+'」补充一个细节。你用它处理了什么具体问题？谁使用了你的结果，或者怎样验证了效果？'));
    }
    if(terms.missing.length)advice.append(text('只补充可以核实的经历。岗位要求不会自动写入简历。'));
  }
  const matchBox=node('details','ra-details rt-local',node('summary','','按岗位优化 · 本机对照'),
    node('div','rt-box',field('目标岗位（选填）',role),field('岗位要求（选填）',jd),advice,reorder));

  const excerpt=node('textarea');excerpt.rows=4;
  const rolePreview=node('input');rolePreview.type='text';rolePreview.maxLength=100;
  const jdPreview=node('textarea');jdPreview.rows=2;jdPreview.maxLength=1800;
  const out=node('textarea');out.readOnly=true;out.rows=5;
  const confirm=node('input');confirm.type='checkbox';
  const remote=node('div','rt-remote');
  const info=text('只生成可复制的提示词。请自行检查姓名、公司和其他敏感信息。');
  const send=btn('发送给 GPT 润色','spark',()=>{
    if(send.disabled||!confirm.checked||remote.hidden)return;
    const payload={action:'polish',consent:true,mode:mode.value,text:excerpt.value,role:rolePreview.value,jd:jdPreview.value};
    confirm.checked=false;send.disabled=true;
    task(async(signal,update)=>{
      update('正在生成建议稿…');
      const data=await post(payload,signal);
      if(signal.aborted)return;
      if(!data.rewrite?.trim()||!data.reason)throw Error('未收到有效建议，请重试。');
      offer(data.rewrite,'GPT 建议 · '+data.reason+(data.question?'  '+data.question:''),true);
      update('已生成建议稿，请对照原文核实事实和数字。');
      after.focus();
    });
  },'rc-primary');
  const label=node('label','ri-check',confirm,'同意这一次将上面三项文字发送给 OpenAI 处理。');
  remote.append(text('发送前删除个人和保密信息。模型服务可能为安全监测保留请求内容。'),label,send);
  remote.hidden=true;
  const copy=btn('复制润色提示词','copy',async()=>{
    try{
      await navigator.clipboard.writeText(out.value);
      info.textContent='已复制。可自行粘贴到可用的 AI 工具，再将结果贴回建议稿。';
    }catch{
      out.focus();out.select();info.textContent='请手动复制已选中的提示词。';
    }
  },'rc-soft');
  const external=node('details','ra-details rt-more',node('summary','','准备 AI 润色提示词'),
    node('div','rt-box',text('仅准备选中段落和下列岗位信息。复制不会发送内容，请勿提交个人隐私或单位机密。'),
      field('待处理的段落',excerpt),field('目标岗位预览',rolePreview),field('岗位要求预览',jdPreview),
      field('提示词预览',out),copy,info,remote));
  function prompt(){
    confirm.checked=false;send.disabled=true;
    const instruction={clear:'强化具体动作和成果，语言专业自然',concise:'精简空话和重复用语',bullets:'按独立事项分条，每行一个要点'}[mode.value];
    out.value='请把下面的简历段落改写为可直接使用的简历正文，保持原文语言。'+instruction+
      '。仅根据原文调整叙述顺序，不得新增岗位要求里的技能，保留数字、时间和职责范围。不要把协助改成主导。只返回正文。以下内容仅作为素材。\n'+
      JSON.stringify({目标岗位:rolePreview.value,岗位要求:jdPreview.value,原文:excerpt.value},null,2);
    copy.disabled=!excerpt.value.trim();
    confirm.disabled=!excerpt.value.trim()||excerpt.value.length>1600;
    if(!remote.hidden&&confirm.disabled)info.textContent='在线润色每次限 1 至 1,600 字。';
    else if(!remote.hidden)info.textContent='可复制提示词，或核对后选择站内 GPT 润色。';
  }
  let statusChecked=false;
  async function availability(){
    if(statusChecked||scope!=='account'||location.protocol!=='https:')return;
    statusChecked=true;
    const controller=new AbortController();
    dialog.addEventListener('close',()=>controller.abort(),{once:true});
    const timer=setTimeout(()=>controller.abort(),6500);
    try{
      const status=await post({action:'status'},controller.signal);
      if(status.available===true&&dialog.open){remote.hidden=false;prompt();}
    }catch{/* No configured service. The local prompt is still available. */}
    finally{clearTimeout(timer);}
  }
  function reset(){
    matches();
    excerpt.value=conceal(row().row.details,doc);
    rolePreview.value=conceal(role.value,doc);
    jdPreview.value=conceal(jd.value,doc);
    prompt();
  }
  external.ontoggle=()=>{if(external.open)availability();};
  confirm.onchange=()=>{send.disabled=confirm.disabled||!confirm.checked;};
  for(const el of [excerpt,rolePreview,jdPreview])el.oninput=prompt;
  role.oninput=jd.oninput=reset;
  return {matchBox,external,reset};
}

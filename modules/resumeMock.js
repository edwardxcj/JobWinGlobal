import { resumeKeywords } from './resumeChecks.js';

// Only use visible résumé evidence. A pasted job, the target title, imported
// source and contact data cannot count as evidence for a skill.
function excerpt(value,limit=110){
  const clean=String(value||'').replace(/https?:\/\/\S+|\S+@\S+|\+?\d(?:[ \-().]*\d){8,}/gi,'')
    .replace(/^[\s•▪*-]+/,'').replace(/\s+/g,' ').trim();
  const chars=Array.from(clean);
  return chars.length>limit?chars.slice(0,limit).join('')+'…':clean;
}
const personal=/我(?!们)|个人|独立|主导|亲自|\b(?:I|my|myself)\b/i;
const action=/协调|推动|交付|分析|设计|开发|编写|核对|优化|建立|搭建|测试|整理|执行|解决|制定|完成|负责|选择|对比|筛选|提出|调整|\b(?:built|created|decided|reviewed|wrote|tested|designed|coordinated|implemented|developed|led|chose|identified|managed|delivered|resolved|analy[sz]ed)\b/i;
const evidence=/\d+(?:[.,]\d+)?\s*(?:[%％]|人|份|个|天|次|元|小时|分钟|reports?|users?|hours?|days?|tickets?)|交付|上线|改善|采用|通过|减少|增加|提高|缩短|节省|认可|获奖|反馈|\b(?:adopted|shipped|launched|published|delivered|reduced|increased|improved|saved|approved|feedback)\b/i;
const validation=/核对|验证|对比|比较|试验|实验|测试|复核|统计|抽样|记录|验收|反馈|\b(?:checked|verified|compared|validated|tested|measured|reviewed|records?|logs?|feedback|baseline|experiment)\b/i;
const concrete=/当时|曾经|有一次|例如|比如|项目|实习|任职|期间|团队|\b(?:when|while|during|project|role|team|example|internship|at)\b/i;
const plans=/先|第一|前.{0,4}天|初期|开始|\b(?:first|start|begin|initially|week|month)\b/i;

function questions(doc,job,target){
  const jd=String(job?.description||'').slice(0,20000);
  const rows=['experience','projects','achievements','education','summary'].flatMap(key=>doc.groups[key]);
  const all=doc.order.flatMap(key=>doc.groups[key]).map(r=>r.position+' '+r.details).join('\n');
  const {matched,missing}=resumeKeywords(jd,all);
  const skill=matched[0]||resumeKeywords(doc.groups.skills.map(r=>r.details).join('\n')+'\n'+all,'').missing[0];
  const gap=missing[0];
  const jobSkills=new Set(matched);
  const examples=rows.flatMap(row=>{
    const where=excerpt([row.org,row.position].filter(Boolean).join(' · '),54);
    const lines=row.details.split(/[\n。；]+/,8).map(s=>excerpt(s)).filter(Boolean);
    return (lines.length?lines:[where]).filter(Boolean).map(line=>({where,line,
      rank:(jobSkills.size?resumeKeywords(line,'').missing.filter(k=>jobSkills.has(k)).length*3:0)+
        Number(action.test(line))+Number(evidence.test(line))}));
  }).sort((a,b)=>b.rank-a.rank);
  const work=examples[0];
  const proof=examples.find(item=>item!==work&&evidence.test(item.line))||
    examples.find(item=>evidence.test(item.line))||examples[1]||work;
  const place=work?.where||work?.line;
  const role=[excerpt(job?.company,42),target].filter(Boolean).join(' · ');
  const englishRole=(target==='目标岗位'?'this role':'the '+target+' role')+
    (job?.company?' at '+excerpt(job.company,42):'');
  const skillName=skill||excerpt(doc.groups.skills.find(row=>row.details.trim())?.details.split(/[、,，;；\n]/)[0],40);
  const useSkill=skillName?(s=>skill?resumeKeywords(skill,s).matched.length>0:s.toLowerCase().includes(skillName.toLowerCase())):s=>action.test(s);
  const ownership=[s=>personal.test(s)&&action.test(s),'个人行动','哪一步由你亲自完成？请说出具体动作。','Which step did you personally carry out?'];
  const outcome=[s=>evidence.test(s),'实际结果','这件事带来了什么变化？可以用验收或使用反馈说明。','What changed? What feedback or acceptance criteria support that?'];
  const context=[s=>concrete.test(s),'真实场景','当时的任务、时间或协作对象是什么？','What was the assignment, and who was involved?'];
  const verify=[s=>validation.test(s),'核实方式','你如何核实这一点？有哪些记录或反馈可以佐证？','How did you verify that? What records or feedback support it?'];
  const plan=[s=>plans.test(s),'第一步','开始后的第一周，你会先做哪一件事？','What would you do first in week one?'];
  return [
    {label:'自我介绍',source:role,
      zh:'请针对“'+target+'”做一段简短的自我介绍。哪段经历最能说明你适合这份工作？',
      en:'Introduce yourself for '+englishRole+'. Which experience best shows why you are a good fit?',
      checks:[context,ownership,[s=>s.toLowerCase().includes(target.toLowerCase())||/岗位|职位|胜任|适合|应聘|\b(?:role|position|fit|apply)\b/i.test(s),'岗位联系','这段经历会怎样帮助你承担新岗位的工作？','How will that experience help you in this role?']],
      extra:['如果只保留一个细节让面试官记住你，你会选哪个？','What one detail should the interviewer remember about you?']},
    {label:'经历深挖',source:work?.line,
      zh:(place?'谈谈“'+place+'”这段经历。':'回顾一次工作、实习或课程项目。')+'你遇到了什么难题？你和同伴分别做了什么？',
      en:(place?'Think about “'+place+'”. ':'Think of a project, internship or class assignment. ')+'What was difficult, and what did you and your teammates each do?',
      checks:[[s=>/挑战|难|阻碍|问题|限制|风险|冲突|不足|\b(?:challenge|problem|risk|constraint|limited|difficult|issue|deadline)\b/i.test(s),'难点','当时最大的限制是什么？','What was your biggest constraint?'],ownership,outcome],
      extra:['你还考虑过什么方案？为什么没选它？','What alternative did you consider and why did you rule it out?']},
    {label:'成果核实',source:proof?.line,
      zh:proof?'你在简历中写到“'+proof.line+'”。你怎么判断这项工作的效果？':'选一项你完成的任务。你如何判断它对别人有用？',
      en:proof?'Your résumé mentions “'+proof.line+'”. How did you assess its impact?':'Choose a task you completed. How did you know it was useful?',
      checks:[outcome,verify,[s=>/之前|原来|相比|从.{1,20}到|目标|标准|依据|\b(?:before|baseline|previously|target|criteria|from|against)\b/i.test(s),'比较依据','你比较的是哪两个阶段，或使用了什么验收标准？','Which periods or acceptance criteria did you use for comparison?']],
      extra:['哪些变化可能来自其他人或外部因素？','What other factors might have contributed to the result?']},
    {label:'技能应用',source:skillName?(matched.length?'简历与职位描述都提到 ':'简历提到 ')+skillName:role,
      zh:skillName?'你会怎样把 '+skillName+' 用在“'+target+'”的具体任务中？请结合真实经验说明。':'请选一项你熟悉的技能，说明它能为“'+target+'”解决什么问题。',
      en:skillName?'How would you use '+skillName+' in '+englishRole+'? Draw on a real example.':'Choose a skill you know well. What problem could it solve in '+englishRole+'?',
      checks:[[useSkill,'使用场景','请点明使用了什么工具或方法，以及用它处理了什么。','Which tool or method did you use, and for what task?'],ownership,verify],
      extra:['如果原来的方法不再适用，你会怎么调整？','How would you adapt if your original method stopped working?']},
    {label:'入职计划',source:gap?'职位描述提到 '+gap+'，简历中暂未识别到这一关键词。':role,
      zh:gap?'岗位提到了 '+gap+'。你目前掌握到什么程度？入职后会怎样验证或补足这项能力？':'如果加入“'+role+'”，你会在第一个月先了解什么、交付什么？',
      en:gap?'The description mentions '+gap+'. What experience do you have with it, and how would you test or develop that skill?':'If you started '+englishRole+', what would you learn and deliver in your first month?',
      checks:[plan,[s=>/同事|同伴|客户|导师|主管|用户|团队|经理|\b(?:manager|colleague|peer|team|customer|user|client|mentor)s?\b/i.test(s),'协作对象','你会请谁帮助确认优先级或评估进展？','Who would help set priorities or assess your progress?'],verify],
      extra:['如果实际任务和预期有出入，你会如何调整计划？','How would you adapt if the actual work differed from your expectations?']},
  ];
}

export function resumeMock({node,btn,modal,doc,job}){
  const {el,body,close}=modal('简历模拟面试','rm-dialog');
  const note=text=>node('p','rm-note',text);
  const privacy=()=>note('回答仅用于本轮本地练习，关闭即清空。请避免填写联系方式或机密信息。');
  const answers=[];
  let timer,questionsList,index,bilingual;
  function stop(){
    clearInterval(timer);
    timer=undefined;
  }
  function cleanup(){
    stop();
    answers.length=0;
    body.querySelectorAll('textarea').forEach(input=>{input.value='';});
    body.replaceChildren();
  }
  el.addEventListener('close',cleanup,{once:true});
  function render(...children){
    stop();
    body.replaceChildren(...children);
    el.scrollTop=0;
    const heading=body.querySelector('h3');
    if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
  }
  function field(label,input){
    input.setAttribute('aria-label',label);
    return node('label','rm-field',label,input);
  }
  function select(items,initial){
    const select=node('select');
    for(const [value,text] of items){
      const option=node('option','',text);
      option.value=value;
      select.append(option);
    }
    select.value=initial;
    return select;
  }
  const target=node('input');
  target.type='text';
  target.maxLength=80;
  target.autocomplete='off';
  target.value=excerpt(job?.title||doc.contact.target,80);
  target.placeholder='如 产品数据分析师';
  const mode=select([['zh','中文'],['en','English'],['both','中英双语']],el.ownerDocument.documentElement.lang==='en'?'en':doc.language==='en'?'both':'zh');
  const duration=select([[0,'不限时'],[60,'60 秒'],[90,'90 秒'],[120,'120 秒']],90);
  function start(){
    questionsList=questions(doc,job,excerpt(target.value,80)||'目标岗位');
    bilingual=mode.value==='both';
    answers.length=0;
    index=0;
    ask();
  }
  function setup(){
    const summary=node('div','rm-intro',node('h3','','用你的经历回答 5 道面试题'),
      node('p','',job?.company?excerpt(job.company,70)+' · '+excerpt(job.title,80):'自我介绍、经历深挖、成果核实、技能应用、入职计划'));
    const hasFacts=doc.order.some(k=>doc.groups[k].some(row=>row.details.trim()||row.org.trim()||row.position.trim()));
    if(!hasFacts){
      render(summary,note('请先在编辑器中填写工作、项目、教育或技能。未确认的导入原文和模板示例不会用于出题。'),btn('返回编辑',null,close,'rc-primary'));
      return;
    }
    render(summary,field('目标岗位',target),node('div','rm-settings',field('提问语言',mode),field('每题计时',duration)),
      note('可口头练习，也可以写下答案，查看追问和逐题复盘。倒计时结束后仍可继续作答。'),privacy(),
      btn('开始模拟','practice',start,'rc-primary'));
  }
  function prompt(zh,en,tag='h3'){
    return node('div','rm-prompt',node(tag,'',bilingual||mode.value==='en'?en:zh),bilingual?node('p','rm-translation',zh):null);
  }
  function check(q,a){
    const text=(a.main+' '+a.more).trim().normalize('NFKC');
    return q.checks.map(([test,label,zh,en])=>({detected:!!text&&test(text),label,zh,en}));
  }
  function follow(q,a){
    const missing=check(q,a).find(c=>!c.detected);
    return missing?[missing.zh,missing.en]:q.extra;
  }
  function ask(){
    const q=questionsList[index],a=answers[index]??={main:'',more:'',follow:null};
    const clock=node('span','rm-clock');
    const top=node('div','rm-top',node('strong','','第 '+(index+1)+' / '+questionsList.length+' 题 · '+q.label),clock);
    const steps=node('div','rm-steps');
    for(let n=0;n<questionsList.length;n++)steps.append(node('span',n<=index?'rm-past':''));
    const write=(key,label)=>{
      const input=node('textarea');
      input.value=a[key];
      input.maxLength=3000;
      input.rows=key==='main'?5:3;
      input.spellcheck=false;
      input.autocomplete='off';
      input.placeholder=key==='main'?'可记录答题要点，也可直接口头作答':'补充你的回答（可选）';
      input.addEventListener('input',()=>{a[key]=input.value;});
      return field(label,input);
    };
    const more=node('div','rm-more');
    const reveal=()=>{
      a.follow??=follow(q,a);
      more.replaceChildren(prompt(...a.follow,'strong'),write('more','追问回答'));
    };
    if(a.follow)reveal();
    else more.append(btn('查看追问',null,reveal,'rc-soft'));
    render(top,steps,prompt(q.zh,q.en),q.source&&q.source!==''&&!q.zh.includes(q.source)?node('p','rm-source',q.source):'',
      write('main','我的回答'),more,btn('复盘本题','check',review,'rc-primary'),privacy());
    if(!Number(duration.value)){clock.textContent='不限时';return;}
    const end=Date.now()+Number(duration.value)*1000;
    const tick=()=>{
      if(!el.isConnected||el.open===false){cleanup();return;}
      const left=Math.max(0,Math.ceil((end-Date.now())/1000));
      clock.textContent=left?'剩余 '+left+' 秒':'时间到，可继续作答';
      clock.classList.toggle('rm-ending',left<=10);
      if(!left)stop();
    };
    timer=setInterval(tick,1000);
    tick();
  }
  function report(q,a){
    const typed=!!(a.main+a.more).trim();
    const result=node('div','rm-report');
    if(a.main.trim())result.append(node('p','rm-answer',a.main));
    result.append(node('div','rm-follow',node('strong','','面试追问'),prompt(...(a.follow||follow(q,a)),'p'),
      a.more?node('p','rm-answer',a.more):null));
    result.append(note(typed?'按关键词提示可复查的内容，无法判断答案的准确性。':'本题未记录文字，可对照以下问题回顾口头回答。'));
    for(const c of check(q,a)){
      const row=node('div','rm-item',node('strong','',c.label),node('span','',c.detected?'已识别线索':typed?'建议核对':'自查'));
      result.append(node('div',c.detected?'rm-hit':'',row,node('p','rm-check',c.zh)));
    }
    return result;
  }
  function review(){
    const q=questionsList[index],a=answers[index];
    render(node('h3','','第 '+(index+1)+' 题复盘 · '+q.label),prompt(q.zh,q.en,'strong'),report(q,a),
      node('div','rm-actions',btn('再答一次',null,ask),btn(index===questionsList.length-1?'本轮复盘':'下一题','next',()=>{
        if(++index===questionsList.length)finish();
        else ask();
      },'rc-primary')));
  }
  function finish(){
    const written=answers.filter(a=>(a.main+a.more).trim()).length;
    const cards=questionsList.map((q,i)=>node('details','rm-card',node('summary','',(i+1)+'. '+q.label),
      prompt(q.zh,q.en,'strong'),report(q,answers[i])));
    render(node('h3','','已完成 '+questionsList.length+' 道练习'),
      note('共 '+written+' 题记录了文字。展开任意题目，查看回答、追问和复盘建议。'),
      ...cards,privacy(),node('div','rm-actions',btn('清空并再练一轮',null,()=>{answers.length=0;setup();}),btn('结束练习',null,close,'rc-primary')));
  }
  setup();
}

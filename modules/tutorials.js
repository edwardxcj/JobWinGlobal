import { roleExamples } from "./roleExamples.js";

// One editorial focus per case, plus terms heard in the original or a variant.
const situations=[
  [/\b(deadlines?|due date|by tomorrow|before launch)\b/i,/截止|到期|时限|明天|上线前/,"从最晚完成时间倒推，说明谁需要提前确认。"],
  [/\b(delay|delayed|late|behind schedule)\b/i,/晚到|延期|延迟|推迟|滞后/,"区分已经延误的部分和仍有余地的部分。"],
  [/\b(approval|sign-off|approved|authori[sz]ation)\b/i,/审批|批准|授权|签字/,"核实谁能决定、依据是什么、如何留下记录。"],
  [/\b(private|personal information|confidential|sensitive)\b/i,/隐私|个人信息|保密|敏感信息/,"交代哪些信息需要隐藏，哪些人确有使用需要。"],
  [/\b(duplicate|duplicates|double-counting|twice)\b/i,/重复|去重|算两次/,"给出识别同一条记录的依据。"],
  [/\b(errors?|failed|failure|incorrect)\b/i,/出错|错误|失败|报错/,"先找出错前后的操作，再说明如何确认恢复。"],
  [/\b(revisions?|versions?|outdated)\b/i,/版本|改版|修订|旧版|新版/,"确认变化何时生效、影响哪些使用者。"],
  [/\b(pilot|trial|experiment|control group)\b/i,/试点|试验|实验|试用|对照组/,"交代参加的人、对照办法和继续投入的条件。"],
  [/\b(samples?|survey|respondents?)\b/i,/抽样|样本|问卷|受访者/,"说明选择了哪些人或记录，哪些情况可能被遗漏。"],
  [/\b(conversion|activation|retention|rate|rates|percentage)\b/i,/转化率|活跃率|占比|百分之|完成率|到岗率|出席率/,"说明统计的是哪一批对象，分母和观察期怎样确定。"],
  [/\b(budget|costs?|expenses?|spend|savings)\b/i,/成本|预算|费用|支出|节省/,"分清一次性投入和持续开销，再比较同一时期的数字。"],
  [/\b(inventory|stock|warehouse|in stock)\b/i,/库存|盘点|库位|缺货|到货/,"确认当时可用的数量、位置和记录时间。"],
  [/\b(handover|handoff|hand over|take over)\b/i,/交接|交接人|接手|转办/,"列出已经完成的事项和仍需要下一位跟进的部分。"],
  [/\b(interviewers?|candidates?|applicants?)\b/i,/面试官|候选人|应聘者/,"注意对方已知的信息，讲清评价依据和后续安排。"],
  [/\b(training|trainees?|teach|coach)\b/i,/教学|培训|学员|带教/,"想一想怎样看出学员能自己完成任务。"],
  [/\b(open rate|opens|clicks|unsubscribes?|opt-outs?)\b/i,/点击|打开率|退订|曝光/,"联系后续行动判断效果，留意用户流失。"],
  [/\b(customers?|clients?|users?)\b/i,/客户|顾客|商户|用户|读者|群众|观众/,"先弄清服务对象想完成的事和遇到的困难。"],
  [/\b(new hires?|new employees?|beginner|newcomers?)\b/i,/新员工|新人|第一次|初学者/,"考虑对方还不熟悉的环节，给出可以照做的指引。"],
  [/\b(suppliers?|vendors?)\b/i,/供应商|供方/,"区分对方的口头说明和可以核实的交付条件。"],
  [/\b(more than|fewer|higher|lower|increase|rise|fall|drops?)\b/i,/增加|下降|上升|少了|增长|减少|翻倍/,"先找到比较的基准，再解释变化可能由什么造成。"]
];
const englishSignals=[
  [/\b(?:first step|first|start with|where would you start|prioriti[sz]e)\b/i,"先交代最先做什么，以及为什么先做。"],
  [/\b(?:which|choose|decide|pick|select|prefer)\b/i,"说出选择和比较标准。"],
  [/\b(?:why|what drew|what attracts|motivated|motivation)\b/i,"把理由和具体经历或证据放在一起。"],
  [/\b(?:tell me about|example|describe a time|when did you|have you ever)\b/i,"用真实事例交代当时的行动与结果。"],
  [/\b(?:difference|differ|disagree|conflict|trade-offs?|balance|resolve)\b/i,"说明冲突在哪里，以及如何取舍。"],
  [/\b(?:measure|evaluate|assess|judge|metric|compare|track)\b/i,"给出可核实的衡量标准或参照物。"],
  [/\b(?:check|verify|confirm|validate|investigate|evidence|identify|find out|test)\b/i,"点明要查的事实和验证方法。"],
  [/\b(?:explain|say|reply|respond|tell|ask|clarify|communicate|persuade|inform)\b/i,"演示一句会对对方说的话。"],
  [/\b(?:ensure|avoid|prevent|protect|reduce)\b/i,"说明风险在哪一步出现，以及你会如何防范。"],
  [/\b(?:change|improve|update|adjust|increase|adapt|redesign)\b/i,"说明改变前后的差别，给出观察办法。"],
  [/\b(?:how many|how much|how long|how often)\b/i,"明确数值、单位、时间范围和依据。"],
  [/\b(?:what if|if|unless|without|only|instead of)\b/i,"注意题中的限制，说明它会怎样改变做法。"],
  [/\b(?:walk me through|describe|outline|plan|steps|process)\b/i,"按顺序概括关键步骤，避免罗列所有细节。"],
  [/\b(?:how would you|how do you|how could you|how should|how can|how to)\b/i,"讲清具体做法，补上理由和检查办法。"],
  [/\b(?:what would you|what do you|what should|what could|what will|what)\b/i,"先给出直接答案，再解释依据。"],
  [/\b(?:who|whose|whom)\b/i,"先明确参与人和职责。"],
  [/\b(?:when|under what conditions)\b/i,"说明时点或触发条件。"]
];
const chineseSignals=[
  [/第一步|第一句|先联系|先做|先看|先查|先问|首先|优先/,"先说最要紧的一步，再解释排序依据。"],
  [/为什么|原因|动机|选择|吸引/,"用具体事实说明理由，区分已经确认和仍需核实的部分。"],
  [/衡量|评估|判断|比较|对比|标准|依据/,"指出比较对象、标准和结论的适用范围。"],
  [/核对|核实|核验|查证|排查|验证|识别|检查/,"说明到哪里查、拿什么比、怎样确认。"],
  [/说服|沟通|回应|解释|回复|答复|安抚|请教|询问|追问|怎么说|怎么问|汇报|告知|通知/,"可以直接演示一句话，再交代后续安排。"],
  [/改善|优化|调整|改进|提高|提升|减少|缩短/,"把变化前后的效果放在一起比较。"],
  [/风险|避免|防止|预防|保证|确保/,"说清预防动作和事后检查各是什么。"],
  [/经历|举例|讲一次|说一次|例子/,"回到亲身做过的一件事，讲自己的贡献。"],
  [/如果|只有|还没|来不及|仍然|不足|但是|无法|临时|突然/,"注意这个条件对原方案的限制。"],
  [/怎样|如何|怎么/,"展开具体方法，讲清动作的先后关系。"],
  [/哪些|哪个|什么|多少/,"先交代结论或关键事实，随后说明依据。"]
];
function listeningCues(texts, first, bilingual) {
  const cues=[first];
  const distinct=hit=>hit&&cues.every(([prev])=>!prev.toLowerCase().includes(hit.toLowerCase())&&!hit.toLowerCase().includes(prev.toLowerCase()));
  for(const [en,zh,tip] of situations){
    const hit=texts[0].match(bilingual?en:zh)?.[0];
    if(distinct(hit)){cues.push([hit,tip]);break;}
  }
  for(const [re,explanation] of bilingual?englishSignals:chineseSignals){
    const hit=texts.map(text=>text.match(re)?.[0]).find(Boolean);
    if(distinct(hit))cues.push([hit,explanation]);
    if(cues.length===3)break;
  }
  return cues;
}
function followTip(zh){
  if(/如果|假如|假设|若|仍然|不接受|怎么办|却又|万一|不愿|不同意|坚持|还是不/.test(zh))
    return "先说新条件让原方案的哪一步失效，再给替代办法，最后说明怎样确认对方可以接受。";
  if(/谁|你个人|自己|独立|你负责|你的角色|哪部分|哪一部分/.test(zh))
    return "说清楚谁做了决定、你亲自做了什么。需要别人协助的部分，也要点明交接对象。";
  if(/下次|重来|重新来|反思|学到|教训|再做|后悔/.test(zh))
    return "挑出上次处理得不够好的一步，说明重做时会提前做什么、如何检验改进。";
  if(/核实|确认|证明|检验|验证|依据|知道|评估|衡量/.test(zh))
    return "点出能查到的具体记录，再说结果符合什么条件时才认可这个判断。";
  if(/回应|怎么说|怎么答|解释|沟通|回复/.test(zh))
    return "试着用一句对方能听懂的原话开头，再说明下一步会怎样跟进。";
  return "先直接回答追问里新增的细节，再补充一个理由或做法，省去已经说过的背景。";
}

function followUps(q,data,en) {
  if(q.kind==="quick"){
    const next=data[en?"en-next":"cn-next"][q.id];
    if(!en)return [[null,next[0],null,next[1]]];
    return [next];
  }
  return q.followUpsZh.map((zh,i)=>{
    const answer=data.follows[q.id+"-follow-"+(i+1)];
    return [q.followUpsEn?.[i],zh,en?answer[0]:null,answer[en?1:0]];
  });
}

// Core 30 + 15 have their own authored workbook entries. Keep the legacy IDs,
// existing long answers, source references and follow-up order unchanged.
export function attachTutorials(primary,market,data,sources,notice) {
  const en=market==="foreign";
  const prefix=en?"en":"cn";
  for(const q of primary) {
    if(q.lesson)continue;
    const raw=data[market][q.id], more=data[prefix+"-more"][q.id];
    const short=q.kind==="quick";
    const coaching=short?data[prefix+"-coach"][q.id]:null;
    const [question,caseEn,caseZh,proofEn,proofZh]=roleExamples(q);
    const [key,meaning]=en?raw.slice(2):[raw[1],more[2]];
    const variants=en ? [raw.slice(0,2),more.slice(0,2),more.slice(2,4)] :
      [raw[0],...more.slice(0,2)].map(text=>[null,text]);
    const originals=en ? [q.questionEn,...variants.map(pair=>pair[0])] : [q.questionZh,...variants.map(pair=>pair[1])];
    const cues=listeningCues(originals,[key,meaning],en);
    const [formula,focus,method,outcome]=data.methods[data.frames[q.id]];
    const follows=followUps(q,data,en);
    if(short){
      q.followUpsZh=follows.map(row=>row[1]);
      if(en)q.followUpsEn=follows.map(row=>row[0]);
      q.assessesZh=coaching[0];
      q.structureZh=coaching.slice(1,4);
      q.commonMistakesZh=[en?coaching[4]:raw[2]];
    }
    q.tutorial={
      zh:q.questionZh, en:q.questionEn, point:q.assessesZh, variants,cues,focus,
      intent:[method,question,outcome],
      avoid:q.commonMistakesZh.map(t=>t.replace(/[。；]$/,"")).join("。")+"。",
      formula,steps:q.structureZh,sampleEn:q.sampleAnswerEn,sampleZh:q.sampleAnswerZh,
      slots:[
        ["题目线索",en?"用这处原文确认题意，再补充自己遇到的具体情况。":meaning,en?key:null,en?meaning:key],
        ["工作素材","讲你经手的任务，交代自己负责的范围。",caseEn,caseZh],
        ["结果依据","用你能说明来源的记录或反馈验证结果。",proofEn,proofZh]
      ],
      follows,followTips:follows.map(row=>followTip(row[1])),
      sources:q.sourceIds?.map(id=>sources.get(id)),notice
    };
  }
}

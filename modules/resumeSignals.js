// A tiny on-device classifier of writing patterns, not of people. These are
// original synthetic sentences. Inference never adds a user's text to the corpus.
// Each class has the same number of Chinese and English examples.
const samples=[
  // Self-description without a concrete example.
  [
    '本人工作认真负责','有很强的团队合作精神','做事踏实细心','性格开朗，乐于沟通',
    '学习能力强，适应环境快','具备良好的沟通能力','为人诚实可靠','做事严谨，注重细节',
    '我有较强的责任心','积极进取，勇于挑战','具备优秀的执行能力','抗压能力强',
    '我积极主动，勤奋好学','有出色的组织协调能力','思维敏捷，善于创新','对工作充满热情',
    '拥有良好的团队协作能力','富有创造力','为人真诚，性格随和','吃苦耐劳，服从安排',
    '责任感强，认真踏实','做事有条理，善于沟通','有良好的职业素养','具有较强的逻辑思维能力',
    '自我驱动力强','善于分析并解决问题','善于学习，适应能力强','有很好的时间管理能力',
    '有亲和力，善于与人合作','沟通表达能力突出','工作态度端正，执行力强','细致耐心，富有责任心',
    'I am a highly motivated professional','Excellent communication skills','Hardworking and reliable','Strong team player',
    'Highly organized and detail oriented','A quick learner with a positive attitude','Passionate about my work','I thrive under pressure',
    'Excellent interpersonal skills','I am a dedicated and proactive person','Strong problem solving skills','Highly motivated self starter',
    'An enthusiastic and creative thinker','I have a strong work ethic','Great attention to detail','Results driven and resourceful',
    'Fast learner and effective communicator','I work well with others','Skilled at multitasking','Strong analytical abilities',
    'I am flexible and adaptable','A natural leader and team player','Outstanding time management skills','I have a can do attitude',
    'A responsible and diligent professional','Reliable with excellent people skills','I am an independent thinker','A committed and enthusiastic individual',
    'Great at solving problems','A motivated individual with a passion for learning','I am efficient and dependable','I am always eager to learn',
  ],
  // Activities or responsibilities.
  [
    '负责日常运营工作','主要负责数据整理和分析','负责客户服务和售后跟进','协助部门处理行政事务',
    '参与项目开发','协助经理安排会议','负责仓库日常管理','处理客户咨询和投诉',
    '每周核对采购订单','跟进供应商交货进度','负责整理业务报表','配合团队开展市场调研',
    '参与公司产品设计','协助整理合同资料','负责维护系统','负责销售工作',
    '协助招聘面试和入职办理','向客户介绍产品','按月编制财务报表','进行生产设备巡检',
    '负责项目管理与协调','日常工作包括文件归档','参与软件测试','负责处理各项日常事务',
    '协助团队完成相关工作','使用表格整理数据','维护客户关系','参与部门培训',
    '每周编写分析报告','协调项目进度','负责线上内容运营','参与需求沟通与方案讨论',
    'Responsible for daily operations','Handled customer inquiries','Assisted with project management','Worked on software development',
    'Prepared monthly financial reports','Participated in team meetings','Coordinated deliveries with suppliers','Managed daily administrative tasks',
    'Assisted the team with data analysis','Handled sales and customer support','Worked on marketing campaigns','Maintained customer records',
    'Supported recruitment and onboarding','Reviewed purchase orders','In charge of day to day office operations','Scheduled meetings and interviews',
    'Responsible for testing new features','Helped organize events','Worked with the product team','Managed social media accounts',
    'Collected and analyzed sales data','Performed routine maintenance','Responsible for client communications','Contributed to website development',
    'My duties included filing documents','Assisted with preparing weekly reports','Handled customer complaints','Worked on various projects',
    'Maintained inventory records','Coordinated project schedules','Responsible for database management','Provided technical support',
  ],
  // A concrete output, a change, or an observed use of the work.
  [
    '将等待时间从三天缩短到一天','减少设备停机时间 15%','修复故障，恢复客户访问','梳理需求后交付了可用原型',
    '销售额同比增长 12%','开发的报表被财务部门采用','方案通过客户验收','发布新版操作手册',
    '项目按期上线','把出错率从 5% 降至 2%','完成 35 份订单核对','为 80 位客户解决问题',
    '整理并交付测试报告','编写的脚本被其他团队复用','降低了采购成本','缩短报表生成时间',
    '提高了订单处理效率','协调供应商，确保货物按时交付','协助团队完成系统上线','自动化流程节省了每周 6 小时',
    '改进表单，用户完成率提升 9%','处理了 20 起客户投诉','分析结果用于调整库存计划','参与项目并通过验收',
    '新流程覆盖 6 家门店','经审核发布了培训课程','提出的建议获部门批准','优化系统，响应速度提升',
    '为新人制作了培训手册','推动项目按期交付','负责的模块已上线使用','撰写的研究报告获奖',
    'Reduced processing time by 20%','Cut waiting time from 8 days to 3 days','Saved 4 hours per week','Improved customer satisfaction',
    'Increased sales by 14%','The team adopted my checklist','Delivered a working prototype','Launched a new booking system',
    'Resolved 30 support tickets','Helped reduce operating costs','Published the final report','Restored service after an outage',
    'Automated reporting and reduced errors','Completed 25 contract reviews','Shipped a new feature on time','Improved response times by 15%',
    'Created a dashboard used by three teams','The client approved our proposal','Trained 12 new employees','Delivered the project ahead of schedule',
    'My research informed the launch decision','Prepared a guide adopted by the sales team','Eliminated duplicate records','Handled 70 customer requests per week',
    'Raised the completion rate from 40% to 52%','Assisted with a successful product launch','Produced a training manual','The change saved the team time',
    'Managed a project delivered on schedule','Shared a template reused by other teams','Reduced manual work','Supported a rollout across 15 stores',
  ],
];

// Chinese character n-grams avoid a tokenizer download. English words and
// adjacent pairs keep phrases distinct. Numeric features ignore the values.
const stopword=/^(?:a|an|am|and|are|as|at|by|for|in|is|of|on|the|to|was|with|i|my)$/;
function features(text){
  const keys=new Set();
  const tokens=text.normalize('NFKC').toLowerCase().match(/[\p{Script=Han}]+|[a-z]+|\d+(?:[.,]\d+)*%?/gu)||[];
  let previous='';
  for(const t of tokens){
    if(/^\d/.test(t)){
      keys.add(t.endsWith('%')?'%':'#');
      previous='';
    }else if(/^[a-z]/.test(t)){
      if(previous&&!(stopword.test(previous)&&stopword.test(t)))keys.add(previous+' '+t);
      if(!stopword.test(t))keys.add(t);
      previous=t;
    }else{
      for(let n=2;n<=3;n++)for(let i=n;i<=t.length;i++)keys.add(t.slice(i-n,i));
      previous='';
    }
  }
  return [...keys];
}

function softmax(vectors){
  const z=[0,0,0];
  const scale=1/Math.sqrt(vectors.length);
  for(const w of vectors)for(let j=0;j<3;j++)z[j]+=w[j]*scale;
  const p=z.map(t=>Math.exp(t-Math.max(...z)));
  const sum=p[0]+p[1]+p[2];
  return p.map(x=>x/sum);
}

let weights;
function train(){
  const model=new Map();
  const examples=samples.flatMap((sentences,label)=>sentences.map(sentence=>{
    const vectors=features(sentence).map(key=>{
      if(!model.has(key))model.set(key,new Float64Array(3));
      return model.get(key);
    });
    return {label,vectors};
  }));
  // Multiclass logistic regression, stochastic cross-entropy updates.
  // Use a seeded shuffle so equivalent input always yields the same advice.
  let seed=31;
  for(let epoch=0;epoch<18;epoch++){
    for(let i=examples.length-1;i>0;i--){
      seed=(seed*16807)%2147483647;
      const k=seed%(i+1);
      [examples[i],examples[k]]=[examples[k],examples[i]];
    }
    for(const {label,vectors} of examples){
      const p=softmax(vectors);
      const rate=.45/(Math.sqrt(vectors.length)*(1+epoch*.09));
      for(const w of vectors)for(let j=0;j<3;j++)w[j]+=rate*((j===label?1:0)-p[j]);
    }
  }
  return model;
}

function predict(text){
  weights??=train();
  const keys=features(text);
  const known=keys.map(key=>weights.get(key)).filter(Boolean);
  if(known.length<2||known.length<keys.length*.18)return;
  const p=softmax(known);
  const label=p.indexOf(Math.max(...p));
  const margin=p[label]-Math.max(...p.filter((_,i)=>i!==label));
  // No finding for short, unfamiliar or ambiguous descriptions.
  return p[label]>=.64&&margin>.32?{label,margin}:undefined;
}

const advice=[
  ['用经历说明优势','挑一句自我评价，补上展示这项能力的真实场景、你的做法和反馈。'],
  ['补充工作产出','这句更像职责描述。可补上交付了什么、由谁使用，或这项工作解决了什么问题。'],
  ['核对成果依据','这句有成果或工作量线索。保留真实的交付物和使用场景，涉及数字时核对统计范围和时间。'],
  ['说明个人分工','保留参与或协助的表述，写清自己完成的具体步骤，以及如何与团队配合。'],
];
export function resumeSignals(doc){
  const best=new Map();
  for(const section of ['summary','experience','projects','achievements','education']){
    const rows=doc?.groups?.[section];
    if(!Array.isArray(rows))continue;
    for(const row of rows){
      if(typeof row?.details!=='string')continue;
      const lines=row.details.split(/[\r\n。！？；]+|[.!?;]\s+/u);
      for(const line of lines){
        const excerpt=line.trim().replace(/^(?:[-•▪*]|\d{1,2}(?:[)、]|\.(?!\d)))\s*/,'');
        if(excerpt.length<4||excerpt.length>120||/@|https?:\/\/|\d{8,}/i.test(excerpt))continue;
        const result=predict(excerpt);
        if(!result)continue;
        let {label,margin}=result;
        if(label===1&&/协助|参与|配合|\b(?:assisted|helped|participated|contributed|supported)\b/i.test(excerpt))label=3;
        const prior=best.get(label);
        if(!prior||margin>prior.margin)best.set(label,{section,excerpt,margin});
      }
    }
  }
  return [...best].sort(([a],[b])=>[0,3,1,2].indexOf(a)-[0,3,1,2].indexOf(b)).map(([i,{section,excerpt}])=>{
    const [label,detail]=advice[i];
    return {section,excerpt,label,detail};
  });
}

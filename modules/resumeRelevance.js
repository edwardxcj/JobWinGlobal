import { resumeKeywords } from './resumeChecks.js';

// A title can supply a weak hint when a board has no description. The first
// column identifies a role family. The second lists common areas of work;
// comma separates topics, | separates expressions for the same topic.
// These terms are only for ranking existing text, never for writing claims.
const families=[
  ['数据分析|商业分析|业务分析|经营分析|数据运营|data analyst|business analyst|business intelligence|data analytics|BI analyst',
    '分析数据|统计分析|data analysis|analyzing data|analysing data|销售数据|业务数据|经营数据|用户数据|交易数据|订单数据|sales data|business data|user data,数据整理|整理数据|数据汇总|汇总数据|数据统计|统计数据|data preparation,数据清洗|清洗数据|data cleaning|data cleansing,销售报表|数据报表|运营报表|业务报表|分析报表|报表|sales reporting|report generation|report preparation|reports|reporting,销售看板|数据看板|指标看板|看板|仪表盘|dashboard|dashboards,数据可视化|可视化|data visualization|data visualisation|visualization|visualisation,漏斗|funnel,指标体系|metrics|KPI,用户画像|用户分群|segmentation,留存|retention,归因分析|attribution,SQL,Python,Excel,Tableau,Power BI|PowerBI,A/B测试|A/B 测试|A/B testing'],
  ['数据工程|大数据|数据平台|data engineer|analytics engineer|data platform',
    '数据仓库|数仓|data warehouse,数据管道|数据链路|data pipeline|data pipelines,数据建模|data modeling|data modelling,ETL,SQL,Spark,Airflow,Kafka,数据质量|data quality'],
  ['数据科学|算法|机器学习|人工智能|深度学习|data scientist|data science|machine learning|deep learning|AI engineer',
    '特征工程|feature engineering,模型训练|训练模型|model training,推理|inference,推荐系统|recommender systems,模型评估|model evaluation,大模型|LLM|LLMs|large language model,微调|fine-tuning,自然语言处理|NLP,计算机视觉|computer vision,Python,PyTorch,TensorFlow'],
  ['后端|后台开发|软件开发|软件工程|服务端|backend|back-end|software engineer|software developer|full stack',
    '接口开发|开发接口|API|APIs|RESTful,微服务|microservices,数据库|database|databases,并发|concurrency,缓存|caching,分布式|distributed systems,响应时间|延迟|latency,重构|refactored|refactoring,单元测试|unit tests|unit testing,Java,Spring Boot|SpringBoot,Golang,C++,C#,Python,Node.js|NodeJS,Redis,MySQL'],
  ['前端|网页开发|frontend|front-end|web developer|full stack',
    '页面性能|web performance,响应式|responsive,组件库|components,可访问性|accessibility,HTML,CSS,JavaScript,TypeScript,React,Vue,Angular'],
  ['运维|云计算|云平台|基础架构|基础设施|DevOps|SRE|infrastructure|site reliability|platform engineer|cloud engineer',
    '部署|deployment|deployed,监控告警|monitoring|alerting,故障处理|incident response,可用性|uptime,容器|containers,Docker,Kubernetes|K8s,Linux,AWS,Azure,GCP,CI/CD,Terraform'],
  ['测试工程|软件测试|质量保证|test engineer|QA engineer|software testing|quality assurance',
    '测试用例|test cases,回归测试|regression testing,自动化测试|test automation|automated testing,性能测试|performance testing,缺陷|defects|bug reports,Selenium,Playwright'],
  ['产品经理|产品运营|产品管理|产品策划|product manager|product management|product owner|product operations',
    '需求分析|需求调研|需求梳理|梳理需求|收集需求|requirements analysis|requirements gathering,用户需求|user needs,用户反馈|user feedback,用户调研|用户研究|用户访谈|user research|user interviews,产品迭代|版本迭代|product iterations,产品路线图|roadmap,原型|prototype|prototypes,竞品分析|competitive analysis,PRD,A/B测试|A/B 测试|A/B testing'],
  ['项目管理|项目经理|项目工程师|项目协调|project manager|project engineer|project coordinator|project management|program manager|PMO',
    '项目进度|跟进项目|进度管理|跟踪进度|project schedule|scheduling,项目交付|按期交付|如期交付|project delivery,跨部门|跨团队|cross-functional,协调资源|资源协调|资源调配|resource allocation,里程碑|milestones,验收|acceptance testing,相关方|利益相关者|stakeholders,风险管理|风险评估|risk assessment|risk management,预算|budget|budgets,Jira,Scrum'],
  ['用户体验|交互设计|产品设计|视觉设计|平面设计|UX|UI|product designer|graphic designer|visual designer',
    '用户研究|用户访谈|user research|user interviews,原型|prototype|prototypes,可用性测试|usability testing,设计系统|design system,设计规范|design guidelines,品牌视觉|visual identity,线框图|wireframes,Figma,Sketch,Photoshop,Illustrator'],
  ['营销|市场推广|品牌推广|新媒体|内容运营|社交媒体|marketing|social media|content strategist|growth manager',
    '市场调研|市场研究|market research,投放|广告|advertising|ads,推广活动|营销活动|活动策划|campaigns|campaign,获客|acquisition,转化率|conversion rate|conversions,品牌传播|brand awareness,文案|copywriting,内容策划|content strategy,社媒|社交媒体|social media,小红书,公众号,短视频|short video,SEO,SEM,GA4'],
  ['运营专员|运营经理|运营主管|运营助理|业务运营|平台运营|活动运营|operations specialist|operations manager|operations coordinator|business operations',
    '流程优化|优化流程|process improvement,执行活动|活动策划|活动执行|campaigns,业务流程|SOP,活动复盘|运营分析|运营报表|运营数据,用户增长|用户留存|用户活跃|user engagement,订单处理|处理订单|order processing'],
  ['电商|店铺运营|跨境运营|e-commerce|ecommerce|marketplace operations',
    '商品上架|上新|product listings,选品|product selection,店铺|网店|storefront,促销|promotions,转化率|conversion rate,订单|orders,客单价|average order value,GMV,Shopify'],
  ['销售|客户经理|商务拓展|业务拓展|sales|account executive|account manager|business development',
    '客户开发|开发客户|拓展客户|新客户|拓客|prospecting|new clients|new customers,客户维护|维护客户|维护老客户|客户关系|客户管理|管理客户|客户关系管理|维护客情|client relationships|customer relationships|account management,客户沟通|与客户沟通|跟进客户|客户跟进|对接客户|客户对接|client communication|client meetings|client interactions,订单跟进|跟进订单|跟踪订单|订单进度|订单跟踪|order tracking|order follow-up,客户服务|客户回访|接待客户|回访客户|client services,商机|销售线索|潜在客户|leads|sales pipeline,客户拜访|拜访客户|client visits,报价|报价单|quotations|quotes,签约|签单|签订合同|closed deals|signed contracts,回款|收款|collections,营收|销售额|revenue,续约|续费|renewals,谈判|negotiation|negotiated,CRM,Salesforce'],
  ['客服|客户服务|客户支持|客户成功|售后|customer service|customer support|customer success|client services',
    '客户沟通|与客户沟通|customer communication|communicating with customers,工单|tickets,投诉|客诉|complaints,用户咨询|客户咨询|inquiries|enquiries,客户回访|回访客户|回访用户|follow-up calls,客户反馈|客户问题|customer feedback|customer issues,响应时间|response time,客户满意度|满意度|customer satisfaction|CSAT,退款|退换货|refunds,客户留存|customer retention,续约|续费|renewals,Zendesk'],
  ['采购|供应链|寻源|供应商管理|procurement|purchasing|sourcing|buyer|supply chain',
    '供应商|供应商管理|supplier|suppliers|vendor|vendors,询价|比价|RFQ,招投标|招标|tenders|tendering,报价单|询报价|采购报价|报价管理|quotations,采购订单|采购单|purchase orders|purchase order,采购成本|降本|成本控制|cost savings|cost control,议价|谈判|negotiation|negotiated,交期|交货周期|lead time|lead times,库存|inventory,ERP,SAP'],
  ['物流|仓储|仓库|库存管理|运输|调度|logistics|warehouse|inventory|supply chain',
    '库存管理|库存|inventory management|inventory|stock levels,盘点|stocktaking|cycle counts,入库|出库|inbound|outbound,配送|发货|shipping|dispatch,货运|freight,清关|报关|customs clearance,仓配|仓储|warehousing,拣货|picking,WMS'],
  ['财务|会计|出纳|核算|finance|accountant|accounting|financial analyst|FP&A|bookkeeper',
    '财务报表|financial statements|financial reporting,核算成本|成本核算|cost accounting,应收|accounts receivable,应付|accounts payable,财务分析|financial analysis,发票|开票|invoice|invoices|invoicing,对账|核对账目|reconciliation|reconciliations|reconciled,记账|凭证|总账|general ledger|bookkeeping,结账|月结|month-end close,税务|报税|纳税|tax returns,预算|budget|budgets|budgeting,现金流|cash flow,报销|expense claims,Excel,SAP'],
  ['合规|风控|风险管理|审计|法务|律师|compliance|risk management|risk analyst|audit|auditor|legal counsel|lawyer',
    '风险评估|风险识别|risk assessment,内控|内部控制|internal controls,尽职调查|尽调|due diligence,合同审核|审核合同|审查合同|合同审查|contract review,监管要求|regulatory requirements,反洗钱|AML,客户尽调|KYC,审计底稿|audit working papers'],
  ['招聘|人事|人力资源|recruiter|recruitment|recruiting|talent acquisition|human resources|HR|HRBP',
    '简历筛选|筛选简历|初筛|resume screening|screened resumes,候选人|candidate|candidates,面试|interviews|interviewing,入职|onboarding,离职|offboarding,薪资|薪酬|工资|payroll|compensation,员工关系|employee relations,绩效考核|绩效管理|performance reviews,社保|social insurance,员工培训|staff training'],
  ['行政|文秘|秘书|办公室助理|综合管理|administrative|executive assistant|office manager|office administration|secretary',
    '会议安排|安排会议|会议组织|组织会议|会务|scheduled meetings|meeting coordination,会议纪要|会议记录|meeting minutes,日程|行程|calendar management,差旅|机票|travel arrangements,档案|归档|文件整理|整理文件|整理资料|filing|records management,办公用品|office supplies,来访接待|接待访客|reception,公文|起草文件|official correspondence,报销|expense claims'],
  ['文控|文档管理|档案管理|document control|document controller|records management',
    '文件归档|归档文件|档案整理|整理档案|archiving|filing,文件修订|版本管理|版本控制|version control|revisions,文件发放|文件分发|document distribution,文件审核|审核文件|document review'],
  ['制造|工艺工程|生产管理|机械工程|机械设计|机械类|设备工程|生产工程|manufacturing|mechanical engineer|process engineer|production engineer',
    '生产线|产线|production line,生产工艺|工艺优化|process optimization,设备维护|设备保养|equipment maintenance,机械制图|工程图|engineering drawings,模具|tooling,装配|assembly,精益生产|lean manufacturing,良率|yield rate,加工中心|CNC,SolidWorks,AutoCAD'],
  ['质检|质量管理|质量工程|品质工程|quality engineer|quality control|quality management',
    '质量检测|质量检查|检验|inspection,不良率|缺陷率|defect rate,良率|yield rate,质量体系|quality systems,纠正措施|corrective actions,根因分析|root cause analysis,ISO 9001|ISO9001,六西格玛|six sigma'],
  ['电气|自动化工程|电子工程|硬件工程|嵌入式|electrical engineer|automation engineer|electronics engineer|embedded systems',
    '电路设计|电路板|circuit design|PCB,控制系统|control systems,设备调试|commissioning,固件|firmware,单片机|microcontroller,PLC,SCADA'],
  ['建筑设计|建筑工程|土木|施工|工程造价|civil engineer|structural engineer|construction|quantity surveyor',
    '施工现场|现场施工|施工管理|construction site,施工图|工程图|construction drawings,工程量|工程预算|概算|造价|cost estimates,结构设计|structural design,工程验收|竣工验收,BIM,Revit,AutoCAD'],
  ['银行|金融|信贷|投资分析|banking|credit analyst|investment analyst',
    '授信|信用评估|credit assessment,贷款|信贷审批|loan|loans,估值|valuation,财务模型|financial models|financial modeling,投资组合|portfolio management,风险评估|risk assessment,尽职调查|due diligence,理财产品|基金产品|investment products'],
  ['零售|门店|店长|导购|retail|store manager|store associate',
    '陈列|merchandising,补货|replenishment,排班|staff scheduling,收银|cashier|POS,盘点|stocktaking,顾客服务|customer service,销售额|store sales'],
  ['外贸|国际贸易|进出口|international trade|export specialist',
    '海外客户|国外客户|overseas clients,外贸订单|出口订单|export orders,询盘|inquiries,报关|清关|customs clearance,提单|bill of lading,信用证|letter of credit,国际货运|海运|freight forwarding'],
  ['教师|老师|教学|教研|讲师|teacher|teaching|instructor|lecturer',
    '课程设计|开发课程|curriculum,课件|备课|lesson plans,授课|课堂|taught,学生辅导|辅导学生|tutoring,教学评估|学习成果|learning outcomes'],
  ['酒店|宾客服务|前台接待|酒店前台|礼宾|hotel|hospitality|concierge|receptionist|front desk|guest services',
    '客房预订|酒店预订|预订管理|reservations|bookings,宾客服务|接待宾客|guest relations|guest experience,前台接待|front desk|front office,入住登记|办理入住|check-in|check-ins,退房|check-out|check-outs,客房服务|housekeeping|room service,礼宾服务|concierge,Opera PMS'],
  ['餐饮|餐厅|餐馆|咖啡师|西餐厨师|restaurant|catering|barista|waiter|waitress|chef|food service',
    '接待顾客|服务顾客|table service,点单|点餐|taking orders|took orders,备餐|备菜|food preparation|prepared meals,食品安全|食品卫生|food safety,菜单|menu,咖啡|coffee|espresso,收银|收款|cash handling|POS'],
  ['护理|护士|养老|照护|照护员|nurse|nursing|aged care|personal care assistant|disability support',
    '护理记录|照护记录|care documentation|care notes,患者护理|病人护理|patient care,个人护理|生活照护|personal care,护理计划|照护计划|care plans,日常生活|daily living,交接班|handover,健康教育|patient education'],
  ['公务员|综合岗|科员|公共服务|政务|街道办|综合执法|civil service|public administration',
    '群众服务|服务群众|群众来访|民生,政务服务|办事窗口|窗口服务,政策解读|政策宣传|政策调研,材料审核|审核材料,公文|起草文件|official correspondence,基层治理|社区治理|社区服务|community services'],
];

const clean=value=>String(value??'').slice(0,20000).normalize('NFKC')
  .replace(/https?:\/\/\S+|[a-z0-9._%+-]{1,64}@[a-z0-9.-]+/gi,' ').replace(/\s+/g,' ').trim();
function pattern(aliases){
  const alternatives=aliases.split('|').sort((a,b)=>b.length-a.length).map(term=>{
    const word=term.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/[ -]/g,'[ -]');
    return /[a-z]/i.test(term)?'(?<![a-z0-9_])'+word+'(?![a-z0-9_])':word;
  });
  return new RegExp(alternatives.join('|'),'i');
}
const roles=families.map(([title,topics])=>({role:pattern(title),topics:topics.split(',').map(pattern)}));

// Compile the query once for a whole résumé. A direct JD match outweighs
// any number of title hints, and repeated words never increase the score.
// Reasons are always spans of the candidate's text, not inferred skills.
export function resumeRelevance(title,description){
  const roleText=clean(title),jd=clean(description)
    .replace(/\b(?:ideal|successful|selected|qualified|suitable|shortlisted|potential) candidates?\b/gi,' ')
    .replace(/(?:面试流程|面试地点|招聘流程|招聘岗位|招聘人数|薪资待遇|薪酬待遇)/g,' ');
  const rules=[];
  function consider(re,hint=0){
    const weight=re.test(jd)?20:re.test(roleText)?4:hint;
    if(weight)rules.push({re,weight});
  }
  for(const {role,topics} of roles){
    // A family label can be incidental, e.g. 销售 in 销售报表. A
    // concrete task for the role should always outrank that label.
    const hint=role.test(roleText)?2:role.test(jd)?1:0;
    if(hint)rules.push({re:role,weight:1});
    for(const topic of topics)consider(topic,hint);
  }
  // Also cover exact tools and qualifications in JobWin's existing vocabulary.
  for(const name of resumeKeywords(roleText+' '+jd,'').missing){
    if(!['沟通能力','跨部门协作','时间管理','问题解决','团队管理'].includes(name))consider(pattern(name));
  }
  rules.sort((a,b)=>b.weight-a.weight);
  return text=>{
    const source=clean(text);
    const hits=[];
    let direct=0,related=0;
    for(const {re,weight} of rules){
      const match=re.exec(source);
      if(!match)continue;
      const start=match.index,end=start+match[0].length;
      if(hits.some(h=>h.start<end&&start<h.end))continue;
      // Do not bring a disclaimer such as “不熟悉 SQL” to the top.
      const before=source.slice(Math.max(0,start-32),start);
      if(/(?:不熟悉|不擅长|未使用|未接触|未掌握|没有|缺乏|暂无|不会|尚未|无相关|\b(?:no|never|not|without|lack of)\b)[^，。；,.;!?]{0,24}$/i.test(before))continue;
      if(weight===20)direct+=weight;
      else related+=weight;
      hits.push({start,end,reason:match[0]});
    }
    return {score:Math.min(direct,80)+Math.min(related,12),reasons:hits.slice(0,4).map(h=>h.reason)};
  };
}

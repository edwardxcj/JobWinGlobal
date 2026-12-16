// Job-feed vocabulary. Match complete phrases first and decline partial titles.
// These labels are display-only. IDs, URLs, original employer strings and filters stay unchanged.
const terms = new Map();
function glossary(lines){
  for(const pair of lines.trim().split(/[|\n]/)){
    const [zh,en]=pair.split('=');
    terms.set(zh,en);
  }
}

// Hiring tracks, departments and levels.
glossary(`
实习生=Intern|实习=Internship|日常实习生=Off-Cycle Intern|日常实习=Off-Cycle Internship|留用实习=Internship with Conversion Potential|暑期实习生=Summer Intern|暑期实习=Summer Internship
顶尖实习生=Top Talent Intern|北斗实习=Beidou Internship|应届生=New Graduate|应届毕业生=New Graduate|校招=Campus Hiring|校园招聘=Campus Hiring|社招=Experienced Hires|社会招聘=Experienced Hires
届校招=Graduate Hiring|届校园招聘=Graduate Hiring|届毕业生=Graduate|年校招=Campus Hiring|年社招=Experienced Hires|届=Graduates|热招=Now Hiring|全职=Full-Time|兼职=Part-Time|可转正=Conversion Possible
首席=Chief|资深=Senior|高级=Senior|资深专家=Senior Expert|高级专家=Senior Expert|初级=Junior|中级=Mid-Level|中高级=Mid to Senior|高阶=Advanced|助理=Assistant|副总经理=Deputy General Manager|总经理=General Manager
副总监=Deputy Director|总监=Director|团队负责人=Team Lead|负责人=Lead|主管=Supervisor|经理=Manager|专员=Specialist|专家=Expert|总裁=President|总工=Chief Engineer|主任=Director|组长=Team Lead|咨询顾问=Consultant|顾问=Advisor
秘书=Secretary|助理工程师=Assistant Engineer|工程师=Engineer|架构师=Architect|分析师=Analyst|分析员=Analyst|研究员=Researcher|研究生=Graduate Student|博士后=Postdoctoral Fellow|博士=PhD|硕士=Master’s|本科=Bachelor’s|科学家=Scientist
管理培训生=Management Trainee|管培生=Management Trainee|储备干部=Management Trainee|储备生=Trainee|储备=Future|培训生=Trainee|见习生=Trainee|人才=Talent|招聘=Recruiting|培训=Training
专业=Specialist|总部=Head Office|本部=Head Office|集团=Group|分公司=Branch|子公司编制=Subsidiary Employment|子公司=Subsidiary|公司=Company|分行=Branch|事业部=Division|事业群=Business Group|业务部=Business Unit
事业部经理=Division Manager|部门=Department|中心=Center|研究院=Research Institute|工作室=Studio|团队=Team|计划=Program|项目=Project|工业=Industrial|总部职能=Corporate Functions|职能=Corporate Services
`);

// Product, engineering, AI and infrastructure.
glossary(`
产品=Product|产品策划=Product Planner|产品运营=Product Operations|产品部=Product Department|产品线=Product Line|产品化=Productization|产品技术=Product Technology|研发=R&D|开发=Development|安全=Security|系统=Systems
技术=Technical|技术员=Technician|技术支持=Technical Support|技术服务=Technical Services|技术支撑=Technical Support|技术研究=Technology Research|技术研发=Technology R&D|技术管理=Technology Management|技术架构=Technical Architecture
售前=Pre-Sales|售后=After-Sales|商业技术=Business Technology|业务技术=Business Technology|业务=Business|工程=Engineering|软件=Software|硬件=Hardware|架构=Architecture|方案=Solution|解决方案=Solutions|技术方案=Technical Solutions
设计=Design|设计师=Designer|交互=Interaction|视觉=Visual|用户体验=User Experience|体验=Experience|研究=Research|用户研究=User Research|产品设计=Product Design|工具=Tools|应用=Application|应用程序=Application
客户端=Client|移动端=Mobile|移动=Mobile|后端=Back-End|后台=Back-End|服务端=Server-Side|前端=Front-End|全栈=Full-Stack|测试=Test|测试开发=Test Development|开发测试=Development & Testing|性能=Performance
平台=Platform|基础平台=Core Platform|中台=Shared Platform|引擎=Engine|引擎开发=Engine Development|推荐=Recommendation|搜索=Search|算法=Algorithm|推荐算法=Recommendation Systems|算法研究=Algorithm Research
大语言模型=LLM|语言模型=Language Model|基础模型=Foundation Model|基座大模型=Foundation Model|大模型=Large Model|基座=Foundation|模型=Model|建模=Modeling|多模态=Multimodal|预训练=Pretraining|后训练=Post-Training|训练=Training
推理=Inference|推理平台=Inference Platform|训推=Training & Inference|智能体=AI Agent|机器学习=Machine Learning|强化学习=Reinforcement Learning|深度学习=Deep Learning|自然语言处理=NLP|具身智能=Embodied AI|人工智能=AI
智能=Intelligent|智能化=Intelligent Automation|计算机视觉=Computer Vision|计算机=Computer|感知=Perception|理解=Understanding|语音=Speech|音频=Audio|视频=Video|图像=Image|生成=Generation|生成式=Generative|识别=Recognition
多媒体技术=Multimedia Technology|多媒体=Multimedia|多语言=Multilingual|评测=Evaluation|评估=Evaluation|优化=Optimization|加速=Acceleration|通用=General-Purpose|数据科学家=Data Scientist
数据科学=Data Science|大数据=Big Data|数据分析师=Data Analyst|数据分析=Data Analysis|数据仓库=Data Warehouse|数据中心=Data Center|数据治理=Data Governance|数据技术及产品部=Data Technology & Products Department
数据技术=Data Technology|数据=Data|数字化=Digital Transformation|数字=Digital|数据库=Database|信息安全=Information Security|信息化=IT|信息技术=Information Technology|信息=Information|算法工程师=Algorithm Engineer
云计算=Cloud Computing|计算技术=Computing Technology|计算=Computing|存储=Storage|服务器=Server|平台及生态=Platform & Ecosystem|及生态=& Ecosystem|生态=Ecosystem|集成=Integration|边缘=Edge|基础设施=Infrastructure|基建=Infrastructure
网络安全=Cybersecurity|网络建设=Network Deployment|网络维护与优化=Network Maintenance & Optimization|网络优化与维护=Network Optimization & Maintenance|网络运维=Network Operations|网络技术=Network Technology|网络=Network|运维=Operations & Maintenance
维护=Maintenance|建设=Construction|通信=Telecommunications|芯片=Chip|半导体=Semiconductor|嵌入式=Embedded|智能硬件=Smart Hardware|电子=Electronics|计算平台=Computing Platform|高性能计算=High-Performance Computing
互联网=Internet|机器人=Robotics|智算=AI Computing|自动驾驶=Autonomous Driving|智能驾驶=Intelligent Driving|基础=Core|自动化=Automation|自动化测试=Test Automation|效率=Efficiency|质量=Quality|品质=Quality|交付=Delivery
`);

// Operations, sales, finance and general management.
glossary(`
管理=Management|运营=Operations|运营管理=Operations Management|策略=Strategy|战略=Strategy|策略运营=Strategy & Operations|运营策略=Operations Strategy|商业化=Monetization|商业分析师=Business Analyst|商业分析=Business Analysis
商业=Commercial|经营分析=Business Performance Analysis|经营=Business|分析=Analysis|政策=Policy|业务分析=Business Analysis|业务分析师=Business Analyst|商务=Business|拓展=Development|商务拓展=Business Development|业务拓展=Business Development
市场营销=Marketing|市场经营=Marketing & Operations|市场=Market|市场部=Marketing Department|整合营销=Integrated Marketing|营销=Marketing|推广=Promotion|增长=Growth|用户增长=User Growth|品牌=Brand|活动=Campaign|活动策划=Event Planner
运营策划=Operations Planner|营销策划=Marketing Planner|营销管理=Marketing Management|新媒体=Social Media|媒体=Media|新媒体运营=Social Media Operations|社交媒体=Social Media|广告=Advertising|广告投放=Ad Buying|投放=Ad Placement
广告算法=Ad Algorithms|流量=Traffic|用户=User|会员=Membership|内容=Content|社区=Community|创作者=Creator|创意=Creative|销售=Sales|采销=Merchandising|采购=Procurement|大客户经理=Key Account Manager|大客户=Key Account
客户经理=Account Manager|客户代表=Account Representative|代表=Representative|客户=Customer|客服=Customer Service|客户服务=Customer Service|客户成功=Customer Success|业务员=Sales Representative|外贸业务员=Export Sales Representative|外贸=International Trade
服务=Service|渠道=Channel|代理商=Distributor|区域=Regional|分区=District|城市=City|行业=Industry|行业线=Vertical|企业=Enterprise|政企=Government & Enterprise|政企创新=Government & Enterprise Innovation|政企事业部=Government & Enterprise Division
政府事务=Government Affairs|公共事务=Public Affairs|公共关系=Public Relations|公关=Public Relations|招商=Merchant Acquisition|平台运营=Platform Operations|商家=Merchant|商品=Merchandise|品类=Category|类目=Category|行业运营=Industry Operations
电商=E-Commerce|电子商务=E-Commerce|跨境=Cross-Border|供给=Supply|交易=Transaction|零售=Retail|消费=Consumer|履约=Fulfillment|供应链=Supply Chain|供应商=Supplier|物流=Logistics|仓储=Warehousing|配送=Delivery|仓库=Warehouse
餐饮=Food Service|酒店=Hotel|高星酒店=Upscale Hotels|食品=Food|本地生活=Local Services|下沉市场=Lower-Tier Markets|到餐=Dining Out|外卖=Food Delivery|门店=Store|前置仓=Local Fulfillment Center|店长=Store Manager|站长=Station Manager
人力资源=Human Resources|人事=Personnel|行政=Administrative|文员=Clerk|行政管理=Administration|行政助理=Administrative Assistant|法务=Legal|法务顾问=Legal Counsel|合规=Compliance|法律事务=Legal Affairs|知识产权=Intellectual Property|专利=Patent
财务管理=Financial Management|财务=Finance|财经=Finance|会计=Accountant|财务分析=Financial Analysis|审计=Audit|出纳=Cashier|税务=Tax|核算=Accounting|投资=Investment|投资者关系=Investor Relations|金融=Financial|金融科技=Fintech
风险管理=Risk Management|风险=Risk|风控=Risk Control|资产管理=Asset Management|资产=Asset|银行=Banking|保险=Insurance|成本=Cost|预算=Budget|结算=Settlement|综合管理=General Administration|综合=General|办公室=Office|创新=Innovation
`);

// Design, entertainment, manufacturing, education and other occupations.
glossary(`
游戏=Game|手游=Mobile Game|小游戏=Mini Game|技术美术工程师=Technical Art Engineer|技术美术=Technical Artist|美术=Art|场景=Environment|角色=Character|界面=Interface|动漫=Animation|漫画=Comics
角色制作设计师=Character Artist|动作设计师=Animator|动作=Action|动画师=Animator|动画=Animation|特效设计师=VFX Artist|特效师=VFX Artist|特效=VFX|概念设计师=Concept Artist|概念美术=Concept Art|原画师=Concept Artist|原画=Concept Art|怪物=Monster
策划=Planner|系统策划=Systems Designer|关卡策划=Level Designer|战斗策划=Combat Designer|数值策划=Game Balance Designer|游戏策划=Game Designer|技术策划=Technical Designer|文案策划=Copywriter|玩法策划=Gameplay Designer|活动策划师=Event Planner
战斗=Combat|玩法=Gameplay|关卡=Level|数值=Game Balance|剧情=Story|卡通=Cartoon|风格化=Stylized|写实=Realistic|开放世界=Open World|射击=Shooter|动作游戏=Action Game|在研项目=Project in Development|在研=In Development|预研项目=Early-Stage Project|预研=Exploratory R&D
新项目=New Project|本地化=Localization|翻译=Translator|游戏测试=Game QA|电竞=Esports|赛事=Events|宣发=Publicity|官方=Official|导演=Director|编导=Writer / Director|音乐=Music|音效=Sound Effects|制片人=Producer|制片=Production|灯光师=Lighting Artist
生产=Production|生产管理=Production Management|制造=Manufacturing|智能制造=Smart Manufacturing|工厂=Factory|车间=Workshop|工艺=Process|材料=Materials|材料技术=Materials Technology|材料研发=Materials R&D|化工=Chemical|化学=Chemistry
机械=Mechanical|机械加工=Machining|设备=Equipment|结构=Structural|模具=Mold|机电=Electromechanical|电气=Electrical|电路=Circuit|电力=Power|电工=Electrician|维修=Maintenance|维修工=Maintenance Technician|机电维修=Electromechanical Maintenance
仪器=Instrumentation|试验=Test|实验室=Laboratory|仿真=Simulation|热设计=Thermal Design|验证=Validation|检测=Testing|检验=Inspection|检验员=Inspector|质检员=Quality Inspector|质检=Quality Inspection|质量管理=Quality Management|质量控制=Quality Control
精益管理=Lean Management|安全管理=Safety Management|安全环保=Safety & Environmental Protection|环保=Environmental Protection|能源=Energy|新能源=New Energy|光伏=Photovoltaics|火电=Thermal Power|水电=Hydropower|风电=Wind Power|储能=Energy Storage
汽车=Automotive|整车=Vehicle|无人机=Drone|无人车=Autonomous Vehicle|无人车业务部=Autonomous Vehicles Division|电池=Battery|动力=Power|建筑=Construction|施工=Construction|土建=Civil Construction|土木=Civil|造价=Cost Estimation|招投标=Bidding
工人=Worker|操作员=Operator|操作工=Operator|普工=General Worker|技工=Technician|管理员=Administrator|司机=Driver|调度=Dispatch|教师=Teacher|老师=Teacher|高中=High School|初中=Middle School|小学=Primary School|教育=Education|物理=Physics|生物=Biology
数学=Math|语文=Chinese|地理=Geography|历史=History|政治=Politics|体育=Physical Education|英语=English|英文=English|日语=Japanese|韩语=Korean|俄语=Russian|德语=German|西班牙语=Spanish|法语=French|中文=Chinese
医疗=Medical|医药=Pharmaceutical|临床=Clinical|医师=Physician|医生=Doctor|内科=Internal Medicine|外科=Surgery|儿科=Pediatrics|护士=Nurse|护理=Nursing|药师=Pharmacist|研究助理=Research Assistant
`);

// Employer, team, program and game names as they appear in the feeds.
glossary(`
阿里巴巴=Alibaba|阿里云智能=Alibaba Cloud Intelligence|阿里云=Alibaba Cloud|阿里国际站=Alibaba.com|阿里国际=Alibaba International|阿里控股=Alibaba Holding|阿里健康=Alibaba Health|高德销服科技=Amap Sales & Services|高德=Amap
达摩院=DAMO Academy|平头哥=T-Head|全球速卖通=AliExpress|千问=Qwen|千问办公=Qwen Office|天猫国际=Tmall Global|天猫=Tmall|淘宝闪购=Taobao Instant Commerce|淘宝平台=Taobao Platform|淘宝=Taobao|淘天集团=Taobao and Tmall Group
闲鱼=Xianyu|飞猪=Fliggy|阿里妈妈=Alimama|菜鸟驿站=Cainiao Post|菜鸟=Cainiao|盒马超盒算=Freshippo Super Saver|盒马=Freshippo|淘工厂=Tao Factory|优酷=Youku|钉钉=DingTalk
腾讯云=Tencent Cloud|腾讯=Tencent|微信小店=WeChat Shop|微信支付=WeChat Pay|微信安全=WeChat Security|微信视频号=WeChat Channels|企业微信=WeCom|微信=WeChat|混元=Hunyuan|腾讯视频=Tencent Video|字节跳动=ByteDance|火山引擎=Volcano Engine
京东=JD.com|美团骑行=Meituan Bike|美团外卖=Meituan Delivery|美团=Meituan|小象超市=Xiaoxiang Supermarket|小象=Xiaoxiang|快乐猴=Happy Monkey|闪购=Instant Commerce|歪马=Waima|小红书=Xiaohongshu|快手=Kuaishou|网易=NetEase|米哈游=miHoYo|华为=Huawei|比亚迪=BYD|中国联通=China Unicom
星穹铁道=Star Rail|崩坏=Honkai|原神=Genshin Impact|绝区零=Zenless Zone Zero|因缘精灵=Nexus Anima|源初之结=Yuanchu Zhi Jie|星布谷地=Petit Planet|王者荣耀=Honor of Kings|三角洲行动=Delta Force|无限大=Ananta|燕云十六声=Where Winds Meet
漫威争锋=Marvel Rivals|明日之后=LifeAfter|和平精英=Game for Peace|逆水寒手游=Justice Mobile|永劫无间=Naraka Bladepoint|遗忘之海=Sea of Remnants|火影忍者=Naruto|北斗=Beidou|双百计划=Double Hundred Program|新星引力计划=Rising Star Program
招商银行=China Merchants Bank|一汽红旗=FAW Hongqi|一汽奔腾=FAW Bestune|一汽=FAW|大众=Volkswagen|一汽物流=FAW Logistics|一汽丰田=FAW Toyota|一汽解放=FAW Jiefang|一汽富华=FAW Fuhua|捷达科技=Jetta Technology|捷达=Jetta|启明信息=Qiming Information
一汽进出口=FAW Import & Export|一汽出行=FAW Mobility|一汽资本控股=FAW Capital Holdings|一汽铸锻=FAW Foundry & Forging|商用车开发院=Commercial Vehicle R&D Institute|青汽公司=Qingdao Automobile|研发总院=R&D Institute|中汽新能=Zhongqi New Energy
华润电力=China Resources Power|华润新能源=China Resources New Energy|华润化学材料=China Resources Chemical Materials|技术研究院=Technology Research Institute|国际事业部=International Division|零部件事业部=Components Division|柳工=LiuGong
隆基绿能=LONGi|制造事业群=Manufacturing Group|组件制造中心=Module Manufacturing Center|硅片事业部=Wafer Division|电池制造中心=Cell Manufacturing Center|中央研究院=Central Research Institute|供应链管理中心=Supply Chain Management Center
亿纬锂能=EVE Energy|歌尔股份=Goertek|歌尔之翼=Goertek Wings|京博物流=Chambroad Logistics|伊利=Yili|科伦博泰=Kelun-Biotech|中国一汽=FAW|中国汽研=CAERI|中国铁建电气化局=CRCC Electrification Bureau|上海分行=Shanghai Branch
`);

glossary(`
发展=Development|规划=Planning|服务部=Service Department|技术部=Technology Department|管理部=Management Department|科技=Technology|业务支持=Business Support|项目组=Project Team|人力=Human Resources|工作=Work|人员=Staff
科技管理部=Technology Management Department|培训管理=Training Management|市场开发=Market Development|公共=Public|资源=Resources|组织发展=Organizational Development|组织=Organization|治理=Governance|支持=Support|支撑=Support|战略规划=Strategic Planning
项目负责人=Project Lead|管理师=Management Specialist|开发人员=Developer|业务发展=Business Development|部门经理=Department Manager|专业技术=Technical|核心=Core|发展规划=Development Planning|人力资源部=Human Resources Department|岗位=Position|管培=Management Training
专项=Special Projects|计划管理=Planning Management|事业=Business|物流管理=Logistics Management|科学=Science|流程=Process|产业=Industry|目标管理=Goal Management|业务运营=Business Operations|市场策划=Marketing Planner|法律=Legal|事务=Affairs|法律合规=Legal & Compliance
法律评审=Legal Review|律师=Lawyer|涉外律师=International Lawyer|金融行业=Financial Services|新金融=New Finance|金融行业线=Financial Services Vertical|资本市场=Capital Markets|银行业务管理部=Banking Operations Department|内控=Internal Control|风控合规=Risk & Compliance
资金=Funds|财会=Accounting|个案研究员=Case Researcher|理赔=Claims|信贷=Credit|要客经理=VIP Account Manager|大中企业客户经理=Corporate Relationship Manager|公司客户经理=Corporate Relationship Manager|零售市场经理=Retail Marketing Manager|金葵花客户经理=Sunflower Wealth Relationship Manager
组训岗=Sales Training Specialist|组训=Sales Training|中支=Regional Branch|消保=Consumer Protection|柜员=Teller|综合柜员=General Teller|高客服务=High-Net-Worth Client Services|支公司=Local Branch|总公司=Head Office|分支机构=Branch|行政人事=HR & Administration
体系=System|控制=Control|制作=Production|合作=Partnerships|处理=Processing|沟通=Communications|传播=Communications|合作伙伴=Partner|伙伴=Partner|咨询=Consulting|咨询公司=Consulting Firm|咨询项目经理=Consulting Project Manager|咨询师=Consultant
沟通专员=Communications Specialist|人力资源支撑=Human Resources Support|资源管理=Resource Management|贸易=Trade|物资=Materials|统计分析=Statistical Analysis|统计=Statistics|传播策划=Communications Planner|媒介=Media|标准=Standards|质量体系=Quality Systems|体系管理=Systems Management
任务=Task|社交=Social|直播=Livestreaming|主播=Livestream Host|短视频=Short Video|传播策略=Communications Strategy|运营商=Carrier|线上=Online|线下=Offline|买手=Buyer|直客=Direct Client|直营=Direct Sales|大客=Key Account|片区=Regional
代理=Agency|低星酒店=Budget Hotels|连锁=Chain|连锁酒店=Hotel Chains|商超=Supermarket|商场=Shopping Mall|超市=Supermarket|商户=Merchant|选址=Site Selection|选址拓展=Site Acquisition|营运=Operations|副店长=Assistant Store Manager|销售员=Sales Representative|销售顾问=Sales Consultant
商家运营=Merchant Operations|发货=Dispatch|仓经理=Warehouse Manager|众包=Crowdsourcing|充电宝=Power Bank|餐饮渠道=Food Service Channel|生活=Lifestyle|食品生鲜鲜花=Food, Fresh Produce & Flowers|消费品=Consumer Goods|生鲜=Fresh Produce|服饰=Apparel|美食=Dining
品牌营销=Brand Marketing|市场推广=Market Development|履约经营分析与赋能专家=Logistics Operations Analysis & Enablement Expert|激励=Incentives|交易策略中台=Transaction Strategy Platform|直客业务拓展=Direct Client Development|支付=Payments|出海=Global Expansion|即时零售=On-Demand Retail
自营=Direct Retail|社媒=Social Media|媒介投放=Media Buying|传播管理=Communications Management|总裁助理=Assistant to the President|总经理助理=Assistant to the General Manager|总监助理=Assistant to the Director|助教=Teaching Assistant|课程顾问=Course Advisor|辅导=Tutoring|学科=Subject|理科=Sciences|前台接待=Receptionist
高精尖仪器=Precision Instrumentation|暖通=HVAC|机修=Machine Repair|现场=Field|加工=Processing|加工中心=Machining Center|机加工=Machining|装配=Assembly|装配工=Assembly Technician|液压=Hydraulics|液冷=Liquid Cooling|焊接=Welding|焊工=Welder|冲压=Stamping|注塑=Injection Molding
数控=CNC|编程=Programming|包装=Packaging|电镀=Electroplating|工作站=Workstation|品控=Quality Control|品管=Quality Management|运营商业务=Carrier Business|新能源车=New Energy Vehicle|固态电池=Solid-State Battery|电芯=Battery Cell|充电=Charging
车辆=Vehicle|车身=Vehicle Body|车型=Vehicle Model|造型=Styling|座舱=Cockpit|车联网=Connected Vehicle|电子电器=Electronics & Electrical Systems|电控=Electronic Control|电气自动化=Electrical Automation|底盘=Chassis|总体设计=Overall Design|传动=Transmission|电机=Motor|热控=Thermal Control
控制系统=Control Systems|电源=Power Supply|运行=Operations|运行维护=Operations & Maintenance|检修=Inspection & Maintenance|电站=Power Plant|技术人员=Technician|技师=Technician|实验=Laboratory|化验员=Laboratory Technician|标准化=Standardization|质量检验员=Quality Inspector
消防=Fire Safety|安全生产=Workplace Safety|钢结构=Steel Structure|基地=Site|石化=Petrochemical|化学分析=Chemical Analysis|合成=Synthesis|矿山=Mining|采矿=Mining|地质=Geology|运输=Transportation|船舶=Marine|班长=Shift Supervisor|环境=Environmental|养殖=Livestock Farming
学术=Academic|健康=Health|医药健康=Healthcare|医学=Medical Science|制药=Pharmaceuticals|口腔=Oral Health|口腔科=Dentistry|医学科=Medical Department|康复=Rehabilitation|放射科=Radiology|麻醉科=Anesthesiology
具身=Embodied AI|高通量=High-Throughput|液压系统=Hydraulic Systems|感算系统=Sensing and Computing Systems|高性能=High-Performance|低功耗=Low-Power|算力=Computing Power|算网=Computing Network|原生=Native|云原生=Cloud Native|公共云=Public Cloud|专有云=Private Cloud
异构=Heterogeneous|分布式=Distributed|渲染=Rendering|音视频=Audio and Video|终端=Device|终端智能=On-Device AI|前沿=Frontier|效能=Efficiency|传输=Transmission|框架=Framework|稳定性=Reliability|前瞻技术=Advanced Technology|模拟=Simulation|解决方案专家=Solutions Expert
软硬件=Hardware & Software|搜广推=Search, Ads & Recommendations|搜推=Search & Recommendations|标注=Annotation|基模=Foundation Model|大模型评测=Large Model Evaluation|评测算法=Evaluation Algorithms|流媒体=Streaming|播放器=Player|编译=Compiler|内核=Kernel|系统集成=Systems Integration
多模态理解=Multimodal Understanding|互动=Interactive|自研=In-House|驱动=Driver|学习=Learning|编译技术=Compiler Technology|训练平台=Training Platform|稳定性工程=Reliability Engineering|数智化=Digital Intelligence|全托管=Fully Managed|新业务=New Business
美宣=Promotional Art|场景编辑设计师=Level Environment Designer|场景制作设计师=Environment Artist|动作捕捉=Motion Capture|分镜师=Storyboard Artist|剪辑=Editing|动效=Motion Graphics|发行=Publishing|任务策划=Quest Designer|战区=Sales Region|互动影游=Interactive Film Game
世界=World|微恐=Light Horror|微恐轻动作项目=Light Horror Action Game Project|微恐射击=Light Horror Shooter|大世界=Open World|写实射击预研=Realistic Shooter R&D|极限战场=Extreme Battlefield|端游=PC Game|跨平台=Cross-Platform|二次元=Anime Style
技术工程师=Technical Engineer|专业设计师=Design Specialist|专业经理=Specialist Manager|业务经营管理=Business Operations Management|品牌市场=Brand Marketing|内容营销策划专家=Content Marketing Strategy Expert
集团安全部=Group Security Department|营销平台及市场部=Marketing Platform & Marketing Department|信息业务中心=Information Services Center|智能算法产品事业部=AI Algorithm Product Division|晓天衡宇=Xiaotian Hengyu|诚云科技=Chengyun Technology|橙翼共享服务=Chengyi Shared Services
淘天=Taobao and Tmall|天猫超市=Tmall Supermarket|超盒算=Super Saver|瓴羊=Lingyang|大麦娱乐=Damai Entertainment|大众点评=Dianping|点评技术=Dianping Technology|快驴=Kuailv|拼好饭=Pinhaofan|可灵=Kling|网易云音乐=NetEase Cloud Music|易盾=Yidun
归唐=Blood Message|荒野行动=Knives Out|蛋仔派对=Eggy Party|逆战=Counter War|诡影藏锋=Guiying Cangfeng|灰境行者=Huijing Xingzhe|光子=Lightspeed Studios|狩=Shou|王者万象棋=Honor of Kings Chess|雾海之下=Wuhai Zhixia|怪物猎人=Monster Hunter|旅人=Outlanders
微信小程序=WeChat Mini Programs|英雄联盟=League of Legends|英雄联盟手游=League of Legends: Wild Rift|暗区突围=Arena Breakout|无畏契约手游=VALORANT Mobile|金铲铲之战=Battle of Golden Spatula|逆水寒=Justice|七日世界=Once Human|暴雪=Blizzard|第五人格=Identity V
科伦=Kelun|科伦安岳分公司=Kelun Anyue Branch|京博=Chambroad|京博石化=Chambroad Petrochemical|京博中聚=Chambroad Zhongju|京博木基=Chambroad Wood Materials|广南行=Guangnan Trading|新开元=Xinkaiyuan|海韵材料=Haiyun Materials|和兴建安=Hexing Construction
中国联通雄安产业互联网公司=China Unicom Xiong’an Industrial Internet Company|各区县=All Districts & Counties|江苏启东=Qidong, Jiangsu|湖北仙桃=Xiantao, Hubei|西安分公司=Xi’an Branch|郑州分公司=Zhengzhou Branch
研发类=R&D|届校招生=Graduate Recruit|届全球校招=Global Graduate Hiring|年校园招聘=Campus Hiring|销售类=Sales|管理类=Management|实习岗=Internship|技术类=Technical|专训生=Specialist Trainee|留用=Potential Retention|精英=Elite|未来=Future|双休=Weekends Off|五险一金=Social Insurance & Housing Fund|包住宿=Accommodation Provided
`);

glossary(`
休闲玩乐=Leisure & Entertainment|药企广告=Pharmaceutical Advertising|半熟调研发采购=R&D Procurement for Partially Cooked Foods|导购=Shopping Assistance|应用容器=Application Container|大事件策划传播=Major Campaigns & Communications
对齐=Alignment|酒饮官旗闪电仓=Official Beverage Store Fulfillment Hubs|供应链计划=Supply Chain Planning|合作商=Partner|商家生态=Merchant Ecosystem|权益运营=Benefits Operations|联盟=Affiliate Network|到店=In-Store|校园=Campus|红人运营=Influencer Operations
商业发展部=Business Development Department|零信任=Zero Trust|骑行=Cycling|部件=Component|网关=Gateway|城代业务=City Agency Business|家装=Home Improvement|外包=Outsourcing|领域数据=Domain Data|采购部=Procurement Department|廉正调查=Integrity Investigations|家清=Household Cleaning
无影=Wuying|线上店=Online Store|运动场馆=Sports Venues|家居=Home Furnishings|非商旅分销运营=Non-Corporate Travel Distribution Operations|自取=Pickup|外卖柜=Food Delivery Locker|云控=Cloud Control|销运=Sales Operations|酒店流量策略和供需匹配机制负责人=Head of Hotel Traffic Strategy and Supply-Demand Matching
区域运维前线主管=Regional Field Operations Supervisor|赋能业务=Business Enablement|民宿=Homestays|创编动线=Content Creation Workflow|运力=Delivery Capacity|品分析=Product Analysis|召回=Retrieval|粗排=Pre-Ranking|桌面端=Desktop|搜索机制=Search Mechanism
财资=Treasury|迁移=Migration|机票=Flight|库存=Inventory|商分=Business Analysis|差旅场景组=Business Travel Team|食品三组采购=Procurement, Food Team 3|美团企业版=Meituan Enterprise|家享生活=Home & Living|家居饰品=Home Accessories|发票=Invoicing
驻仓=On-Site Warehouse|前置品控=Upstream Quality Control|搜数据底座=Search Data Infrastructure|补贴=Subsidy|数据闭环=Data Feedback Loop|电销=Telesales|图搜=Image Search|二轮车=Two-Wheeler|管控=Control|数码运营商=Digital Devices & Telecom Carriers|影音=Audio and Video
航司=Airline|基础大模型=Foundation Model|新金融行业线=Emerging Financial Services|产品规划=Product Planning|家用=Household Goods|家百=Home Goods|基建平台=Infrastructure Platform|行业解决方案=Industry Solutions|中小企业=SME|中小=Small and Medium|生物制药=Biopharmaceutical
业务经营=Business Operations|国企=State-Owned Enterprise|算法技术=Algorithm Technology|中台高阶=Senior Platform Specialist|战略投资=Strategic Investment|店=Store|策略产品经理=Product Strategy Manager|商业产品经理=Commercial Product Manager|人力资源管理=Human Resources Management
大语言模型算法工程师=LLM Algorithm Engineer|企业发展=Corporate Development|基础设施规划=Infrastructure Planning|信息安全防护=Information Security Protection|高级技术=Senior Technical|技术专家=Technical Expert|用研=User Research|金融服务=Financial Services
财务会计=Financial Accounting|操作=Operations|编辑=Editor|专科=Specialty|远程=Remote|应届=Graduate|影像=Imaging|项目管理=Project Management|业务管理=Business Management|公司业务=Corporate Banking|人力行政=HR & Administration
党务干事=Party Affairs Officer|财务会计岗=Financial Accountant|高端=High-End|党群=Party and Community Affairs|产品体验=Product Experience|整机=Complete Machine|售后服务=After-Sales Service|经营政策和激励=Business Policies & Incentives|招商运营=Merchant Acquisition Operations
本地=Local|联合=Joint|物流运营=Logistics Operations|咨询服务=Advisory Services|汽车电子=Automotive Electronics|目标=Goals|责任=Responsibility|后端技术=Back-End Technology|智驾=Intelligent Driving|绿色=Green|高压=High Voltage|研发中心=R&D Center|移动端视频播放器=Mobile Video Player
产业链=Industry Chain|职业=Vocational|绿色能源=Green Energy|应付=Accounts Payable|应收=Accounts Receivable|市场培训=Marketing Training|终端智能创新业务=On-Device AI Innovation|主管工程师=Lead Engineer|销售管理=Sales Management|业务分析目标管理专家=Business Analysis and Goal Management Expert
辖区会计类监管岗位=Regional Accounting Supervision|辖区法律类监管岗位=Regional Legal Supervision|辖区财金类监管岗位=Regional Financial Supervision|辖区计算机类监管岗位=Regional IT Supervision|党建和组织人事办公室=Party Affairs and Personnel Office
城建和水务办公室=Urban Development and Water Affairs Office|交通管理支队=Traffic Management Division|情报指挥中心=Intelligence and Command Center|第二女子监狱=Second Women’s Prison|刑事侦查大队=Criminal Investigation Unit|交通管理大队=Traffic Management Unit
法制大队=Legal Affairs Unit|巡警特警大队=Patrol and Special Police Unit|综合处=General Affairs Division|铁路公安处基层所队民警=Railway Police District Officer|综合股=General Affairs Section|司法警察=Bailiff|治安管理大队=Public Security Unit|应急管理办公室=Emergency Management Office
一线执法=Frontline Enforcement|执法二股=Second Enforcement Section|基层自然资源所=Local Natural Resources Office|司法警察大队=Judicial Police Unit|综合行政执法局=Administrative Enforcement Bureau|人民法庭=Local People’s Tribunal|城市建设和管理局=Urban Construction and Management Bureau
基层管理所=Local Management Office|刑事侦查支队=Criminal Investigation Division|执行局=Enforcement Bureau|综合办公室=General Office|产业促进办公室=Industry Promotion Office|党政综合办公室=General Party and Government Office|处室=Division|登轮监管=Vessel Inspections
核与辐射安全监督岗位=Nuclear and Radiation Safety Supervision|执法一股=First Enforcement Section|执法大队=Enforcement Unit|宣传文体旅游和教育办公室=Publicity, Culture, Sports, Tourism and Education Office|财务处=Finance Division|法制=Legal Affairs|动植物检疫=Animal and Plant Quarantine
工程管理科=Engineering Management Section|执法处室=Enforcement Division|下属市场监督管理所=Local Market Regulation Office|执法三股=Third Enforcement Section|秘书股=Secretariat|特警支队=Special Police Division|法制支队=Legal Affairs Division|警务技术员=Police Technician|警务保障室=Police Support Office
检察院系统=Prosecution Service|法院系统=Court System|公安局=Public Security Bureau|公安=Public Security|一处=First Division|二处=Second Division|三处=Third Division|四处=Fourth Division|五处=Fifth Division|六处=Sixth Division|监狱管理局=Prison Administration Bureau
北京市=Beijing|广东省=Guangdong|西藏自治区=Tibet|新疆维吾尔自治区=Xinjiang|宁夏回族自治区=Ningxia|内蒙古自治区=Inner Mongolia|广西壮族自治区=Guangxi|人民医院=People’s Hospital|第一人民医院=First People’s Hospital|控股总部=Holding Company Headquarters
`);

const companies=new Map(`
龙岩源彩工贸有限公司=Longyan Yuancai Industry & Trade Co., Ltd.
辽宁金发科技有限公司=Liaoning Kingfa Technology Co., Ltd.
粤海物业管理有限公司=Guangdong Property Management Co., Ltd.
深圳市科荣软件股份有限公司=Shenzhen Kerong Software Co., Ltd.
远东智慧能源股份有限公司=Far East Smarter Energy Co., Ltd.
江西英科医疗有限公司=Jiangxi Intco Medical Co., Ltd.
华润建材科技有限公司=China Resources Building Materials Technology Co., Ltd.
东方电气集团科学技术研究院有限公司=Dongfang Electric Science and Technology Research Institute Co., Ltd.
桂平市华盈高级中学有限公司=Guiping Huaying Senior High School Co., Ltd.
中汽新能（无锡）技术中心有限公司=Zhongqi New Energy (Wuxi) Technology Center Co., Ltd.
江苏扬农化工股份有限公司=Jiangsu Yangnong Chemical Co., Ltd.
数字新疆产业投资（集团）有限公司=Digital Xinjiang Industrial Investment Group Co., Ltd.
联通华盛通信有限公司=Unicom Huasheng Communications Co., Ltd.
一汽富华汽车销售服务（长春）有限公司=FAW Fuhua Automotive Sales and Service (Changchun) Co., Ltd.
东方电气（广州）重型机器有限公司=Dongfang Electric (Guangzhou) Heavy Machinery Co., Ltd.
洛阳轴承研究所有限公司=Luoyang Bearing Research Institute Co., Ltd.
宜宾远东铜箔有限公司=Yibin Far East Copper Foil Co., Ltd.
龙岩永定科兴新材料有限公司=Longyan Yongding Kexing New Materials Co., Ltd.
四川宜宾五粮液精美印务有限责任公司=Sichuan Yibin Wuliangye Jingmei Printing Co., Ltd.
内蒙古伊利实业集团股份有限公司=Inner Mongolia Yili Industrial Group Co., Ltd.
黑龙江建龙钢铁有限公司=Heilongjiang Jianlong Iron & Steel Co., Ltd.
湖南吉利汽车部件有限公司=Hunan Geely Automobile Parts Co., Ltd.
北京沈博绝丽文化发展有限公司=Beijing Shenbo Jueli Cultural Development Co., Ltd.
辽宁港口集团有限公司=Liaoning Port Group Co., Ltd.
丹东东方测控技术股份有限公司=Dandong Dongfang Measurement and Control Technology Co., Ltd.
怒江傈僳族自治州人民医院=Nujiang Lisu Autonomous Prefecture People’s Hospital
广西工程咨询集团有限公司=Guangxi Engineering Consulting Group Co., Ltd.
比亚迪股份有限公司=BYD Co., Ltd.
广西柳工机械股份有限公司=Guangxi LiuGong Machinery Co., Ltd.
澳优乳业股份有限公司=Ausnutria Dairy Co., Ltd.
创维集团有限公司=Skyworth Group Co., Ltd.
宁波金田铜业（集团）股份有限公司=Ningbo Jintian Copper (Group) Co., Ltd.
中国铁建电气化局集团有限公司=CRCC Electrification Bureau Group Co., Ltd.
中国平安财产保险股份有限公司=Ping An Property & Casualty Insurance Company of China
牧原食品集团股份有限公司=Muyuan Foods Group Co., Ltd.
牧原食品股份有限公司=Muyuan Foods Co., Ltd.
华润化学材料科技股份有限公司=China Resources Chemical Materials Technology Co., Ltd.
华润电力控股有限公司=China Resources Power Holdings Co., Ltd.
联通数字科技有限公司=Unicom Digital Technology Co., Ltd.
隆基绿能科技股份有限公司=LONGi Green Energy Technology Co., Ltd.
东方电气风电股份有限公司=Dongfang Electric Wind Power Co., Ltd.
国机金刚石（河南）有限公司=Sinomach Diamond (Henan) Co., Ltd.
中讯邮电咨询设计院有限公司=China Information Technology Designing & Consulting Institute Co., Ltd.
东方电气集团东方锅炉股份有限公司=Dongfang Boiler Group Co., Ltd.
远东海缆有限公司=Far East Submarine Cable Co., Ltd.
甘肃巨化新材料有限公司=Gansu Juhua New Materials Co., Ltd.
北京京东世纪贸易有限公司=Beijing Jingdong Century Trading Co., Ltd.
联通数据智能有限公司（中国联通数据科学与人工智能研究院）=Unicom Data Intelligence Co., Ltd. (China Unicom Institute of Data Science and AI)
中国水务投资集团有限公司=China Water Investment Group Co., Ltd.
广西交通设计集团有限公司=Guangxi Transport Design Group Co., Ltd.
远东电气股份有限公司=Far East Electric Co., Ltd.
曙光数据基础设施创新技术(北京)股份有限公司=Sugon Data Infrastructure Innovation Technology (Beijing) Co., Ltd.
老百姓大药房集团股份有限公司=LBX Pharmacy Group Co., Ltd.
曙光数创电子设备科技发展(青岛)有限公司=Sugon Data Energy Electronic Equipment Technology Development (Qingdao) Co., Ltd.
中国人民财产保险股份有限公司西藏自治区分公司=PICC Property & Casualty, Tibet Branch
东方电气集团东方汽轮机有限公司=Dongfang Turbine Co., Ltd.
东方电气自动控制工程有限公司=Dongfang Electric Automatic Control Engineering Co., Ltd.
曙光数创创新冷却技术（昆山）有限公司=Sugon Data Energy Innovative Cooling Technology (Kunshan) Co., Ltd.
江苏远东电池有限公司=Jiangsu Far East Battery Co., Ltd.
联通软件研究院=China Unicom Software Research Institute
`.trim().split('\n').map(line=>line.split('=')));

// Public-service ranks and recruiting bodies.
glossary(`
行政执法员=Administrative Enforcement Officer|主任科员=Principal Staff Member|科员=Staff Member|主办=Officer|警长=Police Sergeant|警员=Police Officer|检察官助理=Assistant Prosecutor|法官助理=Judicial Assistant|警务技术主管=Police Technical Supervisor
综合业务部门=General Operations Department|监管部门=Supervision Department|法规部门=Regulations Department|财会部门=Finance and Accounting Department|科技部门=Technology Department|综合部门=General Affairs Department|统计信息部门=Statistics and Information Department
海关业务=Customs Operations|机关=Head Office|内设机构=Internal Unit|内设部门=Internal Department|内设处室=Internal Division|基层派出所=Local Police Station|综合行政执法队=Administrative Enforcement Team|基层市场监督管理所=Local Market Regulation Office
行政执法=Administrative Enforcement|综合行政执法=General Administrative Enforcement|综合执法=General Enforcement|检察业务部门=Prosecution Department|稽查局=Inspection Bureau|第一稽查局=First Inspection Bureau|第二稽查局=Second Inspection Bureau|第三稽查局=Third Inspection Bureau
业务处室=Operations Division|业务处=Operations Division|派出机构=Branch Office|边检站=Border Checkpoint|科技管理=Technology Management|电子信息化类=Electronic Information Technology|卫生检疫=Health Quarantine|植物检疫=Plant Quarantine|动物检疫=Animal Quarantine
第一税务分局=First Tax Branch|第二税务分局=Second Tax Branch|审判执行业务部门=Trial and Enforcement Department|审判执行部门=Trial and Enforcement Department|审判业务部门=Trial Department|审判庭=Trial Court|监察执法处=Supervision and Enforcement Division
经济发展办公室=Economic Development Office|纪检监察=Discipline Inspection and Supervision|党政和人大办公室=Party, Government and Local Congress Office|基层司法所=Local Justice Office|人民政府=People’s Government|司法行政部门=Judicial Administration Department|执勤队=Duty Team
中央办公厅=General Office of the CPC Central Committee|警卫局=Guard Bureau|公安部=Ministry of Public Security|海关=Customs|税务局=Tax Bureau|海事局=Maritime Safety Administration|出入境边防检查总站=General Station of Immigration Inspection|铁路公安局=Railway Public Security Bureau
绿化管理岗位=Grounds Maintenance|绿化管理=Grounds Maintenance|检察业务=Prosecution|监督管理=Supervision|监管=Regulation|综合业务=General Operations|纪检监察组=Discipline Inspection and Supervision Team|执法股=Enforcement Unit|执法=Enforcement
`);

glossary(`
华北=North China|华东=East China|华中=Central China|华南=South China|东北=Northeast China|西南=Southwest China|西北=Northwest China|北方=Northern China|中西=Central & Western China|大区=Region|全国=Nationwide|国内=Domestic
海外=Overseas|国际化=International|国际=International|全球=Global|欧洲=Europe|美洲=Americas|东南亚=Southeast Asia|北美=North America|亚洲=Asia|日本=Japan|新加坡=Singapore|中国=China|中国大陆=Mainland China
北京=Beijing|上海=Shanghai|广州=Guangzhou|深圳=Shenzhen|杭州=Hangzhou|成都=Chengdu|武汉=Wuhan|南京=Nanjing|西安=Xi’an|重庆=Chongqing|天津=Tianjin|郑州=Zhengzhou|苏州=Suzhou|惠州=Huizhou|合肥=Hefei|长沙=Changsha|石家庄=Shijiazhuang|宁波=Ningbo|黄埔=Huangpu|长江=Yangtze River
河北=Hebei|山西=Shanxi|辽宁=Liaoning|吉林=Jilin|黑龙江=Heilongjiang|江苏=Jiangsu|浙江=Zhejiang|安徽=Anhui|福建=Fujian|江西=Jiangxi|山东=Shandong|河南=Henan|湖北=Hubei|湖南=Hunan|广东=Guangdong|海南=Hainan
四川=Sichuan|贵州=Guizhou|云南=Yunnan|陕西=Shaanxi|甘肃=Gansu|青海=Qinghai|内蒙古=Inner Mongolia|广西=Guangxi|西藏=Tibet|宁夏=Ningxia|新疆=Xinjiang|香港=Hong Kong|澳门=Macao|台湾=Taiwan
`);


// Preserve the recruiting team's scope and separate it from the role and grade.
glossary(`
大模型=Foundation Model|大模型安全运营=AI Model Security Operations|大模型数据技术专家=Foundation Model Data Specialist|大模型网关=AI Model Gateway|算法产品=Algorithm Products|专家=Specialist|高级专家=Senior Specialist|资深专家=Senior Specialist
智能化运维资深专家=Senior AIOps Specialist|多维数据库内核研发专家=Multidimensional Database Engine Specialist|金融反欺诈行业专家=Financial Fraud Prevention Specialist|知识工程专家=Knowledge Engineering Specialist
销售岗=Sales Representative|财务管理岗=Financial Management Specialist|新媒体运营=Social Media Specialist|项目管理岗=Project Management Specialist|文案策划=Copywriter|视频剪辑=Video Editor|游戏文案策划=Game Narrative Designer
策略运营=Strategy and Operations|策略产品经理=Product Manager, Strategy|广告业务拓展专家=Advertising Business Development Specialist|用户增长=User Growth|红人运营=Influencer Partnerships
产品运营实习生=Product Operations Intern|策略运营实习生=Strategy and Operations Intern|软件研发工程师=Software Development Engineer|后台开发工程师=Backend Engineer|商业基建=Commerce Infrastructure|售前技术架构师=Presales Solutions Architect
法务顾问=Legal Counsel|专利=Patents|资深赛事宣发策划=Senior Esports Marketing Planner|资深内容策略运营=Senior Content Strategist|资深达人传播=Senior Influencer Marketing Specialist|系统策划=Game Systems Designer|战斗玩法策划=Combat Designer
总队机关业务处室=Headquarters Operations Division|基层单位=Local Office|白山边境管理支队=Baishan Border Management Detachment|延边边境管理支队=Yanbian Border Management Detachment
政策法规股=Policy and Regulations Unit|危险化学品监管=Hazardous Chemicals Oversight|办公综合=Office Administration|国库支付中心=Treasury Payment Center|第一检察部=First Prosecution Department|法规管理=Regulatory Affairs
审判业务庭=Trial Division|纪检监察室=Discipline Inspection and Supervision Office|第三税务分局=Third Tax Branch|政工室=Political Affairs Office|派驻纪检监察组=Resident Discipline Inspection and Supervision Team
执法科=Enforcement Section|呼伦贝尔边境管理支队=Hulunbuir Border Management Detachment|办事处=Branch Office|特种设备安全监察股=Special Equipment Safety Unit|长白山边境管理支队=Changbaishan Border Management Detachment
农业农村办公室=Agriculture and Rural Affairs Office|财务股=Finance Unit|综合保障=Administrative Support|综合规划股=Strategic Planning Unit|经济犯罪侦查大队=Economic Crime Investigation Unit|财务科=Finance Section|综合科=General Affairs Section
平安法治办公室=Public Safety and Legal Affairs Office|查验=Inspection|税收征管=Tax Administration|白云出入境边防检查站=Baiyun Immigration Inspection Station|适航维修处=Airworthiness and Maintenance Division|飞行标准处=Flight Standards Division
阳江监狱=Yangjiang Prison|英德监狱=Yingde Prison|机关党委=Agency Party Committee|人事股=Personnel Unit|人事处=Personnel Division|执法监督股=Enforcement Oversight Unit|稽查=Inspection|旅客检疫=Passenger Health Screening
执法监督科=Enforcement Oversight Section|第四稽查局=Fourth Inspection Bureau|第五稽查局=Fifth Inspection Bureau|空中交通管理处=Air Traffic Management Division|北江监狱=Beijiang Prison|财政和公有资产管理办公室=Finance and Public Assets Office
督察室=Inspectorate|辖区管理局=Regional Administration|预算股=Budget Unit|政治部=Political Affairs Department|人事科=Personnel Section|崇左边境管理支队=Chongzuo Border Management Detachment|克州边境管理支队=Kizilsu Border Management Detachment
看守所=Detention Center|四会监狱=Sihui Prison|韶关监狱=Shaoguan Prison|女子监狱=Women’s Prison|卫生健康办公室=Health Office|内设股室=Internal Unit|航空安全办公室=Aviation Safety Office|航务处=Flight Operations Division
机场处=Airports Division|规划计划处=Planning Division|防汛办公室=Flood Control Office|研究室=Research Office|参政议政工作处=Political Consultation Division|社会服务处=Social Services Division|辖区会计类监管岗位=Regional Accounting Oversight
辖区法律类监管岗位=Regional Legal Oversight|辖区财金类监管岗位=Regional Financial Oversight|审计业务处=Audit Division|党建和组织人事办公室=Party Affairs and Personnel Office|检察业务岗=Prosecution|机关综合管理=General Administration
科技管理（电子信息化类）=Technology Management (Electronic Information Systems)|食品、化妆品检验=Food and Cosmetics Inspection|政治部（督察室）=Political Affairs Department (Inspectorate)
政治部（机关党委、督察室）=Political Affairs Department (Agency Party Committee and Inspectorate)|第一税务分局（重点税源企业税收服务和管理局）=First Tax Branch (Key Taxpayer Services and Administration)
`);
const reviewedTitles=new Map([
  ['微信小店-后台开发工程师-商业基建','Backend Engineer, Commerce Infrastructure – WeChat Shop'],
  ['训推平台售前技术架构师','Presales Solutions Architect, AI Training and Inference Platform'],
  ['开放世界-游戏客户端开发工程师-战斗方向(上海)','Game Client Engineer, Open-World Combat Systems (Shanghai)'],
  ['开放世界-研发项目管理-世界/IP/产能/战斗/版本(上海)','R&D Project Manager, Open-World Games – World Design, IP, Production Capacity, Combat and Releases (Shanghai)'],
  ['混元Agent后训练算法工程师（北京/上海/深圳）','Machine Learning Engineer, Hunyuan Agent Post-Training (Beijing/Shanghai/Shenzhen)'],
  ['腾讯云市场部市场研究经理（AI C端产品方向）','Market Research Manager, Consumer AI Products – Tencent Cloud Marketing'],
  ['和平精英-资深2D角色设计师（英雄设计）','Senior 2D Character Designer, Heroes – Peacekeeper Elite'],
  ['《三角洲行动》-系统策划（活动向）','Game Systems Designer, Events – Delta Force'],
  ['企业发展分析员（实习生）','Corporate Development Analyst Intern'],
  ['AI Coding软件教练','AI Coding Coach'],
  ['AI安全技术研究专家','AI Security Research Specialist'],
  ['AI安全验证技术专家','AI Security Validation Specialist'],
  ['大语言模型Code Agent算法工程师-Seed','Machine Learning Engineer, LLM Coding Agents – Seed'],
  ['大语言模型通用Agent算法工程师-Seed','Machine Learning Engineer, General-Purpose LLM Agents – Seed'],
  ['大语言模型强化学习算法工程师-Seed','Machine Learning Engineer, Reinforcement Learning for LLMs – Seed'],
  ['大语言模型预训练算法工程师-Seed','Machine Learning Engineer, LLM Pretraining – Seed'],
  ['高通量系统工程师 - AI for Science','High-Throughput Systems Engineer – AI for Science'],
  ['Seedance推理服务架构研发工程师 - Seed Model','Software Engineer, Seedance Inference Infrastructure – Seed Model'],
  ['具身智能数据开发工程师-Seed','Data Engineer, Embodied AI – Seed'],
  ['平台及用户产品事业部-策略产品经理-短视频团队','Product Manager, Short-Form Video Strategy – Platform and Consumer Products'],
  ['平台及用户产品事业部-内容营销策划专家-大事件策划传播方向-杭州','Content Marketing Specialist, Major Events and Communications – Platform and Consumer Products (Hangzhou)'],
  ['智能算法产品事业部-大模型&agent算法工程师-北京&杭州','Machine Learning Engineer, Foundation Models and AI Agents – AI Products (Beijing/Hangzhou)'],
  ['ATH事业群-大模型安全运营-上海','AI Model Security Operations Specialist – ATH Business Group (Shanghai)'],
  ['千问事业部-移动端AI应用开发专家-杭州/深圳','Mobile AI Application Development Specialist – Qwen (Hangzhou/Shenzhen)'],
  ['全球速卖通事业部(AliExpress)-AI PMO专家-杭州','AI Project Management Office Specialist – AliExpress (Hangzhou)'],
  ['高德销服科技-休闲玩乐SKA业务拓展专家-北京/上海/广州/杭州/深圳','Business Development Specialist, Strategic Accounts in Leisure and Entertainment – Amap (Beijing/Shanghai/Guangzhou/Hangzhou/Shenzhen)'],
  ['高德销服科技-药企广告业务拓展专家-上海/杭州/北京','Business Development Specialist, Pharmaceutical Advertising – Amap (Shanghai/Hangzhou/Beijing)'],
  ['天猫校园-商业发展部-红人运营-商业发展部','Influencer Partnerships Specialist, Business Development – Tmall Campus'],
  ['高级法务顾问（专利方向）','Senior Legal Counsel, Patents'],
  ['辅导策略-学科运营方向（理科）','Tutoring Strategy and Academic Operations, Science Subjects'],
  ['系统策划-PVP玩法（天下3）','Game Systems Designer, PvP – Tianxia III'],
  ['资深内容策略运营（工作室）','Senior Content Strategist, Studio Operations'],
  ['战斗玩法策划（天下手游）','Combat Designer – Tianxia Mobile'],
  ['系统策划（天下3）','Game Systems Designer – Tianxia III'],
  ['文案策划实习生（在研项目）','Narrative Design Intern, Game in Development'],
  ['系统策划实习生（在研项目）','Game Systems Design Intern, Game in Development'],
  ['程序类实习生（天下）','Game Programming Intern – Tianxia'],
  ['关卡玩法策划实习生（在研项目）','Level Design Intern, Game in Development'],
  ['效果投放负责人（AI互动影游）','Performance Marketing Lead, AI Interactive Entertainment'],
  ['资深整合营销经理（AI互动影游）','Senior Integrated Marketing Manager, AI Interactive Entertainment'],
  ['资深系统策划（率土之滨）','Senior Game Systems Designer – Infinite Borders'],
  ['资深达人传播（率土之滨）','Senior Influencer Marketing Specialist – Infinite Borders'],
  ['资深赛事宣发策划（明日之后）','Senior Esports Marketing Planner – LifeAfter'],
  ['海外HRBP','HR Business Partner, International Markets'],
  ['策略中台高阶 - 电商','Senior Strategy Specialist, E-commerce'],
  ['经营政策和激励 - 交易策略中台','Business Policy and Incentives Specialist, Transaction Strategy'],
  ['Agent 算法工程师-UG 广告投放','Machine Learning Engineer, AI Agents for User Acquisition Advertising'],
  ['增长算法工程师-用户触达','Growth Algorithm Engineer, User Engagement'],
  ['搜索算法工程师-召回','Search Algorithm Engineer, Retrieval'],
  ['社区搜索算法工程师 - 相关性方向 （处理快！）','Search Algorithm Engineer, Community Search Relevance (Expedited Review)'],
  ['半熟调研发采购','R&D Procurement Specialist, Partially Prepared Foods'],
  ['业务分析目标管理专家','Business Analysis and Performance Management Specialist'],
  ['高级策略运营专家-增长策略负责人','Senior Strategy and Operations Specialist, Growth Strategy Lead'],
  ['AI产品经理-导购方向','AI Product Manager, Shopping Assistance'],
  ['派驻自治区发展和改革委员会纪检监察组','Resident Discipline Inspection and Supervision Team, Regional Development and Reform Commission'],
  ['自治区纪委监委','Regional Commission for Discipline Inspection and Supervisory Commission']
]);


const chinese=/[\u3400-\u9fff]/;
const digits=['零','一','二','三','四','五','六','七','八','九','十'];
function ordinal(s){
  const [a,b]=s.split('十');
  return b===undefined?digits.indexOf(a):(a?digits.indexOf(a):1)*10+(b?digits.indexOf(b):0);
}
function known(s,label){
  if(s.length<2)return terms.get(s)||'';
  const t=terms.get(s)||label?.(s);
  return typeof t==='string'&&!chinese.test(t)?t:'';
}
function region(s,label){
  return known(s.replace(/(?:省|市|(?:维吾尔|壮族|回族)?自治区)$/,''),label);
}
function agency(s,label){
  const groups=[
    [/^中国联通(.+)分公司$/,'China Unicom','Branch'],
    [/^国家税务总局(.+)税务局$/,'State Taxation Administration','Tax Bureau'],
    [/^国家金融监督管理总局(.+)监管局$/,'National Financial Regulatory Administration','Bureau'],
    [/^中国人民银行(.+)分行$/,'People’s Bank of China','Branch'],
  ];
  for(const [pattern,prefix,suffix] of groups){
    const m=pattern.exec(s);
    if(!m)continue;
    const area=region(m[1],label);
    if(area)return prefix+' · '+area+' '+suffix;
  }
  return '';
}

// Segment short runs only. No individual-character guessing on names or descriptions.
const maxTerm=Math.max(...Array.from(terms.keys(),t=>t.length));
function phrase(s,label){
  const fixed=companies.get(s)||terms.get(s)||agency(s,label);
  if(fixed)return fixed;
  if(/^(?:[一二三四五六七八九]?十)?[一二三四五六七八九]$|^[一二三四五六七八九]?十$/.test(s))return String(ordinal(s));
  const police=/^(.*?)警务技术([一二三四五六七八九])级主管(及?以下)?$/.exec(s);
  if(police)return phrase(police[1]+police[2]+'级警务技术主管'+(police[3]||''),label);
  const grade=/^(.*?)([一二三四五六七八九])级(行政执法员|主任科员|科员|主办|警长|警员|检察官助理|法官助理|警务技术主管)(及?以下)?$/.exec(s);
  if(grade){
    const [,area,num,rank,lower]=grade;
    const place=area&&phrase(area,label);
    if(area&&!place)return '';
    return (place?place+' · ':'')+terms.get(rank)+' (Grade '+ordinal(num)+(lower?' or below':'')+')';
  }
  if(s.length>52)return '';
  const input=s.replace(/(.+?)(?:类岗位|类岗|岗位|岗|方向|类)$/,'$1');
  const whole=known(input,label);
  if(whole)return whole;
  const words=Array(input.length+1);
  words[input.length]='';
  for(let i=input.length-2;i>=0;i--){
    for(let j=Math.min(i+maxTerm,input.length);j>=i+2;j--){
      if(words[j]===undefined)continue;
      const token=input.slice(i,j);
      const value=terms.get(token)||(i===0&&j<=5?known(token,label):'');
      if(value){words[i]=value+(words[j]?' '+words[j]:'');break;}
    }
    if(i&&/[及和与]/.test(input[i])&&words[i+1])words[i]??='& '+words[i+1];
  }
  return words[0]||'';
}

export function jobEnglish(text,kind='title',label){
  if(typeof text!=='string'||!chinese.test(text)||text.length>220)return '';
  const source=text.trim();
  if(companies.has(source))return companies.get(source);
  if(reviewedTitles.has(source))return reviewedTitles.get(source);
  if(kind==='title'&&/[一二三四五六七八九]级/.test(source)){
    const group=/^(.+?)(?:[（(]([一二三四五六七八九十]+|[0-9]+)[）)])?$/.exec(source);
    const role=group&&phrase(group[1],label);
    if(role&&role.includes('(Grade ')){
      const number=group[2]&&(/^[0-9]+$/.test(group[2])?group[2]:ordinal(group[2]));
      if(!group[2]||number>0)return role+(number?' · Position '+number:'');
    }
  }
  if(kind==='company'){
    const company=source.split(/\s*·\s*/).map(part=>companies.get(part)||known(part,label)||agency(part,label));
    if(company.every(Boolean))return company.join(' · ');
  }
  const normalized=source
    .replace(/全球速卖通事业部\(AliExpress\)/gi,'AliExpress Division ')
    .replace(/^(20\d{2})-(?=[A-Za-z])/,'$1 – ')
    .replace(/([A-Za-z0-9)）])\s*方向/g,'$1 Focus').replace(/AI\s*智能体/gi,'AI Agent ')
    .replace(/快Star/g,'Kuaishou Star').replace(/7日世界/g,'Once Human')
    .replace(/高级[／/]资深/g,'Senior/Staff').replace(/资深[／/]高级/g,'Staff/Senior')
    .replace(/([A-Za-z0-9)）])岗(?!位)/g,'$1 Role')
    .replace(/([BCG])端/g,(_,side)=>({B:'Business ',C:'Consumer ',G:'Government '})[side])
    .replace(/(?<![一-鿿])(?:[北上广深杭成]\/)+[北上广深杭成](?![一-鿿])/g,list=>
      list.replace(/[北上广深杭成]/g,ch=>({北:'Beijing',上:'Shanghai',广:'Guangzhou',深:'Shenzhen',杭:'Hangzhou',成:'Chengdu'})[ch]));
  const output=normalized.replace(/[\u3400-\u9fff]+/g,word=>{
    const result=phrase(word,label);
    return result?' '+result+' ':word;
  });
  if(chinese.test(output)||/[\u3040-\u30ff]/.test(output))return '';
  return output.replace(/(Logistics Operations Analysis & Enablement Expert)\s+\1/gi,'$1').replace(/[（(]/g,' (').replace(/）/g,')').replace(/[【〖《]/g,' [').replace(/[】〗》]/g,'] ')
    .replace(/、|，/g,', ').replace(/：/g,': ').replace(/(?:\s+[-—]+\s*|[-—]+\s+|([)])[-—]+)/g,'$1 – ')
    .replace(/\s*\/\s*/g,'/').replace(/\s+([,.:)\]])/g,'$1').replace(/([(\[])\s+/g,'$1')
    .replace(/\s+/g,' ').trim().replace(/\b(AI|Business|Management|Sales|Development|Design|Operations|Senior)\s+\1\b/g,'$1')
    .replace(/\bProduct Engineer – Product Engineer\b/g,'Product Engineer')
    .replace(/\s+&agent\b/gi,' & Agent')
    .replace(/(^| – |\] )([A-Za-z&][A-Za-z& -]{1,60}?) Senior (Engineer|Manager|Expert|Director|Architect|Designer|Researcher|Specialist|Analyst)\b/g,'$1Senior $2 $3')
    .replace(/([)])(?=[A-Za-z0-9])/g,'$1 ');
}

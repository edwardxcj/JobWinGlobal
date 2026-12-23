[English](README.md) · **简体中文**

# JobWin 职得

从一条招聘信息开始，找到匹配的工作，调整简历，记录申请进度，再用中英文练习面试。JobWin 将这些步骤放在同一个工作区，方便你按岗位准备不同版本的简历和回答。

**[打开 JobWin](https://www.jobwinglobal.com/)** · [全球职位](https://www.jobwinglobal.com/#recruitment) · [简历中心](https://www.jobwinglobal.com/#resume) · [双语面试精练](https://www.jobwinglobal.com/#workbook)

[![JobWin 英文首页，展示面试练习、岗位方向和求职工具](docs/images/home-en.jpg)](https://www.jobwinglobal.com/)

## 从找工作到面试

| 步骤 | 可以做什么 |
| --- | --- |
| 发现职位 | 在地图上按国家和城市筛选职位，也可以用已保存的简历查找匹配岗位。 |
| 调整简历 | 导入文档，核对识别出的经历，对照招聘要求比较修改，再导出 PDF 或 Word。 |
| 跟进申请 | 将岗位与对应的简历版本关联，记录申请日期、进度和备注。 |
| 练习面试 | 听同一道题的不同英文问法，通过限时模拟和追问练习回答，标记需要复习的内容。 |

网站首次访问默认显示英文。点击顶部语言按钮即可切换中文。这里的文档切换不会修改网站的语言设置。

## 快速体验

安装 Python 3 和 Node.js 22 或 24，在仓库根目录运行以下命令。

```sh
python3 build.py
```

在浏览器中打开生成的 `preview.html`。离线预览将进度保存在当前浏览器，不包含正式站的账号同步、OCR 和完整翻译包。详见[本地使用说明](LOCAL.md)和[英文开发指南](docs/development.md)。

## 使用说明与开发参考

[简历中心](#简历中心) · [本地开发](#本地开发) · [面试题库](#面试题库) · [账号服务](#账号服务) · [中国企业职位](#中国企业职位)

## 界面语言

首次访问默认使用英文。回访时沿用上次手动选择的语言。浏览器禁用本地存储时，仍可在当前页面切换语言。

点击顶部的地球按钮「EN」切换到英文，「中文」切回中文。偏好保存在当前浏览器中，切换时保留当前页面、筛选条件和正在编辑的内容。简历预览及导出、雇主发布的职位原文、面试学习材料和用户笔记保留原始语言。简历翻译仍由简历中心单独操作。

## Netlify 正式站

运行 `python3 netlify_build.py --language-packs` 构建包含翻译包和中英文 OCR 的正式站前端。省略参数可快速测试页面，生成的目录不含这两类资源。必须部署 Netlify Functions 和 dist。仅上传 dist 无法登录。账号接口通过 netlify/functions/account.mjs 调用原 Sites 服务，继续共用 D1 和邮件配置。保留原 Sites 服务和平台域名。不同域名需分别登录。运行 `node tests/netlify.mjs` 验证代理与现有账号接口兼容性。

## 匹配职位和快速投递

从「简历中心」保存简历后点「匹配职位」，或直接进入 [全球职位的匹配页](https://www.jobwinglobal.com/#recruitment/matches)。推荐按简历目标、过往岗位和技能在本机计算。可单独指定岗位、城市和办公方式。地图筛选不会限制推荐范围。仅有职位标题时，页面会提示到招聘网站核对要求。

「快速投递」可切换简历、下载 PDF 或 Word、补齐和复制常用资料。投递资料与简历独立，修改或清除资料不影响简历文件。登录用户可以主动保存到当前账号，访客仅限本页使用。投递前请核对联系方式、工作许可、薪资和申请截止日期。

打开职位链接不会代填或提交表单。完成投递后回到 JobWin，点「我已在官网投递」并保存。已记录的职位按岗位编号或招聘链接识别，匹配时忽略常见广告跟踪参数，保留岗位编号。仅获得招聘系统明确成功回执的站内投递会自动新增或更新记录。

构建后运行 `node tests/quick-match.mjs`、`node tests/apply-profile.mjs` 和 `node tests/quick-apply.cjs`。测试使用模拟账号和本地职位数据，不发送真实申请。

### 招聘系统接入

[Greenhouse 官方接口](https://docs.greenhouse.io/job-board)允许公开查看岗位问题。打开「快速投递」后，页面只用招聘站点标识和岗位编号请求表单，不传简历、账号或回答。读取失败、岗位变更、招聘方未授权或表单含额外声明等限制时，保留原有官网入口。招聘问题保留招聘方原文，必填数仅统计读到的部分。

站内提交默认关闭。须先取得对应雇主对 JobWin 的明确授权及专用 Job Board API Key。仅在 Netlify 正式环境的 Functions 范围配置保密变量，名称为 `JOBWIN_GH_` 加 `modules/live.js` 里的大写站点标识。例如 Clara 对应 `JOBWIN_GH_CLARA`。每家单独配置，重新部署生效。请勿将密钥写进代码、前端、日志或聊天。撤销时移除变量、重新部署并让招聘方撤销密钥。

仅限正式域名和邮箱已验证的登录用户。用户选定简历、填写问题，核对接收方、PDF 和所有回答，点击「确认投递」才会提交一次。服务端重新检查会话、岗位、最新表单、必填项和申请记录。Netlify Blobs 用账号和职位组合的摘要保存防重复标记及成功时间，不存简历或回答。结果不明时保留标记，禁止自动重试。先与招聘方确认结果，再决定是否手工补录。如需测试真实提交，必须由企业提供专用测试岗位及授权。

本地先按 `package.json` 的版本安装 pnpm 依赖，执行 `pnpm install --frozen-lockfile` 和正式站构建。运行 `node tests/greenhouse-form.mjs`、`node tests/official-apply-server.mjs`、`node tests/official-apply.cjs`。最后一项沿用简历测试环境的 jsdom 和 @napi-rs/canvas。测试均拦截网络，不向企业发申请。

[阿里巴巴社招](https://developer.alibaba.com/docs/api.htm?apiId=38380)需平台应用授权及官方职位编码。[Lever](https://github.com/lever/postings-api#apply-to-a-job-posting)需企业密钥。[Teamtailor](https://partner.teamtailor.com/job_boards/direct_apply/)需开通合作伙伴及企业授权。上述渠道继续使用原官网流程，未启用邮件代投。

## 简历中心

从[全球职位](https://www.jobwinglobal.com/#recruitment)点击「为此岗位优化简历」，导入或选择一份简历。职位名称和公司会带入简历中心。Greenhouse、腾讯和部分地区招聘站点可以读取公开岗位描述，公务员职位沿用原表的要求。其他来源或网络不可用时，可粘贴招聘原文。招聘方不会收到简历。手动填写的岗位描述只供当次窗口分析，保存的副本会保留职位名称、公司、地点、职位标识和原页链接。

1. 「为此岗位优化简历」和「整份优化」会在本机改写可识别的中英文表达，按岗位要求优先展示同一段工作或项目中的相关职责，保留工作时间顺序。原稿未填简介且有充分依据时，可选择加入简介。窗口顶部逐处对比原文和新版，可手动修改、还原或补充真实经历。仅更换目标岗位不能保存为新版。保存副本后，点「对比原稿与新版」查看完整差异。
2. 「版本对比」可以比较其他简历或同一份简历最近 5 个保存前的快照。快照不复制导入原文。恢复时创建独立副本，可单独清空当前简历的历史。
3. 「模拟面试」根据目标岗位和简历内容生成 5 题，提供双语、计时、追问及复盘。回答仅保留在本轮窗口中，复盘检查表达线索，无法验证真实性。
4. 下载后请在招聘方官网实际投递。点击「记录申请」并保存，可把已保存的岗位副本关联到申请进度。在「我的申请」点击「打开岗位简历」可继续编辑。不会自动投递。

正式站的 OCR 由浏览器在本机运行，首次识别会按需加载约 8 MB 站内资源。每个 PDF 最多 30 页，单次识别最多 5 个扫描页。图片上限 2000 万像素，PDF 和图片单文件上限 10 MB。通过构建脚本校验固定版本的 Tesseract.js、WASM 和中英文识别包。可设置 JOBWIN_OCR_CACHE 复用下载缓存。离线单文件版不含 OCR 资源。

[打开简历中心](https://www.jobwinglobal.com/#resume)。在「编辑内容」填写基本信息和经历，可增删和调整每段经历，使用栏目旁的箭头调整顺序。「导入简历」接受 PDF、DOCX、TXT、PNG、JPG、WebP 或粘贴文字。按栏或逐行核对文字，检查公司、职位和时间。勾选所需栏目，在「待归类」里分配剩余文字，选「应用到编辑器」或「应用并润色」。复杂版式可能需要手动更正。图片会触发本机识别。含扫描页的 PDF 可勾选「识别 PDF 中的扫描页」。「面试练习」沿用已核对的经历和岗位题库。

九套模板共用同一份内容。「排版与页数」支持主题色、字体、字号、行距、左右边距和一键适配 1 页或 2 页。保留全部内容，排不下时提示精简。切换「简历栏目语言」只切换中英文栏目标题。实时预览和 PDF 使用同一套分页布局，PDF 含可检索的文字层。Word 为可编辑的 DOCX，分页可能随字体和软件变化。空白文档展示的样稿不会保存或下载。

在「我的简历」打开、复制、重命名或删除版本。原有单份草稿按旧格式读取，确认保存时才写入多份简历。登录后手动保存会将简历内容写入账号的 `resumeDraft` 字段。新导入的原文默认不随简历同步，仅在导入时勾选保留原文并保存后同步，原始文件始终留在设备上。旧简历已保存的原文仍可查看。正式站访客只能在当前页面暂存，请在刷新或登录前下载文件。离线版保存在浏览器内。

### 智能工具

选择已编辑或已整理的简历，点击模板上方的工具。分析只读取编辑区，跳过空白简历的模板样稿和未整理的导入原文。

- **AI 简历诊断**用设备上的轻量中英文分类模型找出笼统自评、职责和成果等表达，再按检查项列出建议。分类用内置示例训练，不收集用户数据。百分比只计算通过的检查项。
- **智能润色**提供专业表达、精简措辞和分条呈现三种规则。建议可以修改，应用后可立即撤销。数字、工具、职责等变动会触发核对提示，仍需自行确认事实。
- **中英翻译**优先使用浏览器内置翻译。正文也可以用本机翻译包，首次从本站下载每个方向约 40 MB，在支持的浏览器中缓存。免下载模式只匹配常用术语。核对后勾选所需字段并另存副本。姓名、公司和院校等字段保留原样。保存时会保留原稿和未保存的修改。
- **ATS 检测**按预览版式模拟提取文本，检查联系方式、时间、乱码与阅读顺序。可粘贴招聘要求匹配常见技能，关闭窗口后不保存岗位描述。通过率仅用于自查，不能预测企业筛选结果。

支持 [浏览器内置语言模型](https://developer.chrome.com/docs/ai/prompt-api) 的设备还可手动开启深度建议与生成式润色。首次使用可能需下载数 GB，中文内容会经英文中转。设备不支持时，轻量诊断和规则润色仍可用。默认的本机操作不向外部 AI 服务发送简历，不产生按次模型费用。网站分发模型仍会使用托管流量。登录用户主动保存时沿用账号同步。
选择「润色此段」可以对照原文编辑建议稿。「按岗位优化」在本机匹配常用技能，按已匹配的技能数量重排独立要点。它不会自动补写资历。「准备 AI 润色提示词」会尝试隐藏已知姓名、机构和常见联系方式。仍需自行核对敏感信息，复制操作不会向外发送文字。

### 可选在线润色（默认关闭）

完全不配置也可以使用本机版。在支持的地区试用站内 GPT 前，请先核实[服务可用地区](https://help.openai.com/en/articles/7947663-chatgpt-and-openai-api-supported-countries-and-territories)、[单独计费](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform)和[数据处理规则](https://developers.openai.com/api/docs/guides/your-data)。仅在 Netlify Functions 的生产环境设置 `OPENAI_API_KEY`、`JOBWIN_GPT_MODEL` 和 `JOBWIN_GPT_ENABLED=1` 后重新部署。所选模型需要支持 Responses API 和[结构化输出](https://developers.openai.com/api/docs/guides/structured-outputs)。密钥不得放入前端、仓库或构建日志。移除开启标记并重新部署即可关闭。

服务端仅对已验证邮箱的登录用户开放，初始范围为 AU、NZ、US、GB、CA、SG、JP、DE、FR，可用 `JOBWIN_GPT_COUNTRIES` 逗号分隔缩小范围。展开提示词时仅查询可用性，每次勾选同意并主动提交才发送预览的三项文字和润色方式。单次限段落 1,600 字、岗位 100 字、岗位要求 1,800 字。响应不开启存储，服务提供方仍可能按其政策留存安全日志。[Netlify 限流](https://docs.netlify.com/manage/security/secure-access-to-sites/rate-limiting/)设为每个域名及 IP 每分钟最多 8 次，包含状态查询。启用前请另外评估费用控制和隐私告知，限流不能保证总支出。


## 本地开发

运行 `python3 build.py` 生成 preview.html。离线功能参见 [本地使用说明](LOCAL.md)。本机多用户版需另行运行 `python3 accounts/package.py` 和 `python3 accounts/server.py`，详见 [账号说明](accounts/README.md)。不要将本机数据库发布到公网。

回归测试见 [测试说明](tests/README.md)。底图来源和授权见 vendor/world，PDF.js 及字体授权见 vendor/pdfjs。

## 按位置查找职位

在[全球职位地图](https://www.jobwinglobal.com/#recruitment)点击「定位到我」，允许浏览器获取一次位置。识别到城市后，地图、职位列表和导出默认只显示当地岗位。可一键查看所在国家或地区的全部职位，再切回本市。定位会替换原有地区和城市条件，保留关键词、岗位方向、企业和工作方式等其他筛选。

定位支持 800 个城市和地区，其中中国大陆 370 个。招聘方列出多个工作地的职位可以在各地查到，同一列表中只出现一次。只有省份或全国范围的职位保留在大范围结果中。本市没有匹配职位时显示空结果，无法确定城市时显示所在国家或地区的职位。可在「更多筛选」中手动选城市。

无需登录。JobWin 在本页内匹配位置，不上传或持久化设备坐标。可随时取消或清除定位。浏览器不支持、权限被拒绝、定位超时或无法确定国家和地区时保留原有筛选。位置为近似判断，工作地点以招聘方原文为准。数据和匹配范围见[底图资料](vendor/world/README.md)。

## 面试题库

[双语面试精练](https://www.jobwinglobal.com/#workbook)收录 30 道核心题、15 道快答题和 45 道配套追问。目录可搜索中英文题干、变体和听题关键词。每道主问题的 4 种问法共用一份进度。听题训练随机抽取核心题的英文问法，依赖设备或浏览器提供的英语语音，也可手动显示原文。模拟面试和快答均采用口头自评，不录音。访客的练习记录只在本页有效。

精练内容位于 `data/workbook/`，使用 `number` 生成稳定的 `foreign-wb-` 题号，并在外企总题库中计数。追问独立编号。收藏和草稿沿用原记录，已掌握题的题号存入 `learned`，待复习题用 `review:` 前缀区分。两种标记互斥。构建后运行 `node tests/workbook.cjs` 验证模拟面试、换问法、复盘和账号记录。

[外企双语题库](https://www.jobwinglobal.com/#foreign)和[中国企业题库](https://www.jobwinglobal.com/#chinese)的综合题和快练题均配有精讲。按岗位筛选后点「开始精讲」，可以连续阅读同一岗位的题。也可以直接展开原题查看问法、关键词、考察点、回答结构、常见错误、示范、替换清单和追问。外企题配有英文朗读和中文对照，中国企业题用中文讲解。内容均为面试练习示例。

主问题的三种补充问法与原问法共用题号和草稿。每道追问都能独立练习，自带原题背景和参考回答。主问题和追问分开计数，翻译和问法变体不重复计数。示例可见[流程审计](https://www.jobwinglobal.com/#guide/foreign/foreign-quick-017a9358101351)和[商家运营](https://www.jobwinglobal.com/#guide/chinese/cn-quick-89317aa5f64d1c)。

原题保存在 `data/foreign.json` 与 `data/chinese.json`。保留旧题号和原有追问顺序，确保历史收藏、笔记和进度仍能访问。新题的问法和关键词写入 `data/guides/` 对应题库文件及 `*-more.json`。快练题使用 `kind: quick`，在 `*-coach.json` 中填写要点、三个步骤及外企题的误区，在 `*-next.json` 中填写追问与回答。综合题使用原题的结构和资料，追问答案按追问题号写入 `follows.json`。在 `frames.json` 里为每道题选择 `methods.json` 中的作答方法。岗位示例由 `modules/roleExamples.js` 提供。

同一天发布多批时，为最新一组主问题填写相同的 `batch`，并将题库的 `latestSet` 更新为对应值。构建时执行 `python3 netlify_build.py`，再运行 `node tests/guides.cjs` 和 `node tests/integration.cjs` 检查完整性、练习和记录兼容性。

[本次新增外企题](https://www.jobwinglobal.com/#foreign/latest)和[本次新增中文题](https://www.jobwinglobal.com/#chinese/latest)会随最新批次更新。在题库或首页「开始准备」中选择岗位方向和具体岗位即可针对该岗位练习。

可直接访问[国企央企](https://www.jobwinglobal.com/#chinese/soe)、[公务员](https://www.jobwinglobal.com/#chinese/civil)、[外企快练](https://www.jobwinglobal.com/#foreign/quick)与[外企追问](https://www.jobwinglobal.com/#foreign/follow)。

## 账号服务

[JobWin 正式站](https://www.jobwinglobal.com/) 的账号服务运行在 ChatGPT Sites，访客可浏览，使用独立用户名或邮箱作为账号名和密码登录。我的进度需要登录。在 Resend 验证 jobwinglobal.com 后，将仅限发信的 RESEND_API_KEY 配置为正式站密钥。在我的进度验证邮箱后，登录框可通过邮箱验证码重置密码。验证码有效期 10 分钟，最多尝试 5 次，重置成功撤销旧会话。未配置发信服务时隐藏邮件入口。旧平台记录保留，不自动合并。会话有效期七天。运行 `python3 production/build.py` 生成 production/worker/index.js。服务端接口位于 production/handler.js，D1 数据库绑定名为 DB，建表语句位于 production/drizzle。仓库不包含用户数据、托管凭据或站点标识。

账号服务变更需要单独发布到原有 Sites 项目。Netlify 从 GitHub 主分支构建正式站前端和职位查询函数。

## 职位译名和腾讯招聘

英文职衔保留原文。data/titles.json 使用本地 Argos Translate 英中 1.9（OPUS-MT，Jörg Tiedemann 与 Santhosh Thottingal，CC BY 4.0）辅助生成，经术语表与人工修订；新职位优先复用已知译名及 modules/titles.js 术语。公司、产品、团队专名可能保留原文。腾讯职位来自 https://careers.tencent.com/ 公开招聘目录，保留字符串编号，排除非标准投递链接。快照日期 2026-12-14。

## 中国企业职位

[中国企业职位列表](https://www.jobwinglobal.com/#recruitment/chinese)支持按企业、招聘类型和地区筛选。首次打开使用随站发布的 `data/companies.json` 和 `data/regional.json`，每个来源单独记录采集时间。站点仅展示部分公开岗位，具体要求与可投递状态以职位详情页为准。

点击刷新时，Netlify 函数 `/jobs/china/:token` 只读取 `feeds/catalog.mjs` 中列出的来源。函数不接收用户的搜索条件或简历。正常结果在 CDN 缓存 30 分钟，源站无法更新时页面保留上次有效数据并提示。招聘官网入口不计入岗位数。

在仓库根目录用 Node 22 或更高版本运行 `node feeds/update.mjs` 可以重新生成这些来源的快照。可在命令后加一个或多个站点编号，例如 `node feeds/update.mjs xhssocial xhscampus`。检查变化并为新英文标题补充中文译名后，运行 `node tests/companies.mjs` 和 `python3 netlify_build.py`。

### 各地招聘

[各地招聘](https://www.jobwinglobal.com/#recruitment/chinese/regional)收录企业在 Hotjob 和北森发布的岗位，以及[国家大学生就业服务平台](https://www.ncss.cn/student/jobs/index.html)、[智通直聘](https://www.job5156.com/)与[龙岩人才网](https://www.lyrc.cc/SearchJob.aspx)的部分职位。可直接打开[潍坊](https://www.jobwinglobal.com/#recruitment/chinese/regional/潍坊)等城市，也可在「更多筛选」选择城市。原有企业的岗位仍可在全部来源中查看。

每条记录保留雇主名称、公开职位编号、工作地点和详情链接。公开平台的城市来自职位标注或按城市代码筛选的列表。没有更新时间时保持空白，已知截止时间的岗位在加载时按时间过滤。各地招聘使用单独的快照，访客点击「查看岗位」不会向外部平台发送请求。投递状态以原始页面为准。

维护时使用 Node 22 以上版本、Python 3 和 curl，在项目根目录运行以下命令。临时目录内的源数据不随网站发布。`ncss-cities.json` 按行政区划代码列出城市、省份、是否额外查询企业列表及普通列表页数。去掉 `--refresh` 可重用已完成的本地采集。

```sh
jobs_dir=$(mktemp -d)
node feeds/regional.mjs employers "$jobs_dir/employers.json"
python3 feeds/regionalLocal.py "$jobs_dir/local.json"
python3 feeds/ncss.py "$jobs_dir/cache" "$jobs_dir/ncss.json" --refresh
node feeds/regional.mjs pack "$jobs_dir/regional.json" "$jobs_dir/employers.json" "$jobs_dir/local.json" "$jobs_dir/ncss.json"
```

打包先读取已有企业职位，优先保留企业直投链接，按链接和雇主、职位、城市组合去重。核对来源数量、抽样详情页与投递入口后，将 `$jobs_dir/regional.json` 复制到 `data/regional.json`。遇到平台不可用或渠道数量异常，请保留上次快照。完成后重新构建并运行 `node tests/regional.cjs`。

### 企业直达链接与快照

- [阿里巴巴](https://www.jobwinglobal.com/#recruitment/chinese/alibaba) 使用集团社会招聘公开表单。搜索会话临时创建，访客的账号和搜索内容不会发送至招聘网站。
- [字节跳动](https://www.jobwinglobal.com/#recruitment/chinese/bytedance) 合并 Seed 公开招聘目录和部分已核验的校招、社招岗位。Seed 国内与海外目录可在页面刷新。
- [华为国内](https://www.jobwinglobal.com/#recruitment/chinese/huaweicn) 包含华为国内社招及校园招聘的部分职位，欧洲研发中心的职位仍可在招聘站点中查看。

人工核对的条目标记为 `snapshotOnly`。在 `data/companies.json` 中按官方职位编号维护，并在重新核对时更新该组的 `asOf`。日常联网刷新会跳过这些来源，保留原采集时间。岗位状态以官网为准。

### 国企和公务员

[国企](https://www.jobwinglobal.com/#recruitment/chinese/state)在地图中可按[央企及所属企业](https://www.jobwinglobal.com/#recruitment/chinese/central)与[地方国企](https://www.jobwinglobal.com/#recruitment/chinese/local)筛选。类别按已核实的集团招聘渠道标注，覆盖部分单位。央企校招来源为智联招聘企业专区，具体用人单位以岗位页为准。[央企名录](https://wap.sasac.gov.cn/n2588045/n27271785/n27271792/c14159097/content.html)可用于复核所属集团。

央企专区支持页面刷新。地方国企目录需逐条读取详情，维护者运行 `node feeds/update.mjs gdhjobs gdhcampus bgigjobs bgigcampus zjseaport behcjobs` 更新后重新发布。企业职位第六列保留招聘单位，可选第七列为带时区的截止时间。没有公布期限的岗位以招聘方是否仍接受申请为准。

[公务员招录](https://www.jobwinglobal.com/#recruitment/civil)按批次查阅，独立于企业地图和可申请职位统计。每批的公告、表格来源和报名时间见 `data/civil/index.json`。国考简章来自转载页，报考信息以主管部门公告为准。广东部分表格合并列示公务员及参公岗位。香港特区按各职位独立公告显示期限，未公布的人数留空。

使用 `python3 feeds/civil.py metadata.json rows.json` 导入新批次。批次元数据参照现有 index.json 中的字段，行数据参照 feeds/civil.py 的 FIELDS。国考原始 XLS 需要 xlrd，省考表格需按当地原表转换为 JSON。构建时核对摘要、职位数和计划人数。单文件预览内嵌压缩表，Netlify 版按选中的批次加载，搜索和筛选都在浏览器内完成。

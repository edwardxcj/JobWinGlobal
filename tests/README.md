# 可选回归测试

网站的使用者无需运行这些测试。开发验证使用 Node.js 24、jsdom 16.7.0 和 @napi-rs/canvas。先从项目根目录运行 python3 build.py，再运行以下命令。

    node tests/integration.cjs
    node tests/tool-test-dom.cjs
    node tests/docx.cjs
    node tests/resume-signals.mjs
    node tests/resume-checks.mjs
    node tests/resume-polish.mjs
    node tests/resume-translate.mjs
    node tests/resume-engine.mjs
    node tests/resume-word.mjs
    node tests/resume-import.mjs
    node tests/resume-gpt.mjs
    node tests/resume-layout.mjs
    node tests/resume-pdf.mjs
    node tests/pdf.mjs
    node tests/live.mjs
    node tests/live-ui.cjs
    node tests/companies.mjs
    node tests/company-routes.cjs
    node tests/public-jobs.cjs
    node tests/regional.cjs
    node tests/countries.mjs
    node tests/atlas-ui.cjs
    node tests/geolocate.mjs
    node tests/nearby.mjs
    node tests/intl-cities.mjs
    node tests/city-coverage.mjs
    node tests/location-ui.cjs
    node tests/applications.cjs

运行 `python3 netlify_build.py` 后执行 `node tests/resume-center.cjs`，使用模拟账号测试多版本保存、旧草稿兼容、导入、下载、访客暂存和冲突处理。可追加正式站 HTML 文件路径以测试实际发布版本。

运行 `node tests/account-header.cjs` 检查正式构建中访客及已登录状态的导航、登录注册切换、找回密码入口、密码显隐与进度访问。可追加已下载的 HTML 路径。账号数据使用本地模拟接口，测试不会发送邮件。

定位测试仅使用模拟坐标，覆盖国家边界、沿海地带、相邻城市、定位权限、延迟回调和城市职位分页。运行 `python3 netlify_build.py` 后，可用 `node tests/location-ui.cjs dist/index.html` 检查正式构建。

测试覆盖两套题库、练习、学习记录、简历草稿和岗位匹配、DOCX 解压与正文提取、投递回执工作簿只读解析与链接检查、PDF 文本提取、职位来源与筛选、全量显示、分页收藏、添加与编辑申请、手动补录、敏感链接校验、CSV 导出、删除确认，以及部分来源失败和断网回退。地图交互测试使用内置的公开职位快照，其余测试使用合成文档和模拟响应，不使用真实简历。语音测试仅检查接口行为。

## 浏览器验收

1. 用当前浏览器打开 preview.html。进入简历准备，用不包含本人信息的中英文 PDF 和含表格 DOCX 测试。核对原文、分栏顺序、岗位和技能。纯扫描件、加密文件应给出可读提示，失败时应保留先前输入。
2. 打开全球职位地图，检查默认站点总数与构建输出一致。分别从国家区域和右侧搜索选择澳大利亚、新加坡，核对预览、下方列表与全部分页的导出结果。选择中国企业和外企与国际，分别确认默认选中该方向全部企业。点击「刷新实时职位」查看成功的来源数、更新时间、工作地点和招聘方链接。变更城市与关键词，不应再次自动发起查询。
3. 切换网络离线后再次点击刷新。检查失败提示和官网入口，再点「查看失败站点的快照」恢复。题库与本地文件解析应继续可用。手机宽度下确认表单不溢出。
4. 不填条件查询全部职位，筛选一家公司并记录申请。切到「我的申请」编辑进度，返回「可申请职位」确认筛选条件、位置对应的进度和结果仍在。用虚构测试信息补录一条记录，选择进度筛选后导出 CSV，确认导出包含全部记录。删除合成记录后刷新核对。


运行 `node tests/resume-assistant.cjs` 检查构建后的智能工具、原文保护、访客与账号保存边界。可传入下载的正式版 HTML。测试使用模拟的语言模型和免下载词表。真实模型可用 `node tests/resume-engine.mjs <模型目录>` 离线验证，目录需含清单中八个原名文件。生产构建运行 `python3 netlify_build.py --language-packs`，也可设置环境变量 `JOBWIN_MODEL_DIR` 读取同一目录。

在正式站构建后运行 `node tests/resume-flow.cjs`，也可传入已发布 HTML 的本地文件路径。覆盖文件上传、分段预览、勾选与归类、原文保留范围、撤销、岗位匹配和单次发送确认。所有账号和模型请求都在进程内模拟。结构化解析另有 24 个中英文 PDF 和 Word 往返样本，运行 `node tests/resume-import.mjs` 验证。

## 岗位定制、版本与识别

在项目根目录运行 python3 netlify_build.py --language-packs，然后执行以下测试。Node 24 需要能加载 jsdom 与 @napi-rs/canvas。测试使用合成简历、隔离账号和模拟请求，OCR 测试直接运行构建后的本地识别引擎。

    node tests/language.cjs
    node tests/resume-jobs.cjs
    node tests/resume-impact.cjs
    node tests/resume-phrasing.mjs
    node tests/resume-relevance.mjs
    node tests/resume-tailor.mjs
    node tests/job-description.mjs
    node tests/resume-plan.mjs
    node tests/resume-style.mjs
    node tests/resume-mock.mjs
    node tests/ocr.mjs

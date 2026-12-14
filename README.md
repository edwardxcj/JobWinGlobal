# JobWin 职得

按国家浏览全球职位、跟进求职申请、解析简历并练习面试。

## Netlify 正式站

运行 `python3 netlify_build.py` 构建与正式站一致的前端。必须部署 Netlify Functions 和 dist。仅上传 dist 无法登录。账号接口通过 netlify/functions/account.mjs 调用原 Sites 服务，继续共用 D1 和邮件配置。保留原 Sites 服务和平台域名。不同域名需分别登录。运行 `node tests/netlify.mjs` 验证代理与现有账号接口兼容性。

## 本地开发

运行 `python3 build.py` 生成 preview.html。离线功能参见 [本地使用说明](LOCAL.md)。本机多用户版需另行运行 `python3 accounts/package.py` 和 `python3 accounts/server.py`，详见 [账号说明](accounts/README.md)。不要将本机数据库发布到公网。

回归测试见 [测试说明](tests/README.md)。底图来源和授权见 vendor/world，PDF.js 及字体授权见 vendor/pdfjs。

## 正式版

[JobWin 正式站](https://www.jobwinglobal.com/) 运行在 ChatGPT Sites，访客可浏览，使用独立用户名或邮箱作为账号名和密码登录。我的进度需要登录。在 Resend 验证 jobwinglobal.com 后，将仅限发信的 RESEND_API_KEY 配置为正式站密钥。在我的进度验证邮箱后，登录框可通过邮箱验证码重置密码。验证码有效期 10 分钟，最多尝试 5 次，重置成功撤销旧会话。未配置发信服务时隐藏邮件入口。旧平台记录保留，不自动合并。会话有效期七天。运行 `python3 production/build.py` 生成 production/worker/index.js。服务端接口位于 production/handler.js，D1 数据库绑定名为 DB，建表语句位于 production/drizzle。仓库不包含用户数据、托管凭据或站点标识。

正式站发布需要在已有 Sites 项目中使用相应的托管配置和授权，保留原有身份服务及数据库。向 GitHub 提交不会自动更新正式站。Netlify 构建只发布访问测试版，请勿直接覆盖生产域名。

## 职位译名和腾讯招聘

英文职衔保留原文。data/titles.json 使用本地 Argos Translate 英中 1.9（OPUS-MT，Jörg Tiedemann 与 Santhosh Thottingal，CC BY 4.0）辅助生成，经术语表与人工修订；新职位优先复用已知译名及 modules/titles.js 术语。公司、产品、团队专名可能保留原文。腾讯职位来自 https://careers.tencent.com/ 公开招聘目录，保留字符串编号，排除非标准投递链接。快照日期 2026-12-14。

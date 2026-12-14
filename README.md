# JobWin 职得

按国家浏览全球职位、跟进求职申请、解析简历并练习面试。

## Netlify 访问测试版

运行 `python3 netlify_build.py` 生成 dist。Netlify 的构建命令和发布目录见 netlify.toml。主页内置公开职位快照，PDF 组件按需加载。手动刷新职位会请求 Greenhouse。测试版不依赖 OpenAI 认证，记录保存在当前浏览器，共用设备请勿录入私人数据。尚未接入云端邮箱登录和账号同步。

## 本地开发

运行 `python3 build.py` 生成 preview.html。离线功能参见 [本地使用说明](LOCAL.md)。本机多用户版需另行运行 `python3 accounts/package.py` 和 `python3 accounts/server.py`，详见 [账号说明](accounts/README.md)。不要将本机数据库发布到公网。

回归测试见 [测试说明](tests/README.md)。底图来源和授权见 vendor/world，PDF.js 及字体授权见 vendor/pdfjs。

## 正式版

[JobWin 正式站](https://www.jobwinglobal.com/) 运行在 ChatGPT Sites，访客可浏览，使用独立用户名或邮箱作为账号名和密码登录。邮箱仅作账号名。注册或旧账号首次密码登录时显示一次性恢复码。登录时可勾选重新生成。重置密码会撤销所有旧会话并更换恢复码。密码与恢复码都遗失时无法自助恢复。旧平台记录保留，不自动合并。会话有效期七天。运行 `python3 production/build.py` 生成 production/worker/index.js。服务端接口位于 production/handler.js，D1 数据库绑定名为 DB，建表语句位于 production/drizzle。仓库不包含用户数据、托管凭据或站点标识。

正式站发布需要在已有 Sites 项目中使用相应的托管配置和授权，保留原有身份服务及数据库。向 GitHub 提交不会自动更新正式站。Netlify 构建只发布访问测试版，请勿直接覆盖生产域名。

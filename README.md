# JobWin 职得

按国家浏览全球职位、跟进求职申请、解析简历并练习面试。

## Netlify 访问测试版

运行 `python3 netlify_build.py` 生成 dist。Netlify 的构建命令和发布目录见 netlify.toml。主页内置公开职位快照，PDF 组件按需加载。手动刷新职位会请求 Greenhouse。测试版不依赖 OpenAI 认证，记录保存在当前浏览器，共用设备请勿录入私人数据。尚未接入云端邮箱登录和账号同步。

## 本地开发

运行 `python3 build.py` 生成 preview.html。离线功能参见 [本地使用说明](LOCAL.md)。本机多用户版需另行运行 `python3 accounts/package.py` 和 `python3 accounts/server.py`，详见 [账号说明](accounts/README.md)。不要将本机数据库发布到公网。

回归测试见 [测试说明](tests/README.md)。底图来源和授权见 vendor/world，PDF.js 及字体授权见 vendor/pdfjs。

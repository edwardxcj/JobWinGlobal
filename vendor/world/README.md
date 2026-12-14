# 世界职位地图底图

Made with Natural Earth.

- 边界来自 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 公共领域地图资料，由 [World Atlas 2.0.2](https://github.com/topojson/world-atlas) 提供 TopoJSON，许可见本目录 LICENSE。
- 以 [1:50m 国家和地区边界](https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json) 为主，用 [1:10m 边界](https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-10m.json) 补充直布罗陀、图瓦卢、布韦岛和美国本土外小岛屿。部分海外领地从原始多边形中按所在地区拆出。底图省略南极洲，含 249 个国家或地区代码。
- 生成步骤使用 topojson-client 3.1.0 和 D3 7.9.0。采用 Natural Earth I 投影，中央经线东经 11.5°，比例 185，平移量为 (494, 279)。共用边界适度简化后预先转成 1000 × 490 坐标系中的 SVG 路径。网页不加载外部地图服务。
- data/world.json 的每个对象包含两位代码 id、路径 d 和标签参考点 x、y。代码使用 ISO 3166-1 alpha-2 及常用扩展 XK。标签参考点只用于定位国家或地区，不代表职位的实际办公地点。
- 国界和海岸线仅用于职位筛选示意，部分细小岛屿和边界有简化。具体工作地和申请资格以招聘方公布的信息为准。

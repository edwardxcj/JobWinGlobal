# 世界职位地图底图

Made with Natural Earth.

- 边界来自 [Natural Earth](https://www.naturalearthdata.com/about/terms-of-use/) 公共领域地图资料，由 [World Atlas 2.0.2](https://github.com/topojson/world-atlas) 提供 TopoJSON，许可见本目录 LICENSE。
- 以 [1:50m 国家和地区边界](https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-50m.json) 为主，用 [1:10m 边界](https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-10m.json) 补充直布罗陀、图瓦卢、布韦岛和美国本土外小岛屿。部分海外领地从原始多边形中按所在地区拆出。底图省略南极洲，含 249 个国家或地区代码。
- 生成步骤使用 topojson-client 3.1.0 和 D3 7.9.0。采用 Natural Earth I 投影，中央经线东经 11.5°，比例 185，平移量为 (494, 279)。共用边界适度简化后预先转成 1000 × 490 坐标系中的 SVG 路径。网页不加载外部地图服务。
- data/world.json 的每个对象包含两位代码 id、路径 d 和标签参考点 x、y。代码使用 ISO 3166-1 alpha-2 及常用扩展 XK。标签参考点只用于定位国家或地区，不代表职位的实际办公地点。
- 国界和海岸线仅用于职位筛选示意，部分细小岛屿和边界有简化。具体工作地和申请资格以招聘方公布的信息为准。

## 本地定位

- `modules/geolocate.js` 按同一投影计算点与边界的位置关系。珠江口、新加坡和摩纳哥周边补充了 World Atlas 2.0.2 的 1:10m 局部轮廓。设备报告的位置误差超过 25 公里或无法区分相邻地区时不自动选择。海岸和岛屿的简化边界可能造成偏差。

### 大陆城市和地区

- `modules/mainland.js` 以 [AreaCity 2025.251231.260403](https://github.com/xiangyuecn/AreaCity-JsSpider-StatsGov/releases/tag/2025.251231.260403) 的名称和三级行政区域坐标为基础。作者 xiangyuecn，许可见 [AreaCity-LICENSE](AreaCity-LICENSE)。仅用于本机匹配职位，不绘制行政区划图。
- 合并重庆城区和郊县，保留地级市、自治州、盟以及部分省直管县市等。招聘方单列的雄安新区按[雄县、容城和安新三县](https://www.xiongan.gov.cn/2023-02/27/c_129769131.htm)近似匹配，周边部分区域可能存在偏差。共 370 个筛选区域。
- 重建时安装 Shapely 2.0.7、eviltransform 0.1.1，运行 `python3 vendor/world/build_mainland.py ok_data_level3.csv ok_geo.csv`。生成脚本将 GCJ-02 坐标近似转换为 WGS84，略去细小岛屿，按 0.003 度简化并保留三位小数，使用差分编码。设备位置误差超过 5 公里或误差范围加 450 米简化余量无法排除相邻城市时，保留国家或地区结果。
- `modules/cityNames.js` 处理多地招聘、部分区县别名和中英文地名。拼音重名时参考省份，未注明省份的 Suzhou 和 Fuzhou 沿用苏州和福州。请核对招聘方标注的工作地点。

### 其他城市和地区

- `modules/nearby.js` 与 `modules/intlCities.js` 共 430 个城市参考点。425 个来自 [Natural Earth Populated Places 1:10m 5.1.2](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/) 公共领域数据。其余来自 Wikidata（CC0）的 [Guildford](https://www.wikidata.org/wiki/Q213465)、[Santa Clara](https://www.wikidata.org/wiki/Q159260)、[Mountain View](https://www.wikidata.org/wiki/Q486860)、[Sunnyvale](https://www.wikidata.org/wiki/Q208459) 和 [Cupertino](https://www.wikidata.org/wiki/Q189471)。
- 在已识别的国家或地区内匹配附近城市。设备报告误差不超过 5 公里，城市中心距离加误差一般不超过 30 公里，部分相邻城市使用更小的范围。两座候选城市距离过于接近时仅应用地区筛选。香港、澳门和新加坡直接使用地区结果。市内职位按招聘方标注的地名筛选，按更新时间排列。

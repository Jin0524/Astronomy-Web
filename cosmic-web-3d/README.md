# 宇宙网 · 十亿光年

一个以银河系为中心、可以逐级放大的三维宇宙可视化程序：

**宇宙网（半径 10 亿光年） → 银河系（约 10 万光年） → 太阳系（约 60 AU，真实距离与半径比例）**

纯前端、单页、离线运行，不需要安装依赖；行星档案中的真实照片需要联网，离线时会自动回退为本地渲染图。

![宇宙网](preview.png)

![银河系](preview-galaxy.png)

![室女座超星系团](preview-virgo.png)

![本星系群](preview-localgroup.png)

![太阳系](preview-solar.png)

![行星档案](preview-planet.png)

![太阳档案](preview-sun.png)

![木星与卫星](preview-jupiter.png)

![天王星环与卫星](preview-uranus.png)

![月球卫星档案](preview-moon.png)

![木卫一火山卫星档案](preview-io.png)

![土卫二虎纹](preview-enceladus.png)

![土卫八双色表面](preview-iapetus.png)

![真实比例卫星系统](preview-moon-system.png)

![银心黑洞档案](preview-blackhole.png)

![图片灯箱](preview-lightbox.png)

## 运行

直接双击 **`index.html`**，用 Chrome / Edge / Firefox / Safari（建议开启硬件加速）打开。

- 不需要本地服务器，`file://` 直接可用。
- 所有脚本、数据、样式都在本目录中，无 CDN 依赖。

## 五层场景

### 1. 宇宙网
以银河系为原点，半径 10 亿光年。46 个超星系团、空洞、纤维与星系壁，叠加 2,437 个 2MRS 样本星系。

- **点击“进入室女座超星系团”** 或点击 **“室女座超星系团”标签** → 飞入室女座超星系团，再点击本星系群进入本星系群。
- 宇宙网中不再显示“银河系”标签与中心标记；入口改为室女座超星系团。
- 点击结构标签可飞抵并查看说明。
- 可调视界半径、亮度、点径、参考网格、2MRS 图层。

### 2. 室女座超星系团
约 1.1 亿光年尺度的示意性超星系团模型：室女座星系团、本星系群、M81 群、半人马座 A 群、天炉座星系团等主要成员，以及纤维状桥连和弥散星系场。

- 室女座星系团位于中心，本星系群位于外围（约 54 Mly）。
- 点击“本星系群”或“进入本星系群” → 进入本星系群。
- 缩小到视野足够大时返回宇宙网。
- 星系群位置与形状为示意性分布，不是逐星系巡天图。

### 3. 本星系群
约 1000 万光年尺度的本星系群模型：银河系、仙女座星系、三角座星系，以及大麦哲伦云、小麦哲伦云、M32、M110 等卫星星系。

- 银河系为四臂棒旋，带核球、棒、旋臂 HII 区与银晕；仙女座为二臂大螺旋，三角座为絮状螺旋。
- 银河系与仙女座星系相距约 250 万光年。
- 点击“银河系”标签或“进入银河系” → 进入银河系模型。
- 星系盘尺寸为便于观察做了放大，中心距按 Mly 比例。
- 缩小到视野足够大时返回室女座超星系团。

### 4. 银河系
约 15 万颗示意恒星组成的棒旋星系模型：两条主旋臂 + 两条次级旋臂、棒状核球、暗尘埃带、薄/厚盘、银晕、球状星团、HII 恒星形成区，以及太阳在猎户臂上的位置。

- **双击太阳位置**（金色标签）或点击“进入太阳系” → 飞入太阳系。
- 可旋转、缩放、平移，点击旋臂/银心标签查看说明。
- 太阳位置按真实银心距约 8.2 kpc 放置；旋臂与恒星分布为示意性模型。
- 银心有人马座 A* 黑洞模型：湍流吸积盘、多普勒增亮、光子环、外晕与黑色事件视界；点击“银心”标签进入黑洞档案，右侧显示 EHT / Chandra / Hubble 照片和参数。
- 缩小到视野足够大时，会自动进入本星系群。

### 5. 太阳系
太阳、八大行星、月球、小行星带、柯伊伯带与土星环，全部按**真实 AU 距离与真实行星半径**构建。

- 初始视野约 190 AU：海王星轨道以内只占画面一小块，行星本身几乎不可见，是一群极小的光点——这是真实比例带来的尺度感。
- 滚轮**朝光标方向**放大；接近某颗天体时自动打开它的右侧档案，也可直接点击标签。
- 行星使用 **真实行星纹理（1024×512，来自 Solar System Scope 2K 源图）** 的 UV 球体；地球额外有独立云层，土星环按真实半径比例，天王星加入细环。
- 轨道使用真实偏心率、近似轨道倾角与真实相对公转周期；自转方向、轴倾角按真实参数，自转速度按真实相对周期缩放。
- 聚焦行星时显示主要卫星：月球、火卫一/二、伽利略四卫、土卫二/五/六/八、天卫五/一/二/三/四、海卫八/一；卫星轨道半径与卫星半径均按真实比例，默认特写只显示较近卫星，可点“查看真实比例卫星系统”或滚轮缩小查看完整系统。
- 点击行星特写中的卫星球、卫星标签或“主要卫星”名单 → 卫星移到画面左侧并放大，右侧打开独立卫星档案：真实照片、图片集、直径、质量、母星、轨道半径、公转周期、温度和类型。
- 卫星标签可点击；行星档案里的“卫星标签：开/关”按钮或控制面板的“卫星标签”开关可隐藏/显示这些小标签，避免遮住卫星本体。
- 月球使用真实全球纹理；其他卫星使用高分辨率程序纹理（按火山/冰壳/撞击坑/雾霾类型生成），照片为真实天文影像。
- 木星四大卫星细节增强：木卫一火山口/熔岩/硫磺平原，木卫二冰壳线纹/混沌地形，木卫三暗区/沟槽/极区霜，木卫四撞击坑/瓦尔哈拉多环盆地；档案新增“著名地貌”列表。
- 土星主要卫星细节增强：土卫二南极虎纹/冰火山，土卫五撞击坑/明亮条纹，土卫六极区甲烷湖/赤道沙丘/橙色雾霾，土卫八双色表面/赤道山脊；同样提供著名地貌列表。
- 卫星球面加入程序法线贴图/凹凸光照，撞击坑、虎纹、沟槽和山脊在特写中有实际明暗起伏。
- 太阳使用真实 SDO 表面纹理、自发光、边缘变暗与双层日冕；也有同样的档案、图片集和灯箱。
- 档案中的特写让相机距离与天体尺寸**同步放大**，保持同一视角比例，只是解决超小尺度下的浮点精度问题。
- 档案包含真实 NASA / ESA / JPL 天文照片、直径、质量、轨道周期、自转周期、卫星数、主要卫星名单、表面温度与简介。
- “图片集”提供 6 张图：主照片、全球纹理图、4 张实拍照片；点击任意缩略图或主照片可打开全屏灯箱。
- 可通过档案底部按钮切换太阳 + 八颗行星；点“返回太阳系”恢复真实比例轨道视图。
- 标签字号固定；放大后若目标移出屏幕，标签会贴到屏幕边缘，不会跟着星球飞出画面。
- 相机距离超过约 240 AU 时自动进入银河系；银河系缩小进入本星系群，本星系群缩小进入室女座超星系团，再返回宇宙网。
- 3D 纹理为真实行星影像，照片为真实天文影像；行星大小、轨道距离、卫星轨道半径与卫星半径均为真实比例；卫星特写是放大展示，场景时间尺度经过压缩。

## 操作

| 操作 | 效果 |
| --- | --- |
| 拖动 | 旋转视角 |
| 滚轮 / 双指捏合 | 缩放；缩小超过阈值自动切换到上一级 |
| 右键拖动 / Shift + 拖动 | 平移 |
| 点击本星系群 / 银河系 / 太阳位置 | 进入下一层 |
| 点击结构标签 | 查看说明；部分标签双击进入下一层 |
| 点击行星 / 行星标签 | 打开行星档案，放大行星 |
| 顶部面包屑 / 返回按钮 | 在宇宙网、银河系、太阳系之间切换 |
| `R` | 重置当前层级视角 / 退出行星档案 |
| `Space` | 暂停 / 继续自动旋转（宇宙网） |
| `Esc` | 关闭弹窗 / 行星档案 / 信息卡 |

手机端右下角圆形按钮打开控制面板；顶部“宇宙网”返回上一级。

## 数据来源

| 数据 | 用途 | 来源 |
| --- | --- | --- |
| 2MASS Redshift Survey (2MRS) | 宇宙网中 2,437 个星系的实测位置（橙色点） | Huchra et al. 2012, ApJS 199, 26；[VizieR J/ApJS/199/26](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/ApJS/199/26) |
| 2MASS Galaxy Group Catalog | 校准星系群与超星系团尺度 | Tully 2015, AJ 149, 171；[VizieR J/AJ/149/171](https://vizier.cds.unistra.fr/viz-bin/VizieR?-source=J/AJ/149/171) |
| 近邻超星系团目录 | 46 个超星系团的赤经、赤纬、距离、尺度 | [A List of the Nearest Superclusters](https://astro.dur.ac.uk/~tt/Lectures/Galaxies/LocalGroup/Back/supercls.html)，Atlas of the Universe / Durham University；基于 Abell–ACO 汇编（Struble & Rood 1999；Fairall 1998） |
| 拉尼亚凯亚 | 结构定义与说明 | Tully et al. 2014, Nature 513, 71 |
| 银河系结构 | 棒旋星系、两条主旋臂 + 两条次级旋臂、太阳银心距 | 天文教科书常用参数（约 8.2 kpc）；旋臂、尘埃、HII 区为示意性模型 |
| 室女座超星系团 | 主要星系群/团位置与超星系团尺度 | 室女座星系团 ~16 Mpc、本星系群 ~54 Mly；群内分布为示意性模型 |
| 本星系群 | 银河系、仙女座、三角座与卫星星系 | 银河—仙女座约 2.5 Mly；星系盘尺寸为便于观察放大 |
| 太阳系参数 | 行星轨道半径、行星半径、偏心率、倾角、自转与类型 | [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/) 常用值 |
| 主要卫星 | 卫星半径、轨道半径与周期 | NASA 行星卫星参数；3D 中按真实母星半径比例显示 |
| 月球纹理 | 1024×512 全球纹理 | [Solar System Scope Textures](https://www.solarsystemscope.com/textures/)（NASA 影像） |
| 卫星照片 | 18 颗主要卫星的实拍图片集 | NASA / ESA / JPL / Voyager / Cassini / Galileo / Apollo，经 Wikimedia Commons |
| 银心黑洞照片 | 人马座 A* 的 EHT / Chandra / Hubble 影像 | Event Horizon Telescope、NASA/CXC、NASA/ESA/STScI，经 Wikimedia Commons |
| 太阳系比例 | 轨道距离与半径按 AU 真实比例 | 1 AU = 149,597,870.7 km；行星半径使用 NASA 平均值 |
| 行星照片 | 行星档案与图片集中的真实天文影像 | NASA / ESA / JPL / Wikimedia Commons；通过 `Special:FilePath` 在线加载，离线时回退为本地纹理渲染图 |
| 太阳照片 | 太阳档案与图片集 | NASA / SDO / AIA / Wikimedia Commons；同一套在线加载与离线回退 |
| 行星纹理 | 3D 球体表面（1024×512） | [Solar System Scope Textures](https://www.solarsystemscope.com/textures/)，CC BY 4.0，基于 NASA 影像；已内嵌为 `textures.js` / `sun_texture.js` |

## 重要说明：哪些是“实测”，哪些是“示意”

- **真实数据锚点**：46 个超星系团的位置、距离和尺度；2,437 个 2MRS 星系位置；太阳距银心约 8.2 kpc；行星轨道半径（AU）；行星照片为真实天文影像。
- **示意性重建**：宇宙网中约 20 万个星系点、银河系中约 15 万颗恒星，是程序生成的示意模型，**不是逐天体观测图**；太阳系的行星轨道距离与半径使用真实 AU 比例，自转速度是视觉效果。
- 宇宙网距离采用哈勃流近似（H0 = 70 km/s/Mpc），未作本动速度改正。
- 银河系是独立示意模型；太阳系使用真实距离/大小比例，因此总览时行星接近亚像素级光点。

## 文件结构

```
cosmic-web-3d/
├── index.html          # 页面结构、四层场景的 UI
├── styles.css          # 深色天文台风格、标签、转场动画
├── app.js              # 宇宙网：星系生成、WebGL 渲染、相机与交互
├── detail.js           # 室女座 / 本星系群 / 银河系 / 太阳系：独立场景、相机、标签与转场 API
├── data.js             # 超星系团 / 空洞 / 2MRS 样本数据
├── textures.js         # 8 颗行星 + 地球云层的 2K 纹理（data URI，离线可用）
├── sun_texture.js      # 太阳 SDO 表面纹理（data URI）
├── moon_texture.js     # 月球真实全球纹理（data URI）
├── moon_gallery.js     # 18 颗主要卫星的实拍图片集
├── blackhole_gallery.js # 人马座 A* 的 EHT / Chandra / Hubble 图片
├── gallery.js          # 8 颗行星 + 太阳的实拍照片集合（Wikimedia Commons API 生成）
├── build_data.py       # 从原始样本重建 data.js
├── 2mrs_sample.txt     # 2MRS 样本原始文本（前 100 KB）
├── preview.png         # 宇宙网预览
├── preview-galaxy.png  # 银河系预览
├── preview-virgo.png   # 室女座超星系团预览
├── preview-localgroup.png # 本星系群预览
├── preview-solar.png   # 太阳系预览
├── preview-planet.png  # 行星档案预览
├── preview-jupiter.png # 木星与伽利略卫星预览
├── preview-uranus.png  # 天王星环与卫星预览
├── preview-moon.png    # 卫星档案预览
├── preview-io.png      # 木卫一火山卫星档案预览
├── preview-enceladus.png # 土卫二虎纹预览
├── preview-iapetus.png # 土卫八双色表面预览
├── preview-moon-system.png # 真实比例卫星系统预览
├── preview-blackhole.png # 银心黑洞档案预览
├── preview-sun.png     # 太阳档案预览
├── preview-lightbox.png # 图片灯箱预览
├── preview-mobile.png  # 手机端预览
└── README.md
```

## 技术

- 原生 WebGL 1.0，无 Three.js 等外部库。
- 宇宙网约 20 万点、银河系约 15 万点，均由 GPU 点精灵绘制，加性混合形成光晕。
- 银河系与太阳系使用独立 WebGL 场景；进入/返回通过全屏 warp 转场与缩放动画衔接。
- 标签为 DOM 叠加层，按屏幕投影、优先级和碰撞检测排布。
- 点云使用固定随机种子，每次打开形状一致。
- 行星按简化圆轨道缓慢公转；土星环随行星移动。
- 太阳使用自发光球体、双层日冕 sprite 与真实 SDO 表面纹理；行星档案使用 1024×512 真实纹理、UV 球面、深度遮挡、土星环网格与地球云层；图片集走 `<img>` 在线加载，失败时回退到本地渲染肖像；灯箱支持键盘方向键与 Esc。
- 纹理与图片集数据分别内嵌在 `textures.js`、`sun_texture.js`、`gallery.js`，页面本身仍是零依赖单页。

## 快捷调试参数

- `index.html?detail=virgo` / `?detail=localgroup` / `?detail=galaxy` / `?detail=solar`：直接打开对应层级。
- `index.html?enter=1`：自动播放进入室女座超星系团的转场和相机俯冲动画。
- `index.html?detail=solar&planet=earth`：直接打开地球档案（也支持 sun / jupiter / saturn / mars 等）。
- `index.html?detail=solar&moon=moon` / `?detail=solar&moon=io`：直接打开月球 / 木卫一卫星档案。
- `index.html?detail=solar&planet=earth&lightbox=1`：自动打开图片灯箱（测试用）。
- `index.html?detail=galaxy&dpanel=1`：直接打开银河系并展开控制面板（手机端调试用）。
- `index.html?detail=galaxy&bh=1`：直接打开银心黑洞档案。

## 许可与致谢

代码可自由用于学习、教学与科普展示。数据版权归各原始巡天 / 目录团队所有，使用时请按对应目录要求引用。超星系团表来自 Atlas of the Universe / Durham University 的公开教学资料；2MRS 样本来自 NANOGrav 公开的 2MRS 星系目录仓库。

> 这是一套科普级可视化模型，不适合用于精密宇宙学测量。

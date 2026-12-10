# PROJECT_STATE

> 新会话的“交接单”。最后更新：2026-12-09 11:20
> 项目路径：`C:\Users\zhanrongsheng\Documents\deepseek-harness\default-workspace\cosmic-web-3d`

## 新会话开场白（直接复制）

```text
项目：C:\Users\zhanrongsheng\Documents\deepseek-harness\default-workspace\cosmic-web-3d

先读 PROJECT_STATE.md 和 AGENTS.md；需要背景时再读 PROJECT_NOTES.md 的“约定 / 当前问题 / 文件结构”。
不要全量读取 app.js、detail.js、data.js；先用 grep 定位，再 read 相关片段。

本次只做：【一个具体任务】
验收标准：【可观察的结果】
完成后更新 PROJECT_STATE.md 和 CHANGELOG.md，并给出验证结果。
```

## 一句话现状

五级离线 3D 程序已可运行：

**宇宙网（10 亿光年） → 室女座超星系团（约 1.1 亿光年） → 本星系群（约 1000 万光年） → 银河系（约 10 万光年） → 太阳系（约 60 AU，真实距离/半径比例）**

入口：`index.html`。主体可离线打开；行星档案中的真实照片需联网，离线自动回退本地渲染图。

## 当前可用功能

- 宇宙网：约 20.6 万生成星系 + 2,437 个 2MRS 实测点 + 46 个超星系团锚点；密度配色、标签、2–10 亿光年视界、网格、自动旋转、2MRS 开关；已移除“银河系”标签/中心标记，点击“室女座超星系团”标签进入下一级。
- 室女座超星系团：约 1.1 亿光年尺度；室女座星系团、本星系群、M81 群、半人马座 A 群、天炉座星系团等主要成员，纤维桥连与弥散场；点击本星系群进入本星系群。
- 本星系群：银河系、仙女座星系、三角座星系，以及大麦哲伦云、小麦哲伦云、M32、M110 等卫星星系；银河—仙女座约 2.5 Mly；点击银河系进入。三个主星系使用螺旋臂/核球/棒/HII 区/银晕点云，包含轻微尘埃带，盘面为示意放大。
- 银河系：约 15 万示意恒星；两条主旋臂 + 两条次级旋臂、棒状核球、暗尘埃带、薄/厚盘、银晕、HII 区；太阳在 8.2 kpc；标签与信息卡。
- 银心黑洞：人马座 A* 的吸积盘/光子环/事件视界模型；点击“银心”标签进入黑洞档案，右侧为 EHT / Chandra / Hubble 实拍图和参数。
- 银心黑洞视觉增强：程序湍流吸积盘、近似多普勒增亮、动态热点、光子环与外晕；档案补充阴影直径、吸积率、喷流状态。
- 太阳系：太阳、8 颗行星、主要卫星、小行星带、柯伊伯带、土星环与天王星细环；轨道距离/半径按真实 AU 比例，轨道使用真实偏心率、近似倾角与相对周期，自转按真实方向/周期比例；太阳带真实 SDO 纹理、自发光与日冕，行星为真实纹理 UV 球体（地球带云层）。
- 行星特写：显示主要卫星球体和轨道线，卫星轨道半径/半径均按真实比例；默认只显示较近卫星，可点“查看真实比例卫星系统”缩放查看完整系统；卫星标签可点击，行星档案“卫星标签：开/关”按钮或控制面板开关可隐藏/显示小标签；档案列出主要卫星名单；天王星显示细环。
- 结构标签/卫星标签隐藏后保留不可见点击区域，原位置双击仍可进入；所有标签与天体进入统一为双击，单击只查看说明。
- 卫星档案：点击卫星球、卫星标签或卫星名单，卫星移到画面左侧并放大（球体半径按母星真实半径比例），右侧显示独立照片、图片集、直径、质量、母星、轨道半径、半径比、周期、温度与类型；可返回母星。
- 真实比例导航：初始视野约 190 AU，行星是极小光点/标签；滚轮朝光标放大（6 个数量级），靠近天体自动进入档案；点击标签也可直达。
- 太阳系标签固定屏幕字号；放大后若目标锚点移出屏幕，标签会夹在屏幕边缘（不跟随星球飞出），位于面板右侧的标签会自动避开面板。
- 自动层级切换：太阳系相机距离超过约 240 AU、银河系超过约 150 世界单位、本星系群超过约 24、室女座超星系团超过约 140 世界单位时，触发进入上一级；触发后仍走短 Warp，Warp 期间忽略滚轮/捏合，避免快速放大误触。
- 天体档案：点击太阳/行星或标签，天体以等效放大代理显示在左侧，右侧显示真实 NASA/ESA/JPL 照片、尺寸、质量、轨道/自转周期、卫星、温度与简介；图片集 6 张，支持全屏灯箱与左右切换。
- 转场：双击/按钮进入下一级；相机俯冲 + 全屏 warp；返回时恢复宇宙网相机。
- 面包屑、返回按钮、手机面板、URL 直达（`?detail=galaxy` / `?detail=solar` / `?enter=1`）。
- 数据说明弹窗；真实数据与示意数据已在 UI 中区分。

## 当前关键参数

- 太阳系初始相机半径 **95 AU**，缩放范围 **0.00008–260 AU**，自动切层阈值 **240 AU**。
- 银河系初始相机半径 **42**，缩放范围 **3.5–220**，自动切层阈值 **150**。
- 本星系群初始相机半径 **8.5**，缩放范围 **1.8–26**，自动切层阈值 **24**。
- 室女座超星系团初始相机半径 **86**，缩放范围 **16–170**，自动切层阈值 **140**。
- 行星聚焦使用 **×1000 等效放大代理**（半径与相机距离同步缩放）；总览仍为真实 AU 比例。
- 自动切层无缓冲层；触发后 Warp 约 **1.1 秒**；Warp 期间忽略滚轮/捏合。

## 最近完成（2026-12-09）

- 银河系改为更接近真实的棒旋结构：两条主旋臂 + 两条次级旋臂、棒状核球、暗尘埃带、盘面薄/厚星族、旋臂雾光、羽毛状支臂与更多 HII 区。
- 行星细节：增加主要卫星球体/轨道线/档案名单；天王星细环；轨道改为真实偏心率 + 近似倾角 + 真实相对周期；自转方向与相对速度按真实周期。
- 新增卫星档案：点击卫星球、卫星标签或卫星名单后聚焦，左侧放大卫星，右侧真实照片/图片集/参数；月球使用真实全球纹理，其他卫星使用高分辨率程序纹理。
- 木星四大卫星细节增强：木卫一火山口/熔岩/硫磺，木卫二冰壳线纹/混沌地形，木卫三暗区/沟槽/极区霜，木卫四撞击坑/多环盆地；档案新增“著名地貌”列表，木卫一主照片改为完整圆盘。
- 土星主要卫星细节增强：土卫二南极虎纹/冰火山，土卫五撞击坑/明亮条纹，土卫六极区甲烷湖/赤道沙丘/橙色雾霾，土卫八双色表面/赤道山脊。
- 卫星球面加入程序法线贴图与凹凸光照，撞击坑/虎纹/沟槽/山脊在特写中有明暗起伏。
- 标签交互统一：隐藏结构标签/卫星标签后保留不可见点击区域，原位置双击仍可进入；所有标签与天体入口改为双击。
- 修复相机越过上/下极时 up 向量硬切换导致画面突然翻转 180°；统一天球 z 轴 up。
- 新增银河系中心黑洞：人马座 A* 吸积盘模型、点击进入、EHT/Chandra/Hubble 照片画廊。
- 新增室女座超星系团层级：位于宇宙网与银河系之间，含室女座星系团、本星系群等，支持点击本星系群进入独立本星系群页面与按钮返回。
- 新增本星系群层级：银河系、仙女座、三角座与主要卫星星系；点击银河系进入银河系，返回室女座超星系团。
- 丰富本星系群星系细节：银河系四臂棒旋、仙女座二臂大螺旋、三角座絮状螺旋；加入核球、棒、旋臂 HII 区、银晕、轻微尘埃带与卫星星系。
- 修复太阳系行星聚焦：恢复丢失的 `solarOverviewSaved` 声明，行星/标签点击重新打开特写与档案。
- 修复太阳系标签：固定字号，放大后锚点出屏时夹到屏幕边缘，不再跟着星球移出画面。
- 自动切层改为“缩得更远才触发”：太阳系 240 AU、银河系 150、本星系群 24、室女座超星系团 140；撤销全屏光晕缓冲与中央提醒，触发后直接用短 Warp 切层。
- 自动切层期间忽略滚轮/捏合，快速放大不会瞬间误入下一页面。
- 太阳系改为真实比例：轨道距离 = AU，行星/太阳半径 = 真实 km / AU；初始视野约 190 AU。
- 相机支持 0.00008–260 AU 对数缩放、动态 near/far、朝光标放大；接近天体自动进入档案。
- 聚焦时使用等效放大代理（尺寸与相机距离同步 ×1000），解决超小尺度下的浮点精度问题，保持视角比例。
- 初始化行星光点标记、固定屏幕尺寸的太阳光点，以及真实的月球距离/半径。
- 太阳档案：SDO 真实表面纹理、自发光/边缘变暗、双层日冕光晕、SDO 图片集、右侧档案与切换。
- 行星档案：6 张图片集、全屏灯箱、左右切换、Esc 关闭。
- 新增 `gallery.js`（Wikimedia Commons API 生成的 8 颗行星 + 太阳照片集合）。
- 新增 `preview-galaxy.png`、`preview-sun.png`、`preview-planet.png`、`preview-lightbox.png`。

## 上一阶段（2026-12-08）

- 新增 `detail.js`：银河系 / 太阳系两套独立 WebGL 场景、相机、标签、转场 API。
- 新增 `Warp` 转场：镜头俯冲 + 光环/光晕 + 文字提示。
- 宇宙网进入前保存相机，返回时恢复。
- 手机端银河系/太阳系适配；银河系小屏只保留太阳系标签。
- 新增 `PROJECT_NOTES.md`、本文件、`AGENTS.md`、`CHANGELOG.md`、`scripts/verify.ps1`。

## 下一步（建议顺序）

1. **完整 2MRS**：当前只有 2,437 行样本；完整约 44,599 行。需要分页/分块加载与缓存。
2. **性能**：约 35 万点，无 LOD/视锥裁剪；低端手机可能掉帧。先做自适应 DPR、按距离抽稀、懒构建。
3. **行星细节**：已加入主要卫星、天王星环、椭圆轨道与真实自转方向；后续可增加更多不规则卫星、轨道共振与更精确的轨道根数。
4. **银河系质感**：增加更多 HII/星团、卫星星系与更细的尘埃结构，减少“点云喷绘感”。
5. **自动切层手感**：阈值 240/150/24/140 是当前值，可按实际滚轮体验继续微调；不要恢复全屏缓冲层或中央提示。
6. **标签布局**：桌面银河系中心略拥挤；手机可按缩放级别分层显示。
7. **工程化**：WebGL 上下文丢失恢复、自动化测试、跨浏览器检查。

## 文件结构（当前）

- `index.html` / `styles.css`：三级 UI、标签、面板、行星档案、灯箱、Warp。
- `app.js`：宇宙网场景、相机、交互、进入详情。
- `detail.js`：室女座 / 本星系群 / 银河系 / 太阳系场景、真实比例相机、行星/太阳档案、自动切层。
- `data.js`：超星系团、空洞、2MRS 样本（内嵌）。
- `textures.js` / `sun_texture.js`：行星与太阳的 data URI 纹理。
- `gallery.js`：8 颗行星 + 太阳图片集 URL。
- `build_data.py` / `2mrs_sample.txt`：`data.js` 的生成来源与样本。
- `scripts/verify.ps1`：JS 语法 + 数据数量检查，可选截图。
- `preview*.png`：各层级与行星/太阳/木星卫星/天王星环/灯箱预览。
- `README.md` / `PROJECT_NOTES.md` / `AGENTS.md` / `CHANGELOG.md`：说明与交接文档。

## 关键代码地图（按函数名搜索，不按行号）

- `index.html`：`#detailRoot`、`#warp`、宇宙网面板、银河系/太阳系面板、数据说明弹窗。
- `app.js`：
  - `buildNodes` / `buildFilaments` / `buildWalls` / `buildField`：宇宙网点云生成。
  - `colorize`：密度着色。
  - `initGL` / `render` / `drawCloud`：宇宙网渲染。
  - `enterDetail`：进入下一级并保存相机。
  - `loop`：宇宙网主循环；`detail-open` 时暂停。
- `detail.js`：
  - `Warp`：转场。
  - `DetailApp`：打开/关闭/切换层级。
  - `buildGalaxyCloud` / `renderGalaxy`：银河系（两条主旋臂 + 两条次级、棒、尘埃及雾光）。
  - `buildSolarClouds` / `updateSolarMotion` / `renderSolar`：太阳系。
  - `buildSphereMesh` / `drawSphere` / `buildRingMesh` / `drawRing` / `drawCloudLayer` / `drawAtmosphere` / `renderPlanetFocus`：行星球体、土星/天王星环、云层、聚焦视图。
  - `PHYS` / `orbitPosition`：行星轨道根数、真实偏心率/倾角/周期与位置计算。
  - `drawFocusMoons` / `buildMoonOrbitLines`：聚焦时的卫星球体、卫星轨道线。
  - `focusMoon` / `exitMoonFocus` / `updateMoonPanel` / `getMoonTexture` / `getMoonPortrait`：卫星聚焦、纹理与档案。
  - `buildVirgoScene` / `renderVirgo` / `virgoLabels`：室女座超星系团点云、标签与渲染。
  - `buildLocalGroupScene` / `renderLocalGroup` / `localGroupLabels`：本星系群星系盘、卫星星系、标签与渲染。
  - `drawBlackHole` / `focusBlackHole` / `exitBlackHole` / `updateBlackHolePanel` / `getBlackHolePortrait`：银心黑洞模型与档案。
  - `focusPlanet` / `exitPlanetFocus` / `updateSunGlow` / `updatePlanetMarkers` / `screenToOrbitPlane`：真实比例聚焦、缩放与光点。
  - `AUTO_OUT_RADIUS` / `maybeAutoOut`：太阳系/银河系/室女座超星系团缩小到阈值后切层；`warping` 与 `autoOutLock` 防误触。
  - `buildGalleryItems` / `renderGallery` / `openLightbox` / `closeLightbox` / `stepLightbox`：图片集与灯箱。
  - `virgoLabels` / `localGroupLabels` / `galaxyLabels` / `solarLabels` / `updateDetailLabels`：标签。
  - `switchLevel` / `enterLevel` / `goCosmic`：层级切换。
- `textures.js` / `sun_texture.js` / `moon_texture.js`：行星、太阳与月球的 data URI 纹理。
- `gallery.js` / `moon_gallery.js` / `blackhole_gallery.js`：行星/太阳、18 颗主要卫星与银心黑洞的图片集 URL。
- `data.js`：`window.COSMIC_DATA`（46 个结构、6 个特殊标签、4 个空洞、2,437 个 2MRS 点）。
- `build_data.py`：从 `2mrs_sample.txt` 生成 `data.js`。
- `styles.css`：搜索 `.detail-root`、`.warp`、`.label`、`.panel`、`.planet-dossier`。

## 快速验证

```powershell
# 语法检查 + 数据数量（app/detail/textures/sun_texture/gallery/data）
powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1

# 附带桌面/手机截图（需要本机 Edge；输出到 verify/）
powershell -ExecutionPolicy Bypass -File .\scripts\verify.ps1 -Shots
```

> 最近验证：2026-12-10，`JS_OK`；46 个超星系团 / 2,437 个 2MRS / 6 个标签 / 4 个空洞。五级层级、宇宙网移除银河系标签、室女座标签双击进入、室女座→本星系群→银河系转场、本星系群星系细节、太阳系行星聚焦恢复、木星/土星卫星增强纹理与法线凹凸、著名地貌、标签隐藏后原位置双击进入、相机越过极区不翻转、自动切层、土星环、天王星环、真实比例卫星系统、卫星标签、卫星档案照片与返回母星、银心黑洞模型/照片/返回银河系、太阳系标签贴边均已实测；缓冲层代码已移除。

浏览器直达：

- `index.html`：宇宙网
- `index.html?detail=galaxy`：银河系
- `index.html?detail=solar`：太阳系
- `index.html?detail=solar&planet=sun`：太阳档案
- `index.html?detail=solar&planet=earth`：地球档案（也支持 jupiter / saturn / mars 等）
- `index.html?detail=solar&moon=moon` / `?detail=solar&moon=io`：直接打开月球 / 木卫一卫星档案
- `index.html?detail=solar&planet=earth&lightbox=1`：自动打图片灯箱
- `index.html?detail=virgo`：室女座超星系团
- `index.html?detail=localgroup`：本星系群
- `index.html?detail=galaxy&dpanel=1`：银河系并展开控制面板
- `index.html?detail=galaxy&bh=1`：直接打开银心黑洞档案
- `index.html?enter=1`：自动播放进入银河系转场

## 当前已知问题

- 2MRS 只是 2,437 行样本，不是完整 44,599 行。
- 约 35 万点无 LOD/裁剪；首次进入银河系/太阳系是同步构建。
- 银河系是示意模型，点云质感仍明显；暗尘埃带是程序化暗化层，不是真实尘埃目录。
- `textures.js` 约 1.2 MB，`sun_texture.js` 约 190 KB；首次打开会解码 10 张纹理，行星纹理首次生成约数百毫秒。
- 行星/太阳照片与图片集来自 Wikimedia Commons，需要联网；离线时回退到本地渲染肖像。
- 行星轨道距离与半径按真实 AU 比例；轨道使用真实偏心率 + 近似倾角 + 真实相对周期；总览时行星是亚像素光点，依赖标签/自动聚焦；聚焦用等效放大代理，不改变视角比例。
- 卫星轨道半径和半径按真实母星半径比例；默认行星特写只显示较近卫星，完整系统需点“查看真实比例卫星系统”或滚轮缩小。
- 月球使用真实纹理，其他卫星的球面纹理是程序生成（按类型模拟火山/冰壳/撞击坑/雾霾），档案照片为真实影像。
- 卫星图片集需要联网；离线时回退到本地纹理渲染肖像。
- 银心黑洞模型是示意尺度（吸积盘/光子环/事件视界），不是物理辐射转移模拟；照片为真实 EHT/Chandra/Hubble 影像。
- 行星自转按真实方向和相对周期缩放，但场景时间尺度不是真实时间。
- 真实比例下桌面端可连续缩放约 6 个数量级；移动端尚未重新调校。
- 自动切层阈值为太阳系 240 AU、银河系 150、室女座超星系团 140；仍属于手感参数，可按实际滚轮体验继续微调。
- 室女座超星系团的星系群/团位置与内部点云为示意性分布，不是逐星系巡天图。
- 本星系群的银河系/仙女座/三角座盘面为便于观察放大，中心距按 Mly 比例；未绘制暗物质分布。
- 桌面银河系中心标签偏拥挤；手机银河系只显示太阳系标签。
- WebGL 上下文丢失未恢复；无自动化浏览器测试。
- `file://` 下不能 `fetch` JSON，数据内嵌在 `data.js`。

## 不要做

- 不要一次性重写 `app.js` / `detail.js`；优先小步修改 + 验证。
- 不要引入 CDN、Three.js、Aladin Lite，除非用户明确要求改变技术路线。
- 不要把生成点云描述成“完整实测星表”。
- 不要反复生成/读取全尺寸截图；优先 1280×800 或裁剪图。
- 不要忘记区分“真实锚点”和“示意模型”。

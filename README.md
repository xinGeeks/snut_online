# 陕西理工大学南校区 · Three.js 场景原型

基于 Three.js 的南校区校园漫游原型：按参考地图重新排布校园路网与楼群，包含南门、图书馆、明德楼、天汉湖，以及东门、三栋精修教学楼、门禁和广场绿化等细节。

## 打开场景

双击 **[dist/campus.html](dist/campus.html)**，用支持 WebGL 2 的 Chrome 或 Edge 打开。模型、纹理、控制器和 Three.js 运行库都在这个文件里，可以离线运行。默认视角在东门上空。全屏功能取决于浏览器支持。

`dist/` 是构建产物，不包含在 Git 仓库中。从 GitHub 克隆后，请先按[继续开发](#继续开发)执行 `npm ci` 和 `npm run build`；本地已有构建可直接打开。

## 场景与功能

[建筑实景与渲染对照](preview/buildings.html) 可逐张查看选用的 19 张图片，切换到改造前后查看 14 个相同机位。运行 `node compare-buildings.mjs` 可更新 23 张模型渲染图。参考照片与改造前截图保存在本机的 `.research` 内，未打包进游戏，克隆仓库后对照页只能显示保留的本地素材。

博文楼、明德楼、知行楼、图书馆、博学楼与 9A 楼翼按照片调整外观，南门和主席台也做了细化。A06 依据 1 号教学楼与半圆门厅辨认，A09、A12 的具体楼翼未证实。B02、B03 共同用于折角高楼的外观设计，暂按 14 层放在图书馆东侧。B04、B06 参考了白色楼群的外墙，用于 7 至 10 号宿舍楼，未确认原图楼号。C03 为旧照，主席台现状待核实。

[全校植被同机位对比](preview/compare.html#vegetation) 可按 **1–7** 切换操场、知行楼南侧、天汉湖、公寓庭院、东关正街、楼后草坪和校园航拍，拖动分隔线查看前后变化。

E 阶段在电脑端增加了分叉树干、透光叶簇、垂柳、林下灌木、花坛和近景草叶。东门保留原有 Blender 树木。其他区域按规划图、草坪边界与可通行空间估算树种、树高和种植位置，未逐棵实测。新增乔木的树干参与步行碰撞，低矮灌木可穿过。

[道路与人行道同机位对比](preview/compare.html#roads) 包含知行楼两侧路口、停车带、楼后、学生公寓、操场南侧和东门俯视。按 1 到 7 切换视角，拖动分隔线查看改动。进入[校园](dist/campus.html)后按 **8** 看知行楼，沿南北任一侧绕到楼后。按 **N** 查看车辆路网。

D 阶段合并了西门外重复的道路片段，接通了南门、湖边和宿舍区的断点。校内道路使用沥青贴图，空间足够的路段增加了坡道、导向砖、路缘石和排水沟。过街位置留有开口，步行视点随人行道和减速带起伏。路口形状、过街点、井盖及减速带均为场景估算。人行道遇到建筑和绿化会收止，未逐段复刻真实校园的无障碍路线。

按 **B** 或点击底部的 **北门** 到达[北门入口](preview/north-gate.jpg)。按 **V** 落地，前方是博文楼，校名墙与岗亭间可以通行。校外沿进校路往北可接东关正街，西门连通梁州路和体育馆北侧道路。

[七组北门与校园边界对比](preview/compare.html#perimeter) 包含北门、校内回望、东关正街、北侧楼群、西门、北侧俯视和全校。C 阶段按规划图补齐北部斜向边界与东西两侧围栏，并调整校医院、大学生事务中心、励志楼、博馨楼、博文楼和外围附属用房。尚无可确认的北门正面照片，红色校名墙、门岗、常开栏杆和路灯为近似设计。

[七组建筑轮廓对比](preview/compare.html#wings) 可拖动分隔线，按 1 到 7 切换区域。B 阶段补建了博学楼的开口庭院和半圆门厅，调整博思楼的长短侧翼、博远楼的弧形转角及东侧宿舍轮廓。博学楼可以从东侧进入庭院，向南穿出到博思楼北面的路。门厅仅展示外观。

规划图和另一张参考地图的公寓编号有差异，场景沿用已有楼名，补出的 3、4 号公寓按规划图标注。立面颜色、层高、阳台、入口和屋顶设施均为估算，未逐栋实测。

[七组校园布局对比](preview/compare.html#layout) 可按 1 到 7 切换区域。A 阶段恢复了[两座游泳池](preview/layout-new-poolside.jpg)、[东南小操场](preview/layout-new-trackside.jpg)和楼间道路，分开东侧 5、6 号楼，调整博思楼与博远楼的占地。

[东门道路前后对比](preview/compare.html#lanes) 可查看知行楼南北车道、楼后道路和西南路口。两排车位随路面弯曲，北侧通往艺术楼，南侧接致远楼旁的道路，西侧可绕行知行楼。车位和路口尺寸按地图与场景空间估算。

按 **N** 在小地图上开关车辆路网检查。青色表示该段中心线通过静态检查，红色表示受阻、超出范围或宽度不足。图中每条青线都只代表局部通过，分离的路段可能互不连通。[全校路网图](preview/spatial-roads.png) 中的黄色示例沿外围道路从东门外抵达南门外。[东门小地图](preview/spatial-east.jpg) 显示游戏内的效果。

车辆查询采用约 2 米宽的车身，沿道路中心线检验建筑、水岸、运动场地和已登记的静态障碍。东门广场车道沿车辙避开停车带。步行可以通过球场、湖上栈桥和开启的闸机。泳池水面禁止步行。局部路段仍可能受到停车、门禁和其他障碍影响。此次仅提供路径查询，尚未模拟车长、转弯半径、动态车辆或实际驾驶。

[东门日光与城市远景对比](preview/compare.html#daylight) 提供七个同机位视角。按 1 看[东门航拍](preview/daylight-new-reference.jpg)，按 4 看[门前步行视角](preview/daylight-new-walk.jpg)，按 7 看[知行楼后方的城市](preview/daylight-new-skyline.jpg)。拖动分隔线查看调整前后的变化。

校外住宅、低层街区、玻璃写字楼、通信塔和山脊根据东门照片中的位置和轮廓估算，没有逐栋测绘或使用实测高程。电脑端在近处保留精细投影，并向覆盖全校的固定阴影平滑过渡。

[道路与楼宇对比](preview/compare.html#street) 包含[艺术楼旁车道](preview/street-new-parking.jpg)、[艺术楼正面](preview/street-new-art.jpg)、[窗台近景](preview/street-new-windows.jpg)、[致远楼入口](preview/street-new-zhiyuan.jpg)、[知行楼门厅](preview/street-new-doors.jpg)、[知行楼全貌](preview/street-new-zhixing.jpg)和[广场航拍](preview/street-new-aerial.jpg)。拖动分隔线或按 1 到 7 切换机位。

三栋楼的入口玻璃用视线与虚拟房间的交点模拟纵深，门厅内的地砖、顶灯、柱子和走廊会随观察角度变化。门厅和教室布局属于视觉近似，步行仍停在门外。窗下雨痕、空调支架、雨水管和花盆均为外观细节。电脑端的两侧车道使用本地沥青材质，停车线跟随既有车辆位置绘制。标线、雨水篦子及路面修补痕迹按场景估算，未按现场逐项测绘。

[植被与光影对比](preview/compare.html#green) 包含[树池座椅](preview/green-new-trees.jpg)、[林荫步道](preview/green-new-sun.jpg)、[水池旁的草坪](preview/green-new-garden.jpg)和[东门航拍](preview/green-new-reference.jpg)等七个固定机位。拖动分隔线查看前后变化，按数字 1 到 7 切换机位。

电脑端自动和高清档在低空和步行时显示附近枝叶的轻微风动与草叶，升高后逐渐淡出。开启系统的“减少动态效果”会停用风动。树冠明暗按模型上方的叶片密度估算。广场靠致远楼一排的树影随风小幅偏移，其他投影沿用静态阴影贴图。草坪和树池中的植物种类、修剪形状、冠幅和木条材质属于美术近似。

[东门精修前后对比](preview/compare.html#gate) 包含七个同机位视角。按 1 至 7 切换，拖动分隔线对比。也可直接查看 [校名石](preview/gate-new-stone.jpg)、[人行通道](preview/gate-new-arcade.jpg) 和 [进校视角](preview/gate-new-entry.jpg)。

按 **7** 回到东门上空，按 **V** 落地。用 **A / D** 对准任意一侧门洞里的玻璃摆门，再按住 **W** 进校。两侧各有两条人行通道，步行靠近时[闸机屏幕](preview/gate-reader.jpg)会显示验证通过，指示灯变绿，[摆门打开](preview/gate-open.jpg)，离开后自动关闭，出校时同样有效。验证仅由玩家位置触发，不调用摄像头，也不采集人脸信息。飞行模式可以直接穿过。

穿过闸机后向广场中间靠拢，沿中轴线登上两段台阶，穿过双水池之间的平台到达知行楼。按 **3** 回到天汉湖。

从东门面向校内，按 **8** 看正前方的[知行楼](preview/east-zhixing-front.jpg)，**9** 看右侧的[艺术楼](preview/east-art.jpg)，**0** 看左侧的[致远楼](preview/east-zhiyuan.jpg)。在这三个机位直接按 **V** 落在入口中线上，按住 **W** 可走到对应楼门前。

按 **H** 或点击右上角问号打开操作说明，底部的“画面质量”下拉框可选择“自动、高清、流畅”。自动模式在触摸设备上优先降低渲染分辨率和阴影分辨率。流畅模式简化近景材质、提前切换远景建筑。地面和贴图的初始分辨率在打开页面时确定，调整档位后可刷新以按新档位重新分配。东门主体常驻内存，远景切换减少绘制量，尚未实现全校园按区下载或内存卸载。

场景采用 ACES 色调映射和统一曝光。太阳、天空和环境反射使用同一光照方向，天空叠加高云，城市雾色随高度和距离变化。电脑端的高清档会在像素预算内以约 1.3 倍像素超采样渲染，并把东门贴图的各向异性过滤提高到 16。自动和流畅档保留原来的分辨率预算。

电脑端自动和高清档在东门读取 120 × 92 × 24 个光照采样点，估算门洞、檐下和墙边的天空遮挡与一次漫反射补光。采样只包含固定建筑和地面，动态物体不会改变预计算结果。修改 `models/east.glb` 或太阳方向后，保持 `src/world.js` 与脚本中的太阳方向一致，在仓库根目录运行 `blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python models/bake_daylight.py`，再重新构建。脚本已在 Blender 5.2 下运行，输出为 `src/east/maps/daylight.bin`。

[七个固定机位的前后对比](preview/compare.html) · [路边车辆](preview/east-parking.jpg) · [树池近景](preview/east-trees.jpg) · [东门航拍](preview/east-reference.jpg) · [广场步行](preview/east-plaza.jpg) · [知行楼](preview/east-zhixing.jpg)

电脑端东门广场及三栋楼周边的 30 辆停放汽车、52 棵树使用用户提供的 Blender 模型。汽车共享一款车身，车漆有多种配色，车牌为虚构编号。树木沿用模型的枝干、叶片和树皮纹理，树高、转角和色调随位置变化。致远楼门前另设两排静态电动车。触屏设备保留简化树木和车辆。

教学楼、知行楼及车窗的玻璃使用从广场采集的静态环境贴图，倒影随视角变化，近距离的反射位置有近似误差。自动和高清档在电脑上为东门周边增加屏幕空间环境光遮蔽，增强窗台、台阶和墙角的接触阴影。流畅档关闭这项效果。

| 操作 | 键鼠 | 触屏 |
| --- | --- | --- |
| 看向四周 | 拖动鼠标，或双击画面锁定鼠标后直接转向，Esc 释放 | 单指滑动 |
| 移动 | W 前进、S 后退、A 左移、D 右移，松开停止。方向键也可用 | 左下角摇杆 |
| 加速 | 移动时按住左或右 Shift，速度变为 2.85 倍，松开恢复 | — |
| 步行 / 飞行 | V | 右下模式键 |
| 飞行升降 | E 上升，Q 下降，或用滚轮 | 右侧箭头 |
| 地点跳转 | 数字 1 到 7，6 为全景，7 为东门，B 为北门 | 底部地点栏 |
| 东门广场机位 | 8 知行楼、9 艺术楼、0 致远楼 | — |
| 建筑名称 | 鼠标悬停在楼体上显示楼名 | — |
| 帮助、全屏、隐藏界面 | H、F、U | 右上角按钮 |

隐藏界面后可以再次按 U，或将鼠标移到右上角显示恢复按钮。步行使用简化碰撞体，避开楼栋、树干、湖水和部分设施。切换到步行时会寻找附近能落脚的位置。飞行模式允许穿过建筑。小地图按原图方向绘制，N 约指向图纸右上方。

电脑端把鼠标悬停在已命名的建筑上会显示楼名（知行楼、艺术楼、致远楼、图书馆、明德楼、体育馆、东门、南门，以及博文楼、博馨楼、体育学院、学生公寓和各编号宿舍楼等）；拖动画面、锁定鼠标或隐藏界面时不显示提示。按 **6** 进入全景时，场景里会用“我”标记指出进入全景前所在的位置，左下角小地图的蓝色箭头与“我”字样同步表示当前位置和朝向。

## 项目架构

项目按“数据 / 规则 / 表现 / 组合根”分层，依赖只允许单向指向底层：

```text
src/
├─ main.js                 # 组合根：创建相机/渲染器、连接各层、帧循环
├─ app/campus.js           # 静态校园一次性装配
├─ data/
│  ├─ views.js             # 相机预设、视角索引
│  └─ reference-layout.js  # 参考地图提取的楼栋体块与道路中心线
├─ logic/
│  ├─ state.js             # 会话状态（单一事实来源）
│  ├─ navigation.js        # 移动、碰撞、落地与地名规则
│  └─ places.js            # 楼名拾取体量
├─ ui/
│  ├─ controls.js          # 键盘、指针、滚轮、触屏输入
│  ├─ radar.js             # 小地图绘制
│  ├─ person-pin.js        # 全景“我”位置标记
│  └─ building-tooltip.js  # 悬停楼名提示
├─ world.js / ground.js / architecture.js / landscape.js / lakeside.js
├─ woodland.js / planting.js  # 校园树木、花坛、灌木和近景草叶
├─ east-gate.js / style.css
└─ east/                   # 东门、三栋教学楼、材质、植被与街道细节
```

- **数据流**：输入只修改 `state`；移动和碰撞规则读写 `state`；帧循环读取状态更新相机、场景与 HUD；表现组件只读状态并绘制自己的 DOM。
- **解耦方式**：`createNavigation`、`createBuildingTooltip`、`createControls` 等工厂通过参数注入碰撞依赖、相机或命令，避免直接互相调用。
- **架构守卫**：`npm run check:arch` 运行 `scripts/check-architecture.mjs`，检查分层依赖方向和循环引用。

完整的分层规则、模块 API、设计取舍和扩展约定见 [ARCHITECTURE.md](ARCHITECTURE.md)。

## 建模依据与取舍

- 使用用户提供的 1080 × 1527 校园规划图，核对[陕西理工大学校友工作处的南校区平面图](https://xyw.snut.edu.cn/xyfw1/mxdt.htm)和[学校地图入口](https://www.snut.edu.cn/xxgk/xxdt.htm)。两份平面图主要布局一致，采用南门、图书馆、天汉湖、明德楼的轴线关系。学校地图入口另有 VR 全景链接。
- [南校区地点相册](https://map.360.cn/site/detail/e7c3a1963cb2f8be)和[南门实景](https://p0.ssl.qhimgs1.com/t04ba3f4e42893c3b20.jpg)用于判断南门三段式门架、灰色立柱和红色斗拱的比例。
- 东门采用用户在全景上标定的位置，正对知行楼。按最新的 1967 × 1188 高清图估算拱架、双侧门房、门禁、校名石、广场和楼群比例。采用图中的日常布置，取消早期照片中的灯笼和中国结。两侧楼的遮挡部分、屋面、标牌文字等按可见信息近似补全。
- 三栋楼的正立面以用户补充的三张照片为依据。知行楼保留两翼拱窗、中央幕墙和红色横幅，艺术楼采用带竖排楼名的塔楼和弧形侧翼，致远楼采用坡屋顶、玻璃塔和低层门厅。楼体进深、背面、部分标语及绿化位置为估算。
- 根据用户提供的规划图校正通用楼体和道路。当前数据包含 27 个通用体块、56 个楼翼或附属体块。另用 80 个窄矩形近似三段弧形外墙的碰撞范围，统计数量与实际楼栋数不同。东门三栋精修楼、图书馆、明德楼群、体育馆和主席台另行建模。体育学院暂按看台下方空间处理，12 号公寓、校医院和更衣室按规划图标注，具体用途、位置和层数仍需现场资料确认。
- [图书馆实景](https://www.dianping.com/shop/130198102)用于观察浅色高层、深色裙楼和入口柱廊。[明德楼及湖岸正面](https://p2.ssl.qhimgs1.com/t01c306611b5eef9912.jpg)、[湖区侧面](https://m.sohu.com/a/317628907_99901821)和[湖岸楼阁](https://p2.ssl.qhimgs1.com/t04f3bbc91be2f755d8.jpg)用于建模楼阁、屋檐、平台和教学楼。照片仅用于观察，未打包进网页。
- 原图横向对应世界 X 轴，纵向对应 Z 轴，高度使用 Y 轴。以田径场外轮廓为参照，1 场景单位大约对应 0.75 至 0.8 米。平面位置按原规划图与补充参考图校准，立面、层高、湖岸和道路宽度按照片与可通行空间估算，不能用于实际测量或导航。
- 本版以室外场景为主。次要教学楼、家属区和宿舍使用通用立面。校外街区、远山、植被、车辆与街道设施是示意布景。没有楼内空间、可驾驶载具、人物或任务系统。
- 东门实景材质来自 Poly Haven 的 [Granite Tile](https://polyhaven.com/a/granite_tile)、[Concrete Floor 02](https://polyhaven.com/a/concrete_floor_02)、[Asphalt 02](https://polyhaven.com/a/asphalt_02) 与 [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky)，采用 [CC0](https://polyhaven.com/license)。资源均在本地，运行时不连接素材网站。

## Blender 与网页模型

[东门工程](models/east.blend) 和 [GLB](models/east.glb) 包含九组几何。校名笔画根据近景照片手工描绘、透视校正并加厚，石面倾角和笔画深度按视觉估算。Blender 使用米制，地图每单位按 0.78 米换算，原点为校名石中央地面，+Y 指向知行楼。加载 GLB 时反向换算以兼容原校园坐标。窗框、街道设施、分道栏、车辆、绿化和扫描纹理在 Three.js 中装配，完整画面以网页为准。

建模脚本同时生成 [入口地面遮光图](src/east/maps/gate_ao.png)。以中轴线为界，按拱门、门房和校名石位置采样半边广场，在网页里镜像使用。改动入口几何后需同步重算。该图仅描述静态天空遮挡，方向光投影和接触阴影仍由 Three.js 渲染。

若修改工程，导出 GLB 时启用应用修改器，保留原点、材质名和 UV。若改动模型轮廓，需同步更新 src/east-gate.js 的碰撞体。下列命令**会用生成脚本覆盖**两份模型文件，仅用于从脚本重建，运行前请另存手工修改。

```powershell
& 'G:/software/Blender5.2/blender.exe' --background --factory-startup --python-exit-code 1 --python models/build_east.py
npm run build
```

## 继续开发

项目已包含 [车辆 GLB](models/east-car.glb) 和 [树木 GLB](models/east-tree.glb)，运行时无需原始 Blender 文件。若要重新导出，以下命令从同一目录读取 car.blend 与 tree.blend，仅覆盖两份派生 GLB。脚本使用这两份源文件的对象名和材质槽，其他素材需要另行匹配。

```powershell
& 'G:/software/Blender5.2/blender.exe' --background --factory-startup --disable-autoexec --python-exit-code 1 --python models/build_street.py -- 'H:/素材/blender/car'
npm run build
```

使用 Node.js 22.12+ 或 24，先运行 `npm ci` 安装锁定的依赖。当前工作区已安装。

- `node compare-layout.mjs --vegetation` 导出 E 阶段七组同机位对比图，验证近景草叶和离线对比页。附带[改动前](preview/vegetation-old-profile.json)和[改动后](preview/vegetation-new-profile.json)的 1440 × 900 短测。每个视角只测 12 帧直接渲染，耗时会波动，不能用于推算实际漫游帧率。使用 `--before` 会覆盖基准图与短测数据。
- `node compare-layout.mjs --roads` 导出 D 阶段七组机位，检查道路、楼体与路网连通性。使用 `--before` 会覆盖基准图。
- `node compare-layout.mjs --lanes` 导出东门道路的七个机位，并检查两侧车道和路口的通行空间。
- `node compare-layout.mjs --perimeter` 导出 C 阶段的七组机位，检查建筑、围栏和道路占地，验证离线对比页。加 `--before` 会覆盖本阶段基准。
- `node compare-layout.mjs --wings` 导出 B 阶段的两张俯视图和五张透视图，检查组装后的占地和离线对比页。加 `--before` 会覆盖 B 阶段的对照基准。
- `npm run check:layout` 校验通用体块之间及其与运动区、东门教学楼的占地，按校内道路全宽检查穿楼。`node compare-layout.mjs` 还会检查浏览器内登记的楼体，生成七张俯视图及两张近景，验证离线对比页。加 `--before` 会覆盖基准图。组合建筑自身的侧翼搭接和屋檐不纳入占地统计。
- `npm run check:spatial` 验证坐标往返、旋转碰撞、路口连接、障碍与绕行。`node verify-spatial.mjs` 用 Chrome 在完整场景中验证雷达切换、楼门、水池、湖岸和车辆路线，并导出路网图。检查各人行道导向线及斑马线的通行空间，核对路缘石和车辆中心线的间距，并抽测 25 条寻路路线和 14 段步行通道。另核对新增树干碰撞、灌木和乔木与人行道及湖面的间距。
- `npm run dev` 启动本地 Vite 服务。
- `npm run build` 生成可部署的 dist 目录和独立文件 dist/campus.html。
- `npm run check:arch` 运行架构检查：验证 `data ← logic ← ui ← app/main` 的依赖方向，并检测循环引用。
- `npm test` 重新构建并用本机 Chrome 离线检查画面与交互，截图输出到 preview。需要已安装 Chrome。模拟触控测试覆盖界面与切换功能，未测试手机硬件性能。
- `node verify-east.mjs` 在构建后用本地 HTTP 预览检查部署版，记录东门向前飞行时的 60 帧浏览器回调间隔，结果写入 [benchmark.json](preview/benchmark.json)。两个视口都使用桌面 GPU，不能据此推算手机帧率。
- 仅检查电脑端时，构建后依次执行 `node check.mjs --desktop` 和 `node verify-east.mjs --desktop`，测量结果在 [benchmark-desktop.json](preview/benchmark-desktop.json)。
- `node verify-east.mjs --1080p` 在 1920 × 1080 采样东门向前飞行的 300 次浏览器帧回调，结果见 [benchmark-1080p.json](preview/benchmark-1080p.json)。此短测只覆盖这一路段，帧回调频率会受浏览器和显示环境影响。
- `node compare-east.mjs --daylight` 在 1920 × 1080 沿艺术楼旁车道采样 240 次帧回调，检查入口路线、车辆和树木碰撞，再拍摄七个机位并验证离线对比页。`--before` 会覆盖原始基准。车道测试见[改动前](preview/daylight-old-benchmark.json)和[改动后](preview/daylight-new-benchmark.json)，东门飞行测试见[改动前](preview/daylight-old-flight.json)和[改动后](preview/daylight-new-flight.json)。
- `node compare-east.mjs --green` 检查近景草叶的距离切换、画质切换、静止机位的树冠风动与减少动态效果设置，并拍摄植被对比图。加 `--before` 会覆盖原始截图。东门飞行短测分别记录在[改动前](preview/green-old-benchmark.json)和[改动后](preview/green-new-benchmark.json)。
- `node compare-east.mjs --street` 以 1920 × 1080 沿艺术楼旁车道从 X=880 移至 X=810，采样 240 次帧回调，随后在减少动态效果模式下拍摄七个固定机位，检查三条入口路线、车辆与树木碰撞及离线对比页面。加 `--before` 会覆盖基准图和基准数据。车道短测见[改动前](preview/street-old-benchmark.json)和[改动后](preview/street-new-benchmark.json)，这条路线与东门飞行短测不同。
- `node verify-halls.mjs` 离线打开单文件，用 8、9、0 检查三栋楼的名称和机位，并以参考照片的尺寸输出截图。
- `node compare-east.mjs --gate` 验证四条人行通道的双向开闭及碰撞，拍摄闸机近景和七个固定视角，并离线检查对比页面。仅在需要重新设定基准时追加 `--before`，该参数会覆盖本轮精修前的截图。
- `node compare-east.mjs` 检查车辆与树干的碰撞位置、三栋楼的入口路线和台阶高度，从本地源码按七个固定机位截图，并离线检查对比页面。`--pools` 单独验证水池范围并截图。仅在需要重设本轮对照截图时使用 `--assets-before` 参数。更早的 `before-*.jpg` 对照图单独保留。

| 文件 | 用途 |
| --- | --- |
| src/main.js | 组合根：渲染器/相机、连接各层、帧循环（十个预设点在 data/views.js） |
| src/data/views.js | 相机预设与视角索引（纯数据） |
| src/data/spatial.js | 地图范围、单位、东门楼体与车道、环路、水池和运动区 |
| src/logic/spatial.js | 坐标换算、旋转矩形碰撞与空间索引 |
| src/logic/sidewalks.js | 人行道避让、坡道高度、过街与减速带定位 |
| src/streets.js | 沥青、拼砖、盲道、井盖、排水沟和地面标线 |
| src/logic/roads.js | 路口切分、静态通行检查、就近匹配与 A* 寻路 |
| src/data/reference-layout.js | 楼体、侧翼、转角圆弧和道路中心线 |
| src/perimeter.js | 北门、西门、围栏、道路照明和楼名标识 |
| src/complexes.js | 西侧楼群和学生公寓的外墙、阳台、门厅与屋面 |
| src/logic/state.js | 会话状态单一事实来源与全景判定 |
| src/logic/navigation.js | 移动、碰撞、飞行落地、地名规则（碰撞依赖由外部注入） |
| src/logic/places.js | 已命名建筑的悬停命中体量与指针拾取 |
| src/app/campus.js | 静态校园一次性装配，返回资源就绪 Promise 与小地图底图 |
| src/ui/controls.js | 键盘、指针、滚轮、触屏输入适配 |
| src/ui/radar.js | 小地图 canvas 绘制（只读 state） |
| src/ui/person-pin.js | 全景“我”位置标记投影（只读 state） |
| src/ui/building-tooltip.js | 悬停楼名的 raycast 与提示框（只读 state） |
| src/world.js | 实例批处理、光照、天空、阴影、程序化纹理工具 |
| src/campus-shadows.js | 电脑端近景与全校两层阴影的衔接 |
| src/city.js | 校外楼群、远景立面、城市薄雾和山脊 |
| models/bake_daylight.py 和 src/east/contact.js | 预计算东门间接光，结合屏幕空间接触阴影合成 |
| src/ground.js | 校园路网、运动场、湖岸边界与小地图底图 |
| src/architecture.js | 南门、图书馆、明德楼及各区建筑 |
| models/build_east.py | 生成东门、知行楼、艺术楼和致远楼的 Blender 工程与网页 GLB |
| src/east/layout.js | 两侧楼入口位置及绿地边界 |
| models/build_street.py | 从用户素材生成车辆、树木 GLB |
| src/east/street.js | 车辆与树木的实例化、材质和停车碰撞 |
| src/east/trees.js | 草坪、近景草叶、绿篱和树池座椅 |
| src/east/wind.js | 树干、枝叶与低矮植被的风动和广场局部树影 |
| src/east-gate.js | 门禁、通道、台阶高度、碰撞与广场设施 |
| src/east/pedestrian.js | 人行摆闸、终端屏幕、指示灯、通行感应及开闭动画 |
| src/east/facades.js | 重复窗格、空调、幕墙和标牌 |
| src/east/glass.js 和 src/east/interior.js | 广场环境反射、玻璃门与窗后室内视差 |
| src/east/roads.js | 广场两侧车道、排水沟、停车线和沥青磨损 |
| src/east/materials.js | GLB 载入、PBR 贴图、HDR 天空和远景切换 |
| src/lakeside.js | 湖面反射、喷泉、楼阁和栈桥 |
| src/photo-facades.js | 选图对应的教学楼、宿舍、入口与主席台外观 |
| src/woodland.js | 共享的树干、树冠、垂枝、灌木和花簇模型 |
| src/planting.js | 草坪识别、补植、树干碰撞和近景草叶 |
| src/landscape.js | 树木、绿化、街道设施、运动场细节和车辆 |
| vite.config.js | 部署构建与单文件打包 |
| check.mjs | Chrome 离线交互测试与截图 |
| scripts/check-architecture.mjs | 分层依赖方向与循环引用静态检查（`npm run check:arch`） |
| ARCHITECTURE.md | 分层、依赖规则、数据流与扩展约定 |

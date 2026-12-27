# 项目架构

本项目是 Three.js 场景，不是大型游戏引擎；结构优化的目标是**改一个需求时不必横跨整个 `main.js`**。我们按“分层、解耦、数据流”的思想做了以下约束（参考 [游戏代码架构：分层、解耦与数据流](https://mrtryn.com/kb-game-architecture-layering)）。

## 分层与依赖方向

```text
                    ┌──────────────────────────┐
                    │  src/main.js              │  组合根：创建渲染器、连接各层、帧循环
                    └────────────┬─────────────┘
                                 │ 只从这里向下调用
        ┌────────────────────────┼────────────────────────┐
        ▼                        ▼                        ▼
  src/app/campus.js         src/ui/*                 src/logic/*
  静态场景装配             DOM 表现组件              会话状态、规则、查询
  (campus building)       controls / radar            state / navigation
                           building-tooltip            places
                           person-pin
        │                        │                        │
        │                        └──────────┬─────────────┘
        ▼                                   ▼
  src/*.js, src/east/*.js             src/data/*
  渲染与场景生成                      views.js / reference-layout.js
```

| 层 | 位置 | 职责 | 不负责 |
| --- | --- | --- | --- |
| 数据层 | `src/data/`、`src/east/layout.js`、`src/east/maps/` | 相机预设、按参考图提取的楼栋/道路数据、纯坐标常量 | DOM、渲染器、状态变更 |
| 规则与状态 | `src/logic/` | `state.js` 单一会话状态；`navigation.js` 移动/碰撞/落点/地名规则；`places.js` 已命名建筑拾取 | DOM、Three.js 场景对象（`places` 只做数学求交） |
| 表现层 | `src/ui/`、`src/*.js`、`src/east/*.js` | 输入适配、雷达/楼名提示/“我”标记/帮助按钮；场景几何与材质 | 不反向依赖 `app/`、`ui/`、`main.js`；`ui/` 只读状态 |
| 应用层 | `src/app/` | `campus.js` 一次性装配静态校园并返回 `eastReady` 与底图 | 不参与逐帧决策 |
| 组合根 | `src/main.js` | 创建 renderer/camera、实例化各层、暴露测试钩子、编排一帧 | 不再内联输入监听、雷达绘制、提示框逻辑或碰撞公式 |

依赖只允许朝下：`data ← logic ← ui ← app/main`，渲染模块可读 `data`/`logic`，但不能引用 `ui/`、`app/` 或 `main.js`。`node scripts/check-architecture.mjs`（或 `npm run check:arch`）会做静态检查和环路检测。

## 单一事实来源与单向数据流

```text
DOM 事件（ui/controls）
   → 只写 state：keys / stick / yaw / pitch / dirty / fly
logic/navigation.movePlayer(state, dt, …)
   → 移动 eye、写 dirty、返回地名
main 帧循环
   → 只读 state：更新相机、雾、阴影、可见性、渲染
   → 以 state 快照重绘 ui：radar.draw(state)、personPin.update(state)、tooltip.refresh()
   → 把 DOM 的 HUD 读取结果和下一帧分开，不把 DOM 值复制回逻辑
```

- 会话可变状态集中在 `src/logic/state.js` 的 `createState(eye)`，没有第二份 `yaw`/`pitch`/`person` 副本。
- 相机 `eye` 是 `camera.position` 的引用：仍是同一个 Three.js Vector 对象，状态和渲染共享同一位置。
- 输入只改状态，不直接操作场景；“我”标记、雷达、地名是派生显示，不保存独立坐标。
- `main.js` 中 `jump()` / `toggleFlight()` 是会话级转换（跳转和模式切换），所以留在组合根；具体移动、碰撞、落点搜索已交由 `logic/navigation.js`。

## 关键模块

- **`src/data/views.js`**：`createViews(east)`、`OVERVIEW_INDEX`、`EAST_GATE_VIEW_INDEX`。改机位只改数据。
- **`src/logic/state.js`**：`createState(eye)` 建会话状态；`isOverview(state)` 是唯一判定。
- **`src/logic/navigation.js`**：`createNavigation({spatial,gateBlocked,inLake})` 返回 `free/onDeck`；`movePlayer` 是步行的规则；`descendForWalk` 负责落地搜索；`zoneName` 负责地名。它从 `data/` 读取范围，从 `logic/spatial.js` 读取通行判断，碰撞数据由组合根注入，不直接 import 场景或 DOM。
- **`src/logic/places.js`**：`placeVolume/placeBox` 注册“可悬停建筑”的体量，`placeAt(raycaster)` 最邻近求交。建筑生成代码只是登记体量，查询方与生成方解耦。
- **`src/ui/controls.js`**：键盘、拖动、Pointer Lock、滚轮、触屏摇杆/升降。只改 `state` 和调用注入命令。
- **`src/ui/building-tooltip.js`**：负责 raycast → 文字提示与定位；瞬时 hover 状态只在组件内部，不污染全局状态。
- **`src/ui/radar.js` / `src/ui/person-pin.js`**：纯绘制组件，只读 state，写入自己的 canvas/DOM。
- **`src/app/campus.js`**：一次性装配校园（地形、楼栋、绿化、湖面、东门资产加载、小地图），返回 `{eastReady, chart, roadNetwork}`。
- **`src/main.js`**：现在是组合根/帧循环，不再承担输入 API、DOM 绘制和行走规则实现。

## 校园坐标与车辆寻路

- 规划图向右为 X 正方向，向下为 Z 正方向，Y 表示高度。一个场景单位约 0.78 米。地图原点和边长见 `src/data/spatial.js`。地面、雷达与测试使用 `worldToChart` 和 `chartToWorld` 换算。
- 静态物体通过 `block(x,z,w,d,a,draw,name)` 一次登记。宽度和深度都传全长，角度沿 Three.js 的 Y 轴旋转。小地图读取同一记录的可见轮廓。32 单位的网格只做候选筛选，最终在旋转矩形的局部坐标中做点或线段测试。动态人行闸机仍由步行服务逐帧查询。
- `buildCampus` 返回的 `roadNetwork()` 首次调用时建立并缓存静态图。所有静态障碍须在首次查询前登记。按 N 使用这个图生成检查图层。若支持运行时编辑，需同时重建路网和雷达图层。
- `roadNetwork().findRoute([951,558],[520,1320])` 返回东门外到南门外的路径点，坐标顺序为 X、Z。两端默认在 4 场景单位内匹配最近的可用线段，返回匹配后的中心线端点。未匹配、处于障碍物内或两点不连通时返回 `null`。每条边最多约 3 场景单位，受阻时整段剔除。宽度余量在矩形局部轴上计算。
- 车辆路径仅规划静态中心线。驾驶控制器仍需处理车身长度、动态交通和转弯。`logic/roads.js` 将 `reference-layout.js` 的道路与 `spatial.js` 中的东门车道连接成路网。地面、雷达和占地检查共享路口坐标，停车带与通行中心线分开计算。

## 为什么没有引入事件总线 / ECS

这篇思路本身强调解耦要花在真正会变的地方。本项目只有一台本地相机、少量 DOM 组件，没有联机、回滚或同屏海量实体；引入全局事件总线或 ECS 只会增加间接层。我们用更轻的对应物：

- **组合优于继承**：镜头交互按职责组合为 `radar`、`personPin`、`tooltip`、`controls` 工厂，各自只持有自己的 DOM 与瞬时状态。
- **依赖注入**：`createNavigation` 接收碰撞依赖；`createBuildingTooltip` 接收 canvas/camera/dialog；`createControls` 接收命令；这些组件无需知道场景如何搭建。
- **轻量观察者**：输入命令回调负责把 UI 事件送到状态操作；帧循环把状态推给只读表现组件。
- **数据驱动**：相机预设、建筑与路网在 `data/`；新增机位或楼栋不需要改流程代码。

## 架构检查

```powershell
npm.cmd run check:arch   # 静态检查分层依赖与循环引用（纯 Node，不需要浏览器）
npm.cmd run build        # 构建
node check.mjs           # 离线交互回归
```

`scripts/check-architecture.mjs` 的允许规则：

| 文件所属层 | 允许 import 的项目内层 |
| --- | --- |
| `src/data/**` | 无（只允许外部包） |
| `src/logic/**` | `data`、`logic` |
| `src/ui/**` | `data`、`logic`、`ui` |
| `src/app/**` | `data`、`logic`、`ui`、`app`、`render` |
| 渲染/场景模块（其他 `src/*.js`、`src/east/*.js`） | `data`、`logic`、`render` |
| `src/main.js` | 所有层（组合根） |

若以后新增系统，先遵守这张依赖表，再判断是否真的需要事件总线或组件系统。

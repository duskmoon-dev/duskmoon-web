# Duskmoon Web 数据组件统一实施计划

> 面向 Codex 的执行文档。目标仓库：<https://github.com/duskmoon-dev/duskmoon-web>。
>
> 日期：2026-11-29。源码检查基线：`main @ 9cd0c48c4dae256fbd5c08d0060d59127df8794d`，Web 2.3.0。
>
> 状态：实施计划，尚未实现。前期已检查关键源码，未运行项目构建或测试。实施时应重新核对当前分支，复用已经完成的能力。

## 0. 给 Codex 的执行要求

请在 `duskmoon-dev/duskmoon-web` 中完成本计划的第一期实现，交付 **Core／Tailwind CSS、Elements、React、Phoenix、Yew** 五层的数据组件能力。

本次目标是可实际使用的 **DataGrid + Search + Filter + 列设置 + 列级排序 + 紧凑表格 + 独立字号 + 服务端模式 + 行虚拟化**。五层共同构成同一个交付范围。

执行方式：

1. 先读当前仓库及相关目录的 `AGENTS.md`、开发说明和构建脚本，核对本计划中的源码定位与当前实现差异。
2. 把本文保存到仓库现有计划目录；若没有固定约定，使用 `docs/plans/data-components.md`。维护一份按阶段更新的完成清单与能力矩阵。
3. 优先使用纯数据、纯函数和显式状态转换；DOM、网络、生命周期等副作用集中在适配层。
4. 按 P0–P6 执行。阶段完成后继续后续阶段；不能在完成共享内核或 React 示例后把整个任务标记完成。
5. 命名和目录可按当前仓库惯例微调，但必须满足本文的功能、依赖边界、兼容性和验收要求，并记录调整原因。
6. 若环境阻止某一项验证，继续完成不受影响的工作，记录失败命令、错误、未验证范围和可复现步骤。代码存在、类型通过、浏览器行为通过需要分别说明。
7. 完成后提交变更摘要、五层能力矩阵、测试证据、迁移说明和剩余限制。发布状态必须与实现及验证状态分开记录。

## 1. 目标与范围

### 1.1 必须交付的共同基线

| 能力 | Core／Tailwind | Elements | React | Phoenix | Yew |
| --- | --- | --- | --- | --- | --- |
| 基础表格及 DataGrid 视觉规范 | 样式与 token | 接入 | 接入 | 接入 | 接入 |
| compact／default／comfortable 密度 | 样式与 token | 参数与 UI | 参数与 UI | HEEx 参数与 UI | Rust props 与 UI |
| 字号独立调整 | 样式与 token | 支持 | 支持 | 支持 | 支持 |
| 全局搜索、字段筛选、已选条件 | 样式 | 可用组件 | 可用组件 | HEEx／LiveView 接口 | 原生 Yew 组件 |
| 列显隐、重排、宽度、固定、重置 | 样式 | 支持 | 支持 | 支持 | 支持 |
| 列级排序配置、单列／多列排序 | 状态样式 | 支持 | 支持 | 支持 | 支持 |
| 分页、稳定行 ID、行选择 | 状态样式 | 支持 | 支持 | 支持 | 支持 |
| 客户端／服务端模式 | 无运行时 | 支持 | 支持 | 支持 | 支持 |
| 固定行高的行虚拟化 | 布局规则 | 支持 | 支持 | 浏览器端支持 | 浏览器端支持 |
| 受控状态、序列化及恢复 | 不持有行为状态 | 支持 | 支持 | 支持 | 支持 |
| 文档、可运行示例、回归验证 | 必须 | 必须 | 必须 | 必须 | 必须 |

表中的“支持”包括公开入口、真实交互、状态回传、示例和验证，不以组件名称、类型声明或占位按钮代替。

### 1.2 第一阶段的边界

本次新增的共同基线优先完成固定行高的行虚拟化、服务端页码分页和常用字段筛选。列虚拟化、无限游标加载、任意嵌套 AND／OR 条件编辑器、透视分析、全套单元格编辑／剪贴板／撤销体系属于后续扩展。

Elements 已经提供或公开的高级能力仍须保留并做受影响回归；不能因它们不在共同基线内而删除或降级。基础 Table 的已有展开、自定义渲染、summary 等能力也需登记兼容。

本次实现限定于 `duskmoon-web`。数据协议要便于其他语言后续接入，但不扩展为 Flutter 仓库改造，也不修改现有图表可视化协议。

## 2. 已确认的源码基线

以下是编写计划时的源码观察，实施前应复核。它们说明迁移起点，不代表运行时能力已经通过验证。

| 范围 | 已确认现状 | 实施含义 |
| --- | --- | --- |
| React `Table` | 自行使用 `filter`、`sort`、`slice`；排序取一个有效列；当前页逐行渲染 | 建立 TanStack 行为层，明确服务端模式；保留旧 API 映射 |
| React `DmProTable` | 标题／工具栏包装 `DmTable`，Columns 按钮尚无实际设置动作 | 将列设置、搜索、筛选与 DataGrid 状态接通 |
| React `DmSearch`／`DmQuery` | 已有查询表单；`DmQuery` 是对 `DmSearch` 的配置转换 | 复用 UI，统一状态；不要把它当成 TanStack Query |
| Elements ProDataGrid | 已有自研排序、过滤、分页、虚拟滚动及更多模块 | 渐进接入共享内核，登记现有功能和公共 API |
| Elements 公共导出 | `SortEngine`、`FilterEngine`、`VirtualScroller`、`QuickFilter`、`Pagination`、`AdvancedFilter` 等已导出 | 内部替换不能直接删除公开类、方法、类型与事件 |
| Phoenix | 原生 HEEx Table／FilterGroup；已有 Form、Chat 和 Visualization 的 React 接入 | 新增完整 DataGrid HEEx API 与独立浏览器入口 |
| Yew | 原生 Table／FilterGroup，目前主要提供外观和 children 容器 | 新增数据驱动组件与窄 JS／WASM 适配，不把 CSS Grid 当 DataGrid |
| Core CSS | `table.css` 与 `table.ts` 的 compact 字号、comfortable 间距存在差异 | 统一样式来源或生成结果，增加跨入口检查 |
| React 大小映射 | small／large 映射 `table-sm`／`table-lg`，检查的两个 Core table 样式文件未定义它们 | 核对实际消费链，修正映射并兼容已有参数 |
| 共享引擎 | 已有 `visualization-core`，职责是图表数据／几何布局 | 新建独立数据表格模块，不混入图表引擎 |

关键源码与官方文档见第 15 节。普通 `overflow`、无限追加 children、LiveView stream 均不能作为已经实现虚拟化的证据。

## 3. 架构与依赖边界

### 3.1 分层

| 层 | 建议位置／入口 | 责任 |
| --- | --- | --- |
| 协议及 fixtures | `specs/data-grid/v1/` | 跨语言的字段、查询、展示、选择及事件语义；共享测试数据 |
| Core 样式 | 现有 `packages/css/core/` | 表格 token、密度、字号、列头及工具栏视觉 |
| 数据内核 | 新增 `packages/engines/data-grid-core/` | 纯数据状态转换、校验、序列化、TanStack Table 配置及模型适配 |
| 虚拟化适配 | 数据包的独立浏览器入口或各端适配目录 | 包装 TanStack Virtual；测量及观察器只在挂载后创建 |
| React | 现有 `packages/react/components/`，新增 `/data-grid` 等按需入口 | 原生 React 渲染、hooks、组合组件 |
| Elements | 现有 `packages/elements/components/pro-data-grid/` 及相关组件 | 原生元素 DOM、属性／属性值／事件适配 |
| Phoenix | `phoenix/apps/duskmoon_phoenix/` | HEEx 入口、LiveView 状态与数据协议、React island 生命周期 |
| Yew | `yew/packages/duskmoon/` 及配套 JS 桥接产物 | 原生 Yew DOM、Rust 类型与回调、批量数据／模型交换 |

目录名是实施建议，需跟随当前 workspace 和发布机制。每个新公开入口必须有类型、打包产物和独立 consumer 验证。

### 3.2 TanStack 的使用方式

- Table 提供行列模型、排序、过滤、选择、分页和列状态；Duskmoon 提供渲染与交互。不要再实现一套与 TanStack 并行的基础排序／分页算法。
- Virtual 负责可见范围与测量。纯协议入口不得在 import 时读取浏览器对象、创建观察器或启动监听。
- React 使用匹配版本的官方适配器；共享内核提供规范化选项、功能配置和状态转换，不额外创建第二个与 React hook 竞争的 table 实例。
- Elements 使用框架无关 core，经其生命周期适配。Yew 经自建桥接访问 JS 内核，Rust 保持原生渲染。
- TanStack Query 只作为可选数据源示例或独立适配。核心组件接受外部 rows、状态及回调；LiveView 驱动数据时不强制创建另一套请求缓存。
- 实施时核对 registry 中的正式版本、当前 React 兼容性和匹配版本文档，锁定所选版本及 lockfile。各 TanStack 适配器与 core 保持兼容；不能把 v8 和 v9 示例混用。本计划核对时官方 latest 文档已经展示 v9，但不据此猜测精确依赖版本。

### 3.3 必须保持的边界

1. React 不直接或间接依赖 Duskmoon Elements、其注册脚本或自定义元素标签。
2. 共享数据内核不依赖 React、Elements、Phoenix、Yew，也不持有业务请求客户端。
3. CSS Core 不承担数据处理逻辑。
4. Phoenix 的复杂 DataGrid 复用 React island，提供完整 HEEx／LiveView 使用接口。
5. Yew DataGrid 的 DOM 与 cell renderer 由 Yew 管理；TanStack 对象不直接暴露为 Rust API。
6. 各组件实例只有一个权威查询状态和一条数据处理链，避免双重分页、重复筛选或循环回传。

## 4. 统一数据与状态契约

在实现四端组件前，先确定 v1 协议、校验规则和 fixtures。协议使用可序列化纯数据，框架函数、ReactNode、Yew Html、HTMLElement 与 HEEx slot 留在本地适配层。

### 4.1 分开管理五类状态

| 状态 | 内容 | 处理原则 |
| --- | --- | --- |
| QueryState | 关键词、筛选规则、有序排序规则、分页 | 决定数据结果集 |
| ViewState | 密度、字号、列显隐、顺序、宽度、固定位置 | 改变呈现，不自动触发重新查询 |
| SelectionState | 稳定 row ID 集合及选择范围 | 与当前渲染行解耦 |
| DataResult | rows、总数或 hasNextPage、查询标识 | 与请求对应，不覆盖独立展示配置 |
| RuntimeState | 实例标识、查询／数据 revision、焦点、滚动与测量 | 不写入用户保存的视图 |

每一类状态都明确受控／非受控行为：默认值只在初始化或显式 reset 时使用；受控状态以外部传入值为准，用户动作只发一次变更请求；应用外部状态不能再次发出同一个动作形成循环。

公共视图快照包含协议版本、表格 ID 和列 schema 版本。恢复时按稳定 column ID 对齐，移除不存在的列配置，为新列补默认值，并尊重锁定列。不要把数据记录、请求标识或渲染函数持久化进视图。

### 4.2 列元数据

| 字段语义 | 最低要求 |
| --- | --- |
| ID／field／label | 列 ID 稳定，数据字段与显示标题分离 |
| valueType | 文本、数字、布尔、日期、时间戳、枚举等显式类型 |
| 显示配置 | 默认显隐、是否可隐藏、显示顺序、默认及最小／最大宽度、是否可调整宽度、固定位置 |
| 排序配置 | 是否可排序、允许方向、比较类型、默认方向／优先级、后端字段映射 |
| 筛选配置 | 是否可过滤／搜索、允许运算符、输入控件、选项来源 |
| 渲染配置 | 对齐、截断／换行等可序列化元数据；本地 renderer 由各框架注册 |

统一内部 ID 与语义，不强迫旧组件更名或采用另一框架的 callback。Elements 的 `field/header/renderer`、React 的 `dataIndex/title/render` 等通过适配保留。

### 4.3 查询语义

- v1 关键词搜索仅作用于显式可搜索字段；展示列显隐不隐式改变搜索范围。
- 字段筛选支持文本包含／等于、数字区间、枚举多选、布尔、日期区间、空值判断。首版多字段规则按 AND 组合，单字段多选采用明确的集合匹配语义。
- 明确定义 `null`、空字符串、缺失字段、`0`、`false` 的处理，不能统一按 falsy 清空。
- 日期值区分无时区日期和带时区时间戳；区间端点是否包含、空端点和非法值如何处理均写进规范。
- 文本匹配的大小写、Unicode 规范化与排序策略必须确定，并以 fixtures 固化。服务端不同数据库的 collation／搜索差异应由适配说明，不能宣称任意后端天然完全一致。
- 排序状态是有序规则数组；同值排序应稳定，服务端分页示例加入稳定 ID 作为最终 tie-breaker。
- v1 内部分页使用零基页号、正整数 pageSize；旧的一基页码 API 在边界转换。
- 复杂布尔表达式采用可扩展节点结构；本期未支持的运算符或组合应返回明确错误，不能静默忽略后展示错误结果。
- 服务端将字段 ID 映射到白名单字段和已支持运算符；UI 配置不直接成为任意 SQL 表达式。

### 4.4 事件与请求匹配

定义明确的查询变更、展示变更、选择变更、行操作、reset 和恢复事件。网络边界至少能区分 grid 实例、当前查询及具体请求；同一查询的数据更新另有顺序或版本标识。

查询 A 之后已提交查询 B 时，A 的迟到结果不得覆盖 B。实例销毁后到达的旧请求／测量回调不得影响新实例。重复应用同一结果应幂等，不重置滚动、不重复注册订阅、不再次发出相同状态事件。

标识可由应用适配层在发起请求时附加，无须要求所有业务 API 原生使用 Duskmoon 的字段名。

## 5. Core／Tailwind：密度与独立字号

### 5.1 建立表格专用语义 token

建议统一使用 `--dm-table-*` 前缀，覆盖：

| Token 语义 | 内容 |
| --- | --- |
| body font size／line height | 单元格字号与行距 |
| header font size／weight／line height | 表头排版 |
| cell padding inline／block | 水平与垂直间距 |
| row min size／header min size | 最小行高与表头高度 |
| control size／gap | checkbox、按钮、筛选控件与间距 |
| border／hover／selected／focus | 表格的主题与交互状态 |

具体名称在 P1 固定，作为四端同一公共样式协议。颜色复用现有设计 token，不创建平行主题系统。

密度与字号是两个独立维度：

- `compact`：更小留白和控件间距；建议从垂直 `0.25rem`、水平 `0.5rem` 评估。
- `default`／`comfortable`：按现有视觉基线确定并修复两种样式入口差异。
- 新的密度规则只调整空间，不暗中修改独立字号状态。
- 字号至少提供 `0.75rem`、`0.8125rem`、`0.875rem` 档位，对应根字号 16px 时的 12／13／14px；允许组件级覆盖。不能把这些值重新定义成 Tailwind 自带字号名称的含义。
- 表头可单独覆盖字号与字重；正文单元格应遵循表格字号配置，避免内部硬编码导致外部字号工具类失效。
- 用 Tailwind utilities 覆盖时，应验证实际 cascade 与生成 CSS；不能只验证 class 字符串存在。

### 5.2 修复现有入口差异

- 核对 `table.css` 与 `table.ts` 的实际导出和构建用途，统一它们输出的默认、compact、comfortable 和排序状态样式。
- 优先用一份权威 token／规则生成多个出口；若必须保留双入口，增加能检查 computed style 差异的验证。
- 为 React `size`、Phoenix `compact`、Yew `TableDensity` 和 Elements 现有变量提供清楚的兼容映射。
- 旧行为需要兼容时显式映射到 legacy 参数；新 DataGrid 的规范化配置在四端使用同一语义。
- Elements Shadow DOM 消费相同的公共变量，不依赖 Tailwind 类穿透 Shadow DOM。
- 工具栏、列菜单、排序按钮、筛选标签、加载／空／错误状态随密度协调。小字号不能导致按钮裁切、焦点环消失或表头与数据列错位。
- 窄屏下表格在容器内横向滚动，工具栏与条件标签可换行，列设置面板不超出视口；响应式布局不能静默覆盖用户选择的字号、密度或列显隐。

### 5.3 与虚拟化联动

实际行高由字号、行距、padding、控件和边框共同决定。切换密度／字号、浏览器缩放、字体加载或容器尺寸变化后，更新估算或重测；固定列的偏移与表头宽度也需同步。

固定行高模式明确采用单行或受约束内容，不允许不受控换行改变实际高度。普通 Table 可保持多行内容；如本期提供动态高度虚拟模式，必须同时实现测量与对应回归，不能只开放开关。

布局变化尽可能保持首个可见 row ID 及其相对视口位置，避免无意义地回到顶部。查询改变与样式改变要采用不同的滚动恢复策略。

## 6. 列设置与排序配置

### 6.1 列设置必须可实际操作

提供与表格实例绑定的列设置面板，支持列名搜索、显隐勾选、顺序调整、宽度调整、固定位置和恢复默认。重排除拖动外需有键盘可操作的方式。支持禁止隐藏、禁止移动或限制固定位置的列。

列的显示顺序与数据排序优先级是两个不同状态，不得混用。表头、正文、footer、空状态 colspan、固定列偏移和可见列模型必须同时遵循当前列状态。

隐藏列后可以继续保留该列的有效排序／筛选，但工具栏必须展示这些规则并允许清除；禁止让用户无法发现仍生效的隐藏条件。可搜索字段由独立配置决定。

保存与恢复使用稳定 column ID，不能按当前数组下标保存。组件提供读取／恢复快照及变更回调；由应用决定存入 URL、用户配置或本地存储，默认不要跨不同表格实例共享偏好。

### 6.2 列级排序

每列可配置可排序性、比较类型、允许方向、默认排序及优先级。默认排序仅用于初始化／reset，不在每次 rows 或 columns 更新时覆盖用户选择。

- 文本、数字、日期分别按真实类型比较，不能把所有值转成字符串排序。
- 单列排序、取消排序、多列排序均有明确动作和顺序；支持按列限制方向。
- 本地 comparator 作为本地注册函数；序列化协议使用比较策略 ID，网络边界不传函数。
- 服务端使用字段映射和有序方向列表处理全结果集，客户端仅更新状态与指示器。
- 列头提供可聚焦排序按钮、方向图标及多列优先级提示；拖动列宽／打开列菜单不得误触发排序。
- 对排序列提供正确的 `aria-sort` 及多列排序说明；不能为多个表头伪造不符合语义的单一主排序状态。

## 7. Search／Filter 组合组件

复用现有 `DmSearch`、输入控件及 FilterGroup 样式，新增或补齐独立 Search、FilterBar、FilterChips 和列设置 UI。命名按各端习惯确定，行为遵循同一个协议。

必须支持：

1. 单独使用搜索／筛选控件，也可以与 DataGrid 或其他列表组合。
2. 受控查询草稿与提交状态，按需提供立即、去抖或显式提交模式；中文输入法 composition 期间不提前提交不完整文本。
3. 字段配置驱动文本、枚举多选、数字范围、日期范围、布尔及空值控件。
4. 已选条件展示、单项清除、清除全部、恢复默认，且条件 UI 与实际查询状态一致。
5. 关键词／筛选变更时原子地重置分页，避免“旧页码请求一次、新页码再请求一次”。
6. 加载、错误、重试、空数据和“筛选后无结果”有清楚的展示与恢复路径。
7. 服务端 facet 选项或计数采用数据源返回结果；不能把当前页统计误标为全结果集统计。首版没有计数数据时不显示虚假的总计数。

首版高级条件 UI 采用常用字段规则组合即可。完整嵌套布尔条件编辑器可后续补充，但协议必须拒绝尚不支持的表达式，避免静默得到错误数据。

## 8. 数据执行模式与虚拟滚动

### 8.1 客户端模式

浏览器持有当前查询范围的完整数据。统一顺序为过滤、排序、分页，再对最终显示行模型进行虚拟化。列显隐和固定位置对应当前可见列模型。

数据与列引用、row ID、模型缓存保持稳定；输入去抖与渲染订阅范围应合理，不在每次滚动时重新过滤或排序全量数据。

### 8.2 服务端模式

由应用或数据源适配处理全量筛选、排序和分页。DataGrid 接收已处理的当前页／数据窗口，禁用相应客户端处理。不能拿服务端返回的第 2 页 20 条记录再次做分页 slice。

最低数据源契约覆盖 rows、请求对应的查询标识、加载／错误状态，以及以下一种分页信息：已知 rowCount，或未知总数但有 hasNextPage。

- 查询条件或排序改变时重置页号，清理旧查询窗口。
- pageSize 变更行为明确且只产生一次有效查询。
- rowCount 减少导致当前页越界时，校正页号并按需重新请求，不进入无限重试。
- 请求取消可以减少浪费，但仍必须校验响应对应的查询／实例标识；取消本身不能替代乱序保护。
- 虚拟器对已经持有的页／窗口工作；普通分页模式不把后端 rowCount 当成所有行已加载。
- 公开数据源接口不要绑定具体 HTTP 客户端、TanStack Query、数据库或业务认证方式。

### 8.3 选择状态

采用稳定 row ID。服务端翻页后可以保留显式选中的 ID；显示选中记录对象时只返回实际已知数据，不编造未加载记录。

首版的全选必须说明作用域，例如“当前页”。“所有符合条件的数据全选”需要查询级选择协议与后端支持，不得用当前页 ID 集合冒充。

### 8.4 行虚拟化

首版在四端提供固定行高的行虚拟化，支持配置视口高度、overscan 和定位行。只挂载可见区与缓冲区，并通过完整滚动几何保持正确 scrollbar。

- 可见索引必须映射到经过当前过滤／排序／分页后的行模型。
- 排序和筛选后仍以 row ID 作为身份，不以数组下标作为记录身份。
- 字号、密度、列宽、容器变化时重新同步布局；固定行高模式不得被单元格内容暗中撑高。
- 必须保留的编辑草稿或选择状态存放在 row ID／column ID 对应的外部状态中；不能假设卸载的虚拟行会保留组件局部状态。
- 当前焦点行被卸载或列被隐藏时有明确的保留／恢复策略；不能让焦点随机落到另一条记录。
- 滚动不得触发网络查询，除非使用明确启用的后续增量加载模式。
- Virtual 的 DOM 观察器、滚动监听与订阅在卸载时释放。

## 9. 四端具体实施

### 9.1 React

在现有组件包新增明确的 DataGrid 按需入口及相关组件／hooks，保留基础 Table 的轻量用途。

交付：

- 原生 React DataGrid，支持本计划的列模型、查询状态、展示状态、选择和数据模式。
- Search／FilterBar／FilterChips／ColumnSettings 的独立和组合用法。
- `DmTable`／`DmProTable` 逐步接入同一行为层，Columns 按钮、工具栏和分页状态形成完整链路。
- 明确一个分页器／状态 owner，修正内层 Table 与外层分页器重复管理的风险。
- 自定义 header／cell renderer 保留 ReactNode 能力；定义渲染值与用于排序／筛选的原始值的区别。
- 通过 `/table` 使用基础表格时，不强制加载 DataGrid、Query、Elements 或其他框架运行时。
- 浏览器挂载前导入模块安全，SSR 导入不访问 `window`；有需要时采用稳定的首屏占位或非虚拟初始渲染。

### 9.2 Elements

以现有 `el-pro-data-grid` 为迁移起点，保留标签和对外使用方式。根据当前组件目录补齐独立的搜索／筛选／列设置能力。

交付：

- 属性、JS properties、方法、事件与规范化协议之间的映射；复杂对象经 property API 传递，字符串 attribute 使用有文档的序列化方式。
- 统一密度／字号变量进入 Shadow DOM，表头与单元格使用同一列模型。
- 原有排序／过滤／分页／虚拟化实现逐步接到共享行为层，同一实例不得重复执行旧链路和新链路。
- 已公开的引擎类／类型／方法提供兼容实现或明确弃用路径；保留实际调用行为，不能仅保留空导出骗过编译。
- 已有编辑、分组、展开、导出、状态保存等高级模块建立覆盖清单，验证本次改动影响；未完成替换的高级模块通过明确边界继续工作。
- 注册入口、聚合包和独立 leaf package 都可以使用；卸载／重挂载不重复订阅。

### 9.3 Phoenix

普通 Table、Search、Filter 和分页继续提供原生 HEEx／LiveView API。复杂 DataGrid 新增公开 HEEx 组件与独立浏览器 feature 入口，例如 `duskmoon_phoenix/react-data-grid`；名称按仓库惯例最终确定。

复用现有 React Visualization hook 的实例 ID 路由、revision、事件、销毁及重连模式，但针对表格查询与数据状态补齐协议。

状态所有权：

- LiveView／业务层持有权限、已提交查询、服务端数据和分页信息。
- 浏览器持有虚拟窗口、测量、滚动位置、焦点和本地输入草稿。
- 展示配置可以由浏览器管理或受控同步，但不把每次滚动、每个像素的列宽拖动上送服务器。

必须完成：

1. HEEx 声明列元数据、密度、字号、默认展示与排序配置；提供查询、展示、选择、行操作的事件回传。
2. 服务端模式示例包含搜索、筛选、排序、翻页和响应标识，应用不必手写 React。
3. React 只拥有指定 mount 子树；LiveView patch 与 React DOM 所有权分离。
4. 数据通过明确的 snapshot／事件通道更新，不能依赖更新被忽略 DOM 内部的属性来触发同步。
5. 断连时有明确交互策略，重连重新同步当前状态；旧响应和旧实例事件不会覆盖新实例。
6. renderer／formatter 通过客户端注册 ID 接入；Elixir 函数和 HEEx slots 不跨 JSON 边界变成 React renderer。
7. React 依赖继续按独立 feature 入口加载；普通 HEEx Table 不强制依赖 React DataGrid。
8. 提供 Storybook 示例和生命周期／乱序／重连测试。

### 9.4 Yew

保留原生基础 Table，新增数据驱动 DataGrid 及原生 Search／Filter／列设置组件。

Rust 提供类型化的列配置、查询／展示／选择状态及 Callback；Yew 独占表头、行、单元格和控件 DOM。共享 JS 内核负责派生数据模型与虚拟布局，不挂载 React 或 Custom Elements 代替原生 Yew 实现。

JS／WASM 边界要求：

- 用少量操作完成创建、批量更新数据投影、应用状态、执行动作、订阅模型快照、测量和销毁。
- Rust 保留原始业务记录和返回 Html 的 renderer；JS 只接收用于搜索／过滤／排序的必要字段投影及稳定 row ID。
- JS 返回可见 row ID、列 ID、位置和必要元数据；Yew 按 ID 找到记录并渲染。
- 数据变化批量同步；滚动只交换可见范围及布局变化，不逐单元格跨 WASM 调 accessor，也不每次复制全量数据。
- 受控状态回传无循环；重复 revision 幂等；卸载释放桥接实例、订阅和观察器。

打包是 Yew 交付的一部分：

- 为 npm 消费者提供标准 ESM 引擎入口。
- 为 Cargo／Trunk 提供由同一共享源码生成的、自包含 ESM 桥接产物，随 crate 分发；默认产物不残留要求纯 Trunk 消费者自行解析的 `@tanstack/...` 裸导入。
- JS 桥接产物不维护第二份手写数据算法，记录 engine／schema 版本，检查生成结果与源码一致，保留依赖许可信息。
- 从实际 `cargo package` 产物建立独立 consumer 验证，不以 workspace path dependency 成功代替可发布验证。
- 浏览器代码按目标条件隔离；保持当前受支持的非浏览器编译／测试路径。本任务不把尚未实现的完整 Yew SSR 当作已支持能力。

## 10. 兼容迁移策略

先建立兼容清单，再替换内部实现。至少包含：

| 兼容面 | 要求 |
| --- | --- |
| React 旧 Table／DmTable／DmProTable props | 列字段、render、分页、选择、展开、summary、sort direction 保持有记录的映射 |
| React 大小参数 | small／middle／large 映射到规范化密度，旧消费者无静默失效 |
| Elements 标签／attributes／properties／events | 名称、负载和触发时机有明确兼容 |
| Elements 引擎公共导出 | 旧 consumer 实际调用通过；不能删符号或保留无行为壳 |
| Phoenix compact／slots／stream | 原生 Table 行为保持；stream 与虚拟化明确区分 |
| Yew TableDensity 与 children | 轻量 Table 保持可用，DataGrid 提供新的数据驱动入口 |
| 保存视图 | 按版本及列 ID 恢复，兼容缺列、新列和默认值变化 |

公共 API 如确需变更，记录原因、替代方式和迁移说明。不要为了内部类型统一要求四端共享 React renderer 或 JS 对象实例。

迁移期间用旧 consumer fixtures 验证，不仅测试新 API。为旧功能保留的兼容入口应在代码中标明用途和维护边界。

## 11. 实施阶段与完成条件

| 阶段 | 工作 | 完成条件 |
| --- | --- | --- |
| P0：复核基线 | 阅读当前指令、枚举五层已有 API／功能、核对 TanStack 版本、记录基线构建状态 | 基线清单、依赖方案和兼容矩阵明确 |
| P1：协议与样式 | 定义 v1 状态／事件／列语义及 fixtures；统一 token、密度、字号和旧参数映射 | 协议可校验；CSS 两种入口结果一致；五层的配置映射确定 |
| P2：共享内核 | 实现状态纯函数、TanStack 配置、client／server 模式、序列化、虚拟化适配及窄桥接 API | 不依赖渲染框架；算法／状态／乱序处理通过有意义的测试 |
| P3：React 与 Elements | 接入真实组件、搜索／筛选／列面板、排序、虚拟化和旧 API | 两端独立 consumer 可运行；旧功能回归；React 边界检查通过 |
| P4：Phoenix 与 Yew | HEEx／LiveView bridge、Rust 原生组件与桥接、实际打包产物 | 两端均能完整操作共同基线，生命周期和产物消费通过 |
| P5：联合验收 | 四端共享 fixtures、视觉与交互、服务端模式、性能和可访问性 | 第 12 节矩阵逐项给出证据，不存在未标明的功能空缺 |
| P6：文档与交付 | 示例、迁移说明、构建顺序、exports、包清单、版本／发布配置 | 新包能被实际打包消费；完整交付报告 |

P1 协议固定后，样式工作与适配层准备可以并行。P2 窄接口固定后，React／Elements 和 Phoenix／Yew 可分别推进；最终 P5 必须联合运行，不能用单端成功代替四端完成。

## 12. 验证矩阵

### 12.1 行为及边界

| 场景 | 验收要求 |
| --- | --- |
| 四端共享 fixture | 相同输入和操作序列得到相同的查询状态、row ID 顺序、分页信息；服务端示例遵守声明的比较语义 |
| 类型和空值 | 覆盖中文、Unicode、数字、日期、重复排序值、null、空字符串、0、false；不丢失有效筛选值 |
| 列排序 | 按列禁用、方向限制、默认排序、取消排序和多列优先级正确；不按数字字符串错误排序 |
| 列设置 | 显隐、重排、宽度、固定、锁定和 reset 可操作；表头／正文／footer 同步 |
| 旧视图恢复 | 新增／删除列后正确恢复；未知字段不污染当前状态；两个 grid 的偏好互不覆盖 |
| 搜索输入 | IME、去抖、Enter 提交、clear／reset 不重复提交；原子重置分页 |
| 服务端第 2 页 | 后端返回 20 条就展示 20 条，不二次 slice；筛选与排序作用于后端全结果集 |
| 乱序与错误 | A 后发起 B，A 最后返回仍只展示 B；错误／重试／空结果／未知总数／总数减少均有定义 |
| 选择 | 稳定 row ID 保持选择；分页切换不串行；当前页全选不冒充全结果集全选 |
| 受控更新 | 外部状态应用不循环回调，不覆盖用户合法展示配置；默认值不反复重置 |
| 实例生命周期 | 重复更新幂等；销毁后异步回调无效；重挂载只有一个有效实例，无重复监听 |
| Phoenix 重连 | 服务端更新不覆盖 React 子树；重连恢复；旧查询响应不覆盖当前查询；滚动不产生持续 LiveView 请求 |
| Yew renderer | Rust Html renderer 可交互，排序后不串记录；需要跨虚拟卸载保留的状态按稳定 ID 管理 |
| 旧消费者 | 旧 React props、Elements 公共类／方法、Phoenix Table、Yew Table 的受影响行为通过 |

### 12.2 样式与虚拟化

- 至少覆盖三种密度与 12／13／14px 等效字号的组合；表头、正文、checkbox、按钮和焦点环不裁切。
- 校验 CSS／TS 两种 Core 入口的 computed styles；校验 Elements Shadow DOM 和其他框架使用相同 token 的结果。
- 滚动到中段后切换密度／字号、修改列宽、调整列显隐、缩放或 resize，不能重叠、产生异常空白或定位到错误记录。
- 固定列与横向滚动、表头、选择列、列重排组合正确。
- 覆盖窄屏布局：页面不被整张表格撑宽，工具栏可操作，弹层和列设置面板保持在视口内。
- 浏览器加载字体后重新同步布局；如支持动态高度／展开行与虚拟化的组合，为该组合增加实际测量测试。
- 至少在 Chromium 和 Firefox 执行关键表格与虚拟滚动浏览器检查，针对测量差异记录证据。

### 12.3 性能与可访问性

使用确定种子的 10,000 行和 100,000 行、至少 12 个混合类型列的简单 fixture，在生产构建下记录环境、挂载行数、首次显示、搜索／排序及滚动表现。这些规模是验收输入，不是已验证性能承诺。

大数据虚拟化验收使用本地完整数据，关闭分页或将 pageSize 设为对应数据规模，确保未筛选时进入虚拟器的最终行模型实际包含全部测试记录；不能由默认分页先截成几十行后宣称大数据验收通过。普通分页与服务端分页另行验证。

确定性门槛：

- 挂载行数与视口／overscan 相关，不随总行数线性增长；容许明确的焦点保留等额外行，并记录上限。
- 滚动不重新处理全量查询、不在 JS／WASM 间复制全量数据、不无故请求服务器。
- 搜索输入反馈与昂贵计算解耦；按实际 profile 修复阻塞，不通过跳过正确性逻辑换取演示速度。
- 键盘可以完成排序、筛选、列设置、选择和关闭弹层；拖动功能有键盘替代。
- 虚拟行拥有正确的记录身份、焦点策略及必要的行／列数量与位置语义。
- 只声明已实际实现的 table／grid 角色和键盘交互，不用一个 `role=grid` 代替完整交互模型。

### 12.4 构建与独立消费

以执行时仓库实际命令为准，至少覆盖：

| 范围 | 验证 |
| --- | --- |
| 根 workspace | 锁文件安装、相关包构建／测试、`bun run verify:react-boundary` |
| Core／引擎 | 类型／纯函数／契约 fixtures／SSR 安全导入／CSS 结果 |
| React／Elements | 组件行为、浏览器测试、旧 consumer、按需入口与实际 npm 包内容 |
| Phoenix | format、依赖锁、ExUnit、JS hook、Storybook／LiveView 场景、npm assets 与 Hex 包内容 |
| Yew | 现有支持目标的 Cargo 检查／测试、WASM／Trunk 构建、`cargo package` 产物独立消费 |
| 发布编排 | 构建顺序、exports／types、workspaces、包清单、统一版本脚本、所需 JS 产物及许可 |

基线 root `AGENTS.md` 要求 Bun 1.4.0，并列出了 `bun run build:packages`、`bun run test:packages`、`bun run check:impacted origin/main` 等命令。Phoenix 当前建议在 `phoenix/` 运行 `mix deps.get --check-locked`，再运行 `MIX_ENV=test scripts/with-precompiled-toolchain.sh mix test`。执行前核对当前脚本；修改依赖后同步 lockfile，再验证 frozen install。

不要为了通过检查删除测试、降低既有门槛或把未运行项写成通过。避免机械增加与实现逐行镜像的测试，优先验证实际行为、边界和兼容消费者。

## 13. 文档、示例与工程交付

至少提供以下可运行示例，四端可共享 fixture 和操作说明：

1. 本地数据：关键词、字段筛选、排序、分页、行选择。
2. 密集信息表：compact、独立小字号、列显隐、重排、宽度和固定列。
3. 服务端数据：延迟／乱序响应、错误重试、未知总数或总数变化。
4. 大数据：行虚拟化，滚动中切换密度和字号。
5. 自定义单元格与视图状态保存／恢复。

工程改动需覆盖实际存在的 workspace 与发布入口，重点核对：

- `package.json`、`bun.lock` 和各相关 manifest。
- `scripts/js/workspace.mjs` 的构建／测试顺序。
- `scripts/js/react-boundary.mjs` 的依赖边界覆盖。
- `docs/package-inventory.json`、版本同步及发布打包规则。
- Elements leaf／register／聚合导出、React 子路径导出和类型。
- Phoenix npm exports、Hex assets、Storybook、bridge 文档。
- Yew Cargo feature／package include、生成 JS 文件、WASM 消费说明。

具体文件以当前仓库为准。新增包遵循仓库的统一版本策略，不能只在源码 workspace 中可用而缺失发布产物。

## 14. 完成定义与交付报告

最终报告必须包含以下内容：

- [ ] Core token、密度和独立字号已统一，旧大小参数有兼容映射。
- [ ] Elements、React、Phoenix、Yew 都有可运行的数据组件入口。
- [ ] 关键词、字段筛选、条件标签与查询状态真实连接。
- [ ] 列显隐、顺序、宽度、固定和重置可操作。
- [ ] 列级排序配置、单列／多列排序及服务端映射可用。
- [ ] 客户端／服务端数据模式明确，无重复处理。
- [ ] 行虚拟化与字号／密度／列变化正确联动。
- [ ] 受控状态、稳定 ID、选择语义和响应乱序处理有验证。
- [ ] 旧公共 API 和 Elements 原有受影响能力完成回归。
- [ ] React 不依赖 Elements；Yew 的 DOM 由原生 Yew 渲染。
- [ ] Phoenix mount／update／destroy／reconnect 完整。
- [ ] 四端实际打包 consumer、示例、文档、版本及包清单齐全。
- [ ] 每项测试标明通过、失败或环境阻塞，并附复现方式。

报告按五层列出新增／升级入口、实现路径、兼容方式与验证证据。明确列出后续扩展和任何尚未完成的基线项；存在未完成基线项时不得标记整个计划完成。

## 15. 核对来源

以下仓库链接固定在本计划的检查 SHA。实施时先对比最新分支。

### 仓库与工程约束

- [检查基线提交](https://github.com/duskmoon-dev/duskmoon-web/commit/9cd0c48c4dae256fbd5c08d0060d59127df8794d)
- [AGENTS.md](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/AGENTS.md)
- [README 与包分层](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/README.md)

### Core、React 与 Elements

- [Core table.css](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/css/core/src/components/table.css)
- [Core table.ts](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/css/core/src/components/table.ts)
- [React table class 映射](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/react/components/src/classes/table.ts)
- [React Table 实现](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/react/components/src/components/table/Table.tsx)
- [React DmTable](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/react/components/src/components/dm-table/DmTable.tsx)
- [React DmProTable](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/react/components/src/components/dm-pro-table/DmProTable.tsx)
- [React DmSearch](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/react/components/src/components/dm-search/DmSearch.tsx)
- [React DmQuery](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/react/components/src/components/dm-query/DmQuery.tsx)
- [Elements ProDataGrid](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/elements/components/pro-data-grid/src/pro-data-grid.ts)
- [Elements ProDataGrid 公共导出](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/elements/components/pro-data-grid/src/index.ts)
- [Elements 列／排序类型](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/packages/elements/components/pro-data-grid/src/types.ts)

### Phoenix 与 Yew

- [Phoenix 原生 Table](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/phoenix/apps/duskmoon_phoenix/lib/duskmoon_phoenix/component/data_display/table.ex)
- [Phoenix React Visualization 生命周期参考](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/phoenix/apps/duskmoon_phoenix/assets/js/react_visualization/index.js)
- [Yew 原生 Table](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/yew/packages/duskmoon/src/components/table.rs)
- [Yew FilterGroup](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/yew/packages/duskmoon/src/components/filter_group.rs)
- [Yew 现有 wasm-bindgen 服务边界参考](https://github.com/duskmoon-dev/duskmoon-web/blob/9cd0c48c4dae256fbd5c08d0060d59127df8794d/yew/packages/code-engine/src/service.rs)

### 官方技术依据

- [TanStack Table Overview：headless 与框架无关 core](https://tanstack.com/table/latest/docs/overview)
- [TanStack Table Column Filtering：客户端与服务端模式](https://tanstack.com/table/latest/docs/framework/react/guide/column-filtering)
- [TanStack Table Virtualization：行模型与渲染窗口的边界](https://tanstack.com/table/latest/docs/framework/react/guide/virtualization)
- [TanStack Virtual Introduction](https://tanstack.com/virtual/latest/docs/introduction)
- [TanStack Query Overview：可选服务端状态层](https://tanstack.com/query/latest/docs/framework/react/overview)

本计划的目录命名、状态契约、token、阶段和验收要求属于设计决定；源码现状与第三方库事实以上述来源为依据。Codex 需在执行时记录实际采用的版本、当前 HEAD 和任何必要调整。
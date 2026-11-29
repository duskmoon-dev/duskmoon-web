# DateTimePicker 与 DateTimeRangePicker

设计提案 · 2026-11-29

Elements Playground 的 Custom Element 演示确定了 React、Phoenix 和 Yew 的交互。三端使用 Duskmoon Core 的日历、输入及按钮样式，由 Day.js 处理日期解析、月份切换和时段比较。Fusion 仅供功能和交互流程参考。[Elements 演示](../../../../../apps/elements-playground/date-time-picker.html)

## 实现选型

| 方案 | 取舍 |
| --- | --- |
| 原生 React 新组件，共用弹层、日历和时间列 | 两个组件可共享确认、校验和表单契约。需要提取少量内部面板逻辑。 |
| 给现有 `DatePicker` 和 `DatePicker.RangePicker` 加 `showTime` | 入口接近 Fusion。当前范围组件是原生输入组合，需要引入弹层，同时照顾旧组件的提交规则。 |
| 在表单中组合现有 `DatePicker` 与 `TimePicker` | 复用成本低。每个控件各自打开和提交，范围需要四个输入。 |
| 使用浏览器原生 `datetime-local` | 浏览器负责输入和表单校验。范围关联、禁选时间与面板外观受浏览器能力限制。 |

React 组件计划从 `@duskmoon-dev/components` 包根和 `@duskmoon-dev/components/date-time-picker` 导出两个组件和对应类型，并提供 React Docs 演示。Core 已提供日期时间样式，React 构建已包含 Core CSS，可在新组件范围内复用样式和主题 token。[Core 样式](../../../../../packages/css/core/src/components/datepicker.css#L523) · [React CSS 构建](../../../../../packages/react/components/scripts/build-css.ts)

Fusion 的 `DatePicker2 showTime` 将日期和时间放在同一个面板，以确定按钮提交。带时间的 `DatePicker2.RangePicker` 根据当前输入框切换编辑端点，共用日历与时间列，并标记起点、终点和区间。Duskmoon 采用这一布局，范围必须完整且有序才会一次提交。两个端点显式切换，选日、选时间和预设都只更新草稿。[Fusion 1.27.34 Picker](https://cdn.jsdelivr.net/npm/@alifd/next@1.27.34/es/date-picker2/picker.js) · [RangePanel](https://cdn.jsdelivr.net/npm/@alifd/next@1.27.34/es/date-picker2/panels/range-panel.js) · [示例](https://github.com/alibaba-fusion/next/blob/d5582ba6e5a70978bd5b90cb77d9420a333df788/components/date-picker2/__docs__/demo/show-time/index.tsx)

## 交互与布局

- 单值和范围都把清空及日历按钮放在输入框右侧。范围的开始与结束可分别编辑并共享外框，窄屏在框内换行。点击输入或日历按钮、在输入按下 `ArrowDown`、或开始键入时打开弹层。指针编辑时保留输入光标，键盘可主动进入面板。
- 宽屏把日历和滚动时间列并排放在同一弹层内，窄屏上下排列。范围弹层顶部显示开始与结束两个端点切换按钮，各自显示当前草稿。切换端点后显示该端点的月份和时间，未选时显示另一端点所在月或今天所在月。共用日历根据草稿显示起点、终点和区间填充，同一天的两个端点共享一个日标记。
- 点击月份标题打开可翻页的年份网格。选年只改变正在浏览的日历月份，保留当前月份或移到允许的边界月份。方向键可移动年份焦点，`Escape` 返回日期网格。
- 选日期时保留该端点已有的时间。首次选日以该端点的 `defaultTime` 初始化，默认是 `00:00:00`。选择日期后可以编辑时间；开始与结束的时间互相独立，选日后继续编辑当前端点。
- 底部提供取消和确定。可选的“现在”和预设填入草稿。输入框内的 `Enter` 尝试确认整个值，格式错误或不完整时显示编辑提示。范围仅缺另一端点时，`Enter` 将焦点移到待填端点。日历或时间列中按 `Enter` 选择当前项。
- 确定提交有效草稿并关闭。取消、`Escape`、点击外部或焦点离开整个组件时丢弃草稿。确定、取消和 `Escape` 将焦点还给打开弹层或最后编辑的输入，点击外部或 Tab 离开时保留用户的新焦点。点击任一端点属于弹层内交互。
- 允许清空时，清空按钮直接提交空值并关闭。禁用状态阻止打开、编辑和清空。表单重置关闭弹层并清除草稿，非受控值恢复为初始 `defaultValue`，受控值由调用方随表单一起重置。

## 值与公共接口

```ts
type DateTimeValue = string; // YYYY-MM-DDTHH:mm:ss
type DateTimeRangeValue = readonly [DateTimeValue, DateTimeValue];

type DateTimeChange = (value: DateTimeValue | null, text: string) => void;
type DateTimeRangeChange = (
  value: DateTimeRangeValue | null,
  text: readonly [string, string],
) => void;
```

- `value` 和 `defaultValue` 接受上述值或 `null`。省略 `value` 使用非受控模式，`value={null}` 表示受控空值。`onChange` 只在确认或清空导致规范值变化时触发。范围草稿可只有一个端点，事件中的非空范围始终包含两个端点。外部受控值在编辑期间实质变化时，以新值重新初始化草稿。
- `open`、`defaultOpen`、`onOpenChange` 沿用 React 选择器约定。通用属性沿用 `size`、`status`、`disabled`、`allowClear` 和根 `HTMLDivElement` 引用。输入支持单值 `inputProps`，范围支持 `startInputProps` 与 `endInputProps`，可分别指定 `id`、`name`、`placeholder`、`autoComplete` 和 ARIA 属性。
- 值采用固定宽度的公历本地日期时间。显示用空格连接日期与时间，表单值用 `T`。文本可输入两种分隔方式，省略秒时补 `00`。`precision` 默认为 `second`，`minute` 隐藏秒列并要求秒为零，规范值始终保留秒。对输入做严格的日期和时间解析，拒绝无效日、`24:00`、偏移量和 `Z`。该值表示墙上时钟读数，日期校验和比较独立于浏览器时区与夏令时。
- `min` 和 `max` 是包含边界的完整日期时间。`disabledDate(date, endpoint)` 接收 `YYYY-MM-DD`，`disabledTime(date, endpoint)` 返回现有 `TimePicker` 的 `DisabledTimeConfig`。单值的 `endpoint` 为 `undefined`，范围为 `start` 或 `end`。键入、面板选择、“现在”和预设走同一套校验。日期层处理日期禁选，时间层处理边界日与时间列约束。只有同时满足约束且 `start <= end` 的范围可提交。同一时间可作为两个端点，颠倒的草稿保留并提示修正。
- 单值 `defaultTime` 接受时间字符串，范围接受 `[startTime, endTime]`。`presets` 沿用 `{ label, value }`，其中值对应单值或完整范围。`showNow` 用于单值，取浏览器当前的本地日期时间，按当前精度填草稿。第一版使用固定显示格式和连续时间列。
- 范围预设也接受 `{ days, daysAgo }`，由浏览器按本地自然日计算。`daysAgo` 默认是零，范围末日为今天。数字预设包含末日，`Yesterday` 使用 `{ days: 1, daysAgo: 1 }`。这些选项更新草稿，应用后才发送完整范围。
- 使用 `name` 时，表单提交已确认的规范值，范围使用两个独立名称。可编辑文本框负责标签、焦点和原生校验，隐藏字段负责序列化。启用 `required` 时，以已确认值判定必填状态。空字段序列化为空字符串，禁用字段遵循浏览器的表单规则。未确认的草稿仅用于编辑。

## 实现边界

1. `@duskmoon-dev/core/date-time-picker` 提供浏览器控制器，复用 Playground 确定的日历网格和时间列。它管理草稿、校验、弹层、键盘焦点和原生表单提交。Day.js 随该入口打包，三端使用相同的日期计算与样式。
2. React 通过组件属性与引用接入控制器，Phoenix 通过 HEEx 与 LiveView Hook 接入，Yew 通过类型化 Rust 属性与浏览器模块接入。各端负责应用状态、回调与业务事件。
3. 使用非模态原生 Popover，两个输入和快捷按钮共用一个弹层。定位跟随输入框并适应视口，响应式样式仅作用于新组件。[Core 交互约定](../../../../../apps/css-docs/src/content/docs/en/components/datepicker.mdx#L92)

## 验收

- 单值与范围覆盖受控、非受控和受控空值，确认只提交一次，关闭后重开以当前已确认值为准。外部受控更新、清空、禁用、原生表单提交及重置均有回归用例。
- 覆盖闰日、错误日期、分钟精度、边界时刻、独立端点时间、同日逆序和跨日范围。在不同时区运行日期值校验，验证同一墙上时钟读数保持一致。
- 浏览器验证日历方向键、`Home`、`End`、`PageUp`、`PageDown`、时间列方向键与单列 Tab 停靠点。检查弹层的可访问名称、焦点与选中态，验证 `Escape`、外部点击、两个端点切换和表单提交。
- 在宽屏及约 `360px` 视口验证布局，在滚动容器中验证弹层位置与可见范围。检查实际 Duskmoon 主题切换和当前日期的 SSR 水合。
- 分别验证 npm 根入口和子路径的类型与导入，执行 `bun run build:packages @duskmoon-dev/components`、`bun run test:packages @duskmoon-dev/components`、`bun run verify:react-boundary` 和 `bun run build:apps @duskmoon-dev/react-docs`。现有 DatePicker、TimePicker 和 Calendar 测试作为回归检查。

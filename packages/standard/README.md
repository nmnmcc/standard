# @nmnmcc/standard

Standard 设计语言在 `effect/ui` 上的实现。一个包，按模块组织，和 `effect` 一样：

| 模块 | 入口 | 内容 |
| --- | --- | --- |
| `Standard` | `@nmnmcc/standard`、`@nmnmcc/standard/Standard` | 语言本身：网格、字体、平涂色、文字、表单、视图切换的方向 |
| `Ui` | `@nmnmcc/standard`、`@nmnmcc/standard/Ui` | 用这门语言写的交互组件；它的 `s` 是 `Standard` 的全部构建器加上组件 |
| `Palette` | `@nmnmcc/standard`、`@nmnmcc/standard/Palette` | 配色算法：由色相算出鲜活且可读的颜色 |
| `Extend` | 只有 `@nmnmcc/standard/Extend` | 给上层留的门，不从主入口导出：不导入它的页面离不开这套系统 |

样式表只有一份：`@nmnmcc/standard/standard.css`，语言和组件都在里面。

```ts
import "@nmnmcc/standard/standard.css"
import { Standard, Ui } from "@nmnmcc/standard"
```

## 源码结构

每个组件一个文件夹，构建器和它的样式表放在一起；文件夹名就是 `s.` 后面的名字。

```
src/
  index.ts          主入口：Standard、Ui 两个命名空间
  Standard.ts       把 standard/ 里的构建器组装成语言的 s
  Ui.ts             在其上加入 ui/ 里的组件
  Extend.ts         给上层留的门
  Node.ts           构建器接收和返回的节点
  standard/         语言
    tokens/         tokens.ts 令牌的 Schema 与 travel；classes.ts 令牌对应的类；tokens.module.css
    page/           page，以及重置、字体、换页时窗口的移动
    layout/         section、grid、col、stack、row、rule
    text/           text、em、code、listing、link、br
    colour/         配色算法：由色相算出色板
    icon/           icon，以及图标集（Material Symbols）
    list/  image/  table/  button/
    field/          field、textarea、select
    form/
  ui/               组件，一个一个文件夹
    control/        所有组件共用的：按压/聚焦/禁用的交互模型、原生单选组、线路颜色
    modal/          sheet 和 dialog 共用的部分
    arrow/ avatar/ board/ bullet/ card/ carousel/ check/ choice/ dialog/
    disclosure/ flap/ key/ menu/ navigator/ notice/ options/ pager/ pagination/
    popover/ progress/ route/ sheet/ skeleton/ slider/ tabs/
    tag/ tile/ toasts/ toggle/ trail/
test/
  Standard.test.ts  Ui.test.ts
```

例如 `s.navigator` 在 `src/ui/navigator/navigator.ts`，样式在旁边的 `navigator.module.css`。
每个文件导出一个以 `h` 为参数、返回构建器的函数，`Standard.ts` / `Ui.ts` 把它们展开成 `s`。

样式表之间的约定（测试会检查）：

- 一个类只在一份样式表里定义，就是它所属组件的那一份。
- 要提到别的组件的类，用它发布后的名字：`:global(.s-ui-toasts)`。
- 层的顺序只在 `tokens.module.css` 里声明一次，`Standard.ts` 最先导入它。

## `Standard`：语言

基于 `effect/ui`（Effect 4）的一层薄封装：视图只能用 `s` 来写，而 `s` 只认令牌。
瑞士风格（国际主义平面设计风格）的底层规则由此得到保证，规则之内自由组合。

### 用法

```ts
import "@nmnmcc/standard/standard.css"
import { Standard } from "@nmnmcc/standard"
import { Schema } from "effect"
import { Component } from "effect/ui"

// 逻辑就是普通的 effect/ui
const Logic = Component.define({
  name: "Counter",
  model: Schema.Number,
  message: Schema.Literal("ClickedAdd")
}).logic({
  init: () => 0,
  update: ($) => $.model + 1
})

// 视图拿到的是 s，不是 h
export const Counter = Standard.component(Logic, (s, count) =>
  s.page({ accent: "red" },
    s.section({ as: "main", pad: 8 },
      s.grid({},
        s.col({ span: 8 },
          s.text("display", String(count)),
          s.button({ onClick: "ClickedAdd" }, "Add one")
        )
      )
    )
  )
)
```

`Standard.component` 返回的是一个普通的 `effect/ui` HTML 组件，挂载、服务端渲染、
路由、`Component.provide` 都直接用 `effect/ui` 自己的 API。

### 保证了什么

| 规则 | 如何保证 |
| --- | --- |
| 十二栏网格 | `span`、`start` 只能是 1–12；越界的起点由 CSS 收短跨度 |
| 固定的字号阶梯 | `s.text(role, …)` 的 `role` 是七个字面量之一 |
| 统一的间距 | `gap`、`pad` 只能是间距阶梯上的值 |
| 颜色平涂、取自色板 | 不限制用几种颜色：`accent` 可取色板里任一色，页面和每个 `section` 都能各选各的；颜色的值只在样式表里，没有渐变 |
| 左对齐，不居中 | `align` 没有 `center`；样式表里没有居中 |
| 无装饰 | 没有圆角、阴影、渐变可选 |

`s` 上没有 `class`、`style`、`attr`。节点类型 `Standard.Node` 的键是一个未导出的
符号，所以除了 `s` 的构建器，没有别的办法造出一个节点。

### 没有限制什么

- **嵌套自由**。`grid`、`col`、`stack`、`row`、`section` 可以任意互相嵌套。
  只区分两种节点：块与行内文字；`s.text` 只收行内，其余容器都收。
- **栏内再分栏**。直接放在 `s.col` 里的 `s.grid` 通过 `subgrid` 延续外层的十二栏，
  嵌套多少层都落在同一套栏线上。
- **外部组件**。`s.child((h) => Chart(h, { props }))` 放入任意 `effect/ui` 组件，
  它的依赖会出现在父组件的依赖里。这是唯一的出口：那个组件内部画什么由它自己负责。

### 构建器

| 构建器 | 说明 |
| --- | --- |
| `s.page({ accent? }, …)` | 页面根：字体、底色、强调色（色板八色之一），也是栏折叠所参照的容器 |
| `s.section({ as?, tone?, pad?, gap?, label? }, …)` | 通栏区域，子元素纵向排列 |
| `s.grid({ gap?, align? }, …)` | 十二栏；非 `col` 的子元素占满整行 |
| `s.col({ span, start?, gap?, align? }, …)` | 占若干栏，子元素纵向排列 |
| `s.stack({ gap? }, …)` / `s.row({ gap?, align? }, …)` | 纵向 / 横向（自动换行） |
| `s.rule({ weight?, accent? })` | 水平线 |
| `s.text(role, …)` | 文字块：`display` `title` `heading` `lead` `body` `caption` `label` |
| `s.em(emphasis, …)` / `s.link({ href, external? }, …)` / `s.br` | 行内 |
| `s.list({ marker?, ruled? }, …)` | 列表，每个子元素是一项 |
| `s.image({ src, alt, ratio? })` | 按比例裁切的图片 |
| `s.table({ columns, rows })` | 文字表格，数字列右对齐、等宽数字 |
| `s.button({ onClick?, kind?, type?, disabled? }, label)` | 按钮 |
| `s.field({ name, label, value, onInput, error?, … })` | 带标签和错误信息的输入框 |
| `s.form({ onSubmit, gap? }, …)` | 表单 |
| `s.child(place)` | 放入另一个组件 |
| `s.props` | 当前组件的 props |

令牌以 Schema 导出（`Standard.Span`、`Space`、`Colour`、`Tone`、`Role`、`Emphasis`、
`Align`、`Ratio`、`Landmark`），可以直接用在 Model 和消息的 Schema 里。

### 样式

视觉体系是手写的 CSS Module，每个组件一份，放在组件自己的文件夹里（见上面的源码结构），构建时合成一份 `dist/standard.css`。

- **类名有类型**。`typed-css-modules` 从样式表生成声明，构建器写的是
  `styles[`span-${span}`]`、`styles.col`。令牌在样式表里没有对应的类，
  或者类名拼错，库就编译不过。
- **发布的类名稳定可读**。库用 Vite 构建，语言的 `.col` 发布为 `s-col`，
  组件的 `.toggle` 发布为 `s-ui-toggle`。使用者不需要任何 CSS Modules 配置：

  ```ts
  import "@nmnmcc/standard/standard.css"
  ```

样式表里用到的技术：

- `@layer standard.*`：整份样式在级联层里，层序固定
- `@property`：`--s-span`、`--s-gap` 等注册为不继承，栏的跨度和间距不会漏给后代
- `subgrid`：嵌套网格共用外层栏线
- `@container` 与 `cqi`：窄于 48rem 的**页面容器**（不是视口）里所有栏占满整行；
  标题字号、栏间距随容器宽度变化
- `:where()` 给默认值零优先级，令牌类总能覆盖
- `:has()`：字段里有 `aria-invalid` 时整个字段变色
- `color-mix(in oklch, …)`、原生嵌套、逻辑属性、`text-wrap: balance / pretty`

需要支持这些特性的浏览器（大致为 2023 年底以后的 Chrome、Safari、Firefox）。

### 类型安全

源码里没有 `any`、没有类型断言、没有非空断言、
没有 `@ts-ignore`。唯一的 `as` 是 `as const`。测试里的 `@ts-expect-error`
用来确认违规写法确实编译不过。

### 在它之上再搭一层

`@nmnmcc/standard/Extend` 是给上层库（本包的 `Ui` 模块就是这样搭的）留的门：
`node` / `content` / `contents` 在 `h` 构建的内容与节点之间转换，`builders(h)` 给出全部构建器，
`component` 定义视图返回节点的组件，`tone` / `accent` / `gap` / `pad` 给出令牌对应的类名。
导入这个入口的人要自己为结果符合瑞士风格负责；不导入它的页面无法离开这套系统。

### 输入方式

没有悬浮样式：指针停在控件上什么都不变；按下有 `:active` 反馈，对鼠标和手指相同；
控件的最小触控尺寸是 `--s-target`（细指针 44px，粗指针 48px）；`touch-action: manipulation` 去掉点按延迟。

### 画布

App 是一整张没有边界的画布，屏幕只是看它的一扇窗。每个视图在画布上有位置
`Standard.Place`（`x` 沿阅读方向，`y` 沿页面向下，单位是 App 自己地图上的一格，比如线和站）。
切换视图就是窗口移动：

```ts
Navigated: ($, { route }) =>
  $.evolve({ route }).viewTransition(Standard.travel(placeOf($.model.route), placeOf(route)))
```

`Standard.travel` 返回 `forward` / `back` 与 `down` / `up` 的组合（同一位置返回空）。
不需要标记哪一块会动：移动的是窗口里看到的那一屏，新旧两屏首尾相接地滑过一个窗口的距离，
和页面滚动到哪里无关。要留在原地的东西（比如 ui 的 `navigator`）自己带一个 `view-transition-name`。
**没有淡入淡出**：状态瞬变，位置真移动。
时长令牌是 `--s-quick`、`--s-move`、`--s-travel`，“减少动态效果”时全部为 0。

### 这一版新增的构建器与选项

`s.code`、`s.listing`（代码）、`s.textarea`、`s.select`；`s.field` 的 `hint`、`suggestions`、`date` / `time`；
`s.link` 的 `current`（外链自动带箭头）；`s.col` 的 `only`、`sticky`、`fill`（第一个子项占满这一行剩下的高度，并排的卡片因此等高）；`s.stack` 的 `only`；
`s.section` 的 `accent`。

### 文字选择

界面是用来按的，不是用来划选的：默认情况下页面上任何文字都不能被选中。要让一块区域的文字可以选中、复制，明确说出来：

```ts
s.section({ as: "main", select: true }, …)   // 这个区域里的文字可选
s.stack({ select: true }, …)
s.listing({ select: true }, code)             // 单独让一段代码可选
```

- 可选区域里的按钮和其他控件仍然不可选。
- 输入框里正在写的内容始终可选，这不受上面的规则影响。
- 文档站只有正文区域（`main`）开了 `select`，页头、导航器、翻页都不可选。

### 字体

Standard 不带字体，也不强制用哪一款——可选的太多了。应用自己加载字体，再用自定义属性告诉 Standard：

```css
:root {
  --s-font: "Geist Variable";   /* 正文和标题 */
  --s-font-mono: "Geist Mono Variable"; /* 可选：代码 */
}
```

- **推荐 Neo-grotesque**（Helvetica、Univers、Akzidenz-Grotesk 一脉）：字号阶梯、两种粗细和图标都是比照这类字体定的。
- **没指定时**用系统自带的那一款（Helvetica Neue / Helvetica / Nimbus Sans / Arial）。
- **只用一个家族**。最好有常规和粗体两个字重；只有一个字重的家族也能用，粗体由浏览器合成（`font-synthesis: weight`，斜体和小型大写仍不合成）。
- 文档站用的是 [Geist](https://fonts.google.com/specimen/Geist) 和配套的 [Geist Mono](https://fonts.google.com/specimen/Geist+Mono) 的可变字体（OFL-1.1，经 `@fontsource-variable/geist`、`@fontsource-variable/geist-mono` 随站点自托管）：一个文件含 100–900 全部字重，常规和粗体都是字体自带的，不靠合成。

### 明暗模式

页面要么整体是亮的，要么整体是暗的：

```ts
s.page({ scheme: "auto" }, …)   // 或 "light"、"dark"；不写就是 "auto"，跟随系统
```

- **纸和墨互换**：`paper` 是页面印在什么上，`ink` 是用什么印。亮色时是白底黑字，暗色时两者互换，所有用它们定义的底色、表面、文字都跟着换。
- **表面跟着底色走**：卡片、通知、抽屉、代码块、表头、导航器的第一层，都是“底色朝文字色走一小步”，所以亮色时是浅的，暗色时是深的。亮色模式下不再有整块的深色区域，反之亦然。
- **色板不变**：红色块在两种模式下是同一个红，上面的字也是同一个白。变的是“颜色当文字用”时取哪一个：按所在底色的明暗，取能读的那一个。
- **`tone: "ink"`** 是把模式反过来用在一个区域上。它只在明确要求时出现，组件不再默认用它（`navigator`、`tile`、`board` 原来默认是墨底，现在默认跟随页面）。
- **按钮等小块**仍是文字色填充（亮色时黑底白字，暗色时白底黑字）。

### 配色算法

色板里的颜色不是凭眼睛挑的，而是由色相算出来的（`src/standard/colour/colour.ts`，对外是 `Palette` 模块），保证任何色相都鲜活、可读。
在 OKLCH 里计算；可读性按 WCAG 对比度衡量，门槛是正文要求的 4.5:1。

1. **色块**：对每个明度，取屏幕在该色相下能显示的最大彩度（上限 0.22，再高就刺眼）。从中找出“纸色字能读”的最鲜艳者和“墨色字能读”的最鲜艳者，更鲜艳的那个就是色块，它上面的字用对应的那一种；一样鲜艳时用纸色字。所以黄色（亮的时候才是黄）是亮的、配墨色字；蓝色是深的、配纸色字。
2. **颜色当文字用**：色块的颜色往往不能直接拿来写字（纸底上的黄字读不了）。所以每个色相另有两个颜色：纸底上可读的最鲜艳者、墨底上可读的最鲜艳者。链接、强调、焦点环按所在的底色取它们（`--s-read`）；色块仍用 `--s-mark` / `--s-on-mark`。
3. **次要文字**：把文字颜色朝底色推，推到刚好还能读为止。本来就卡在门槛上的（如红色块上的纸色字）就不再减。

测试对 0–359 每一度色相都验证：

| 保证 | 标准 |
| --- | --- |
| 色块鲜活 | 彩度不低于 0.14，且是该明度下能有的最大值 |
| 色块上的字可读 | 对比度 ≥ 4.5 |
| 颜色当文字用时，在纸底、墨底上可读 | 对比度 ≥ 4.5，在卡片这类略带底色的表面上也成立 |
| 次要文字在每种底色上可读 | 对比度 ≥ 4.5 |

样式表里八个颜色的每个值都必须等于算法的输出，测试会逐行比对；要换色相，改 `colour.ts` 里的 `hues`，再把算出的值填进 `tokens.module.css`。

```ts
import { Palette } from "@nmnmcc/standard"

const orange = Palette.swatch(55)
Palette.hex(orange.fill)                  // "#fe8400"，色块
Palette.contrast(orange.on, orange.fill)  // ≥ 4.5
Palette.hex(orange.onPaper)               // "#954b00"，橙色在纸底上当文字用
```

### 图标

图标取自 [Material Symbols](https://fonts.google.com/icons) 的 Sharp、700 粗细、填充款（`@material-symbols/svg-700`，Apache-2.0）。
选它是因为：直角切口、不带圆头，和“没有圆角”的规则一致；700 的粗细和粗体无衬线字站在一起不发虚；填充的平涂形状就是标识系统里的象形图。
对比过的 Carbon 太细，Lucide、Tabler、Phosphor 是圆头线条，Remix、Bootstrap 的形状不够统一。

```ts
s.text("body", s.icon("schedule"), " Leaves in 4 minutes")
s.button({ icon: "download", onClick }, "Download the report")
s.icon("lock", "Locked")   // 单独出现时给一个 label，读屏读的是它
```

- **图标是行里的一个字形**：和文字等高、取文字的颜色、一个平涂形状，没有自己的颜色、大小、粗细可选。
- **放在词旁边，不代替词**。同一个列表里要么每项都有图标，要么都没有。
- **图标集是令牌**：`Standard.Icon` 是精选的 64 个，用 Material 自己的名字（`open-in-new`）。不在其中的名字编译不过；要加一个，在 `src/standard/icon/` 的 `icon.ts` 和 `icon.module.css` 各加一行。
- **实现**：样式表里每个图标是一个 `mask`，SVG 在构建时内联进 `dist/standard.css`，使用者不需要安装图标库。
- **已经用上的地方**：`notice` 的标题前（`info` / `warning`，可用 `icon` 换）；`sheet`、`dialog`、`notice` 的关闭按钮；站外链接末尾；导航器的折叠按钮。
- **可选的 `icon`**：`button`、`tile`、`tag`、`menu` 的项、`tabs` / `choice` / `options` 的项、`navigator` 的页面（在名字前）。`navigator` 的分组必须有图标。
- 方向不用图标：仍然是 `arrow`，一个形状转八个方向。

## `Ui`：交互组件

建在 `Standard` 模块之上的交互组件。

两条出发点：

- **围绕交互组件，而不是屏幕空间**。每个构建器都是"人对它做一件事"的组件：按、选、开关、沿着走、关掉。
- **App 是一张没有边界的画布，屏幕只是看它的一扇窗**。没有任何东西固定在窗口上；在页面旁边打开的东西（`sheet`）是画布上相邻的一块地，窗口移过去看它。

和 Metro 一样，它向公共交通的标识系统学习——但学的是**做法**而不是**形象**：一块牌子只说一件事、一眼能读；
方向靠位置和箭头说；颜色用来区分同类事物，且从不单独承担含义；任何时候都知道自己在哪、接下来是什么。
它**不**照搬线路、车站和地图：App 不是一张线路网。

### 用法

```ts
import "@nmnmcc/standard/standard.css"
import { Ui } from "@nmnmcc/standard"
import { Schema } from "effect"
import { Component } from "effect/ui"

const Logic = Component.define({
  name: "StepFree",
  model: Schema.Boolean,
  message: Schema.Literal("Switched")
}).logic({ init: () => false, update: ($) => !$.model })

export const StepFree = Ui.component(Logic, (s, on) =>
  s.page({},
    s.section({ as: "main" },
      s.toggle({ label: "Step-free routes only", on, onChange: () => "Switched" })
    )
  )
)
```

`s` 是 `Standard` 的全部构建器加上下面这些。

### 组件

| 做什么 | 构建器 |
| --- | --- |
| 按 | `tile`、`Standard` 的 `button` |
| 多选一 | `tabs`（切视图）、`choice`（分段）、`options`（列表）、`Standard` 的 `select` |
| 开关与勾选 | `toggle`、`check` |
| 输入 | `slider`，`Standard` 的 `field`（含 `hint`、`suggestions`、日期时间）、`textarea` |
| 展开与弹出 | `disclosure`（同名即手风琴）、`menu`、`popover` |
| 接管页面 | `sheet`（侧边／底边）、`dialog`（需要回答的问题） |
| 告知 | `notice`、`toasts`、`progress`、`skeleton` |
| 寻路 | `trail`（来路）、`navigator`（导航器：侧栏、顶栏或底栏）、`pager`（去路）、`pagination`、`route`（步骤与进度） |
| 成组内容 | `card`、`carousel`、`board` |
| 标识 | `bullet`、`arrow`、`flap`（翻牌读数）、`tag`、`avatar`、`key` |

每个组件的演示、选项和三种输入下的行为见文档站。没有提供的东西（工具提示、自绘下拉、日期面板、
右键菜单等）及其替代，见文档站的 Not provided 页。

### 导航器，以及"选中"用色块表示

导航器（`navigator`）是原来的侧栏抽象出来的：应用里能去的所有地方都在它里面，分两层——第一层是分组（图标加名字），第二层是被选中分组里的页面。它可以放在三个位置：

| `place` | 第一层 | 第二层 |
| --- | --- | --- |
| `"side"`（默认） | 贴着页面起始边的一栏；收起时只有图标那么宽，展开后图标和名字同一行 | 在它旁边的面板，页面名字竖排 |
| `"top"` | 沿顶部的一行，图标和名字都在 | 从所按分组下方垂直展开的列表，像菜单一样悬在页面上 |
| `"bottom"` | 沿底部的一行标签（图标在名字上方），拇指够得着 | 从标签后面升起的面板，页面名字竖排 |

窄窗口（移动设备）一律是底栏，不管 `place` 写的是什么。

```ts
s.page({ accent },
  s.navigator(
    {
      label: "Contents",
      brand: { name: "Standard", colour: "red" },
      place: "side",      // 或 "top"、"bottom"
      mode: "docked",     // 或 "sheet"
      shown: model.group, onShow: (index, as) => Message.ShowedGroup({ index, as }),
      open: model.pane !== null,   // 默认收起
      toggle: { label: "Contents", onToggle: (open, as) => Message.ToggledPane({ open, as }) },
      groups   // { label, icon, colour?, links: { label, href, icon?, current? }[] }[]
    },
    s.section({ as: "main" }, …),
    s.toasts({ label: "Notifications" })
  )
)
```

- **品牌标识**：给了 `brand: { name, icon?, src?, colour? }`，第一层最前面就是应用的标识和名字，取代汉堡按钮，并且它本身就是展开/收起的按钮。标识可以是图片、图标，都不给时是一个色块（给了 `colour` 用它，否则用强调色）。它和后面的分组之间有一条分割线。侧栏收起时只剩标识；底栏（包括所有窄窗口）不显示标识，也没有分割线。
- **收起和展开**：平时只有第一层。按汉堡按钮（侧栏、顶栏）或按任一分组展开；按已选中的分组会收起，底栏就靠这个收起。按分组只换第二层的内容，不跳转，由 Model 在 `onShow` 里一并展开。
- **停靠（`docked`）**：展开后占页面的位置，边缘移动着展开和收起；换页时保持展开，页面整屏移动。
- **抽屉（`sheet`）**：展开时不占位置，窗口移过去，页面滑开多少它就滑入多少：侧栏向旁边，底栏向上。底栏永远是抽屉。
- **顶栏**不分停靠和抽屉：列表从栏里向下拉出，悬在页面上，不占位置也不移动页面；对 Model 来说算作 `"sheet"`。选中一页后收起，窗口移回页面就是这次换页的动画。
- **`as`**：`onShow` 和 `onToggle` 的最后一个参数告诉 Model，按下去的那个窗口里导航器是停靠还是抽屉（窄窗口总是 `"sheet"`），Model 据此决定换页时收不收。
- **换页和收起不同时发生**：两个动画叠在一起会互相拉扯，所以停靠时只移动页面，抽屉时只收回导航器。
- **颜色**：选中的分组和它的第二层整块都是主题色——分组给了颜色就用它，没给就用强调色；上面的字用这个颜色配的墨色或纸色。当前页反过来：底是字的颜色，字是主题色。三种位置的列表都是竖排，色块从旧行扫到新行，和页面同步，名字不动。
- **分组必须有图标**：侧栏收起时它就是分组的全部。
- **弹出的方向**：`menu` 和 `popover` 默认向下弹；按钮下方放不下而上方更宽裕时向上弹。按钮上的箭头在打开之前就指向它将要弹出的方向，展开动画也从按钮朝那个方向拉出。页面滚动、窗口变化时会重新判断。
- **不用线做标记**：选中、当前、强调一律是整块填色。`tabs`、`options`、`pagination` 的选中项是色块；`card`、`tile` 给了颜色就整块填满；`notice` 和 `sheet` 是比底色深一步的表面，`dialog` 是强调色块；`pager` 是并排的两块；链接用强调色加粗，不带下划线。

- **在哪**：页面名字是页面上最大的字；`header` 里当前页和它所在的标签都有标记。
- **到哪去**：页尾的 `pager` 写出上一页和下一页的名字；其余都在 `header` 里，最多点两次：标签，然后页面。
- **从哪来**：离开的那一页是看着它滑走的，后退时窗口往相反方向移。确有层级时用 `trail`。

### 动效

**没有任何东西淡入淡出。** 状态瞬间改变；位置改变的东西整块移动过去，眼睛能跟上。

- **视图切换是窗口在画布上移动**：每个视图有 `Standard.Place`，`Standard.travel(from, to)` 算出方向（可斜向）；移动的是窗口里看到的那一屏（与页面滚动到哪里无关），新旧首尾相接地滑过一个窗口的距离；`navigator` 和 `toasts` 留在原地。
- **抽屉不是浮层**：`sheet` 是画布上相邻的地方。打开时窗口移过去——页面滑开多少，抽屉就滑入多少；不压暗、不遮罩。
- **对话框底部的大按钮**：`dialog` 给了 `actions: { primary, secondary? }` 时，回答是底部并排的两个大按钮，贴着对话框的左右和底边，中间也不留缝（类似 Carbon）。主按钮在后，是对话框文字颜色的反色块；次按钮在前，比对话框底色深或浅一步。只有主按钮时它仍占后半边。
- **对话框会让背景退后**：`dialog` 打开时，页面上盖一层页面自己底色的薄幕——亮色模式下背景变亮（发白），暗色模式下变暗。薄幕和对话框同时出现、同时消失，不做淡入淡出。
- **状态瞬变**：`tabs`、`options` 里被选中的那一项立刻变成色块，颜色不做过渡，。
- **读数会翻**：`flap` 的数值变化时滚过中间所有字符。
- `menu` / `popover` 从按钮里被“拉”出来（移动的是边缘）；`dialog` 从窗口上方放下来；`toasts` 从窗口底下升起。
- 时长令牌：`--s-quick`（控件的部件）、`--s-move`（页面上的东西）、`--s-travel`（窗口本身）；系统设置“减少动态效果”时全部为 0。

### 一套交互模型

所有组件共用样式表里的一个 `.control`，鼠标、手指和键盘得到完全相同的状态：

- **没有悬浮状态**。指针停在控件上什么都不会变：手指不能悬浮，悬浮状态就是一部分人永远看不到的状态。样式表里没有任何悬浮规则。
- **按下**对手指、鼠标键和空格键是同一个 `:active` 反馈，立即出现。
- **聚焦**环只在键盘聚焦时出现（`:focus-visible`），画在控件内侧，不会被滚动容器裁掉。
- **禁用**统一变灰、不响应。
- 目标尺寸不小于 `--s-target`（细指针 44px，粗指针 48px）；`touch-action: manipulation` 去掉点按延迟。
- 键盘行为尽量交给原生元素：单选组的方向键、按钮的空格／回车、对话框的 Esc 和焦点约束。

### 仍然是瑞士风格

样式表和 `Standard` 守同一条线：没有渐变、阴影、居中文字；唯一的曲线是线路圆牌和站点标记的正圆。
类名来自带类型的 CSS Module（发布为 `s-ui-*`），构建器没有 `class` / `style` 可传。

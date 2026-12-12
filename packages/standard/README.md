# @nmnmcc/standard

A design language for interfaces, built on `effect/ui`, and the library that holds every page to it.

Standard does not start from a look. It starts from five first principles:

1. **An interface is a tool for reading and acting, not a picture to decorate.** Ornament (shadows, rounded corners, textures, decorative colour) competes with meaning, so Standard leaves it out.
2. **Structure is visible.** A person always knows where they are, where they can go, where they came from, and what can be pressed. Nothing hides behind a hover, a corner, or a trick.
3. **Sameness makes difference speak.** When the grid, the type scale, the spacing, and the quiet ground stay steady, every shift in size, weight, position, or colour carries real weight.
4. **Motion is geometry, not theatre.** State changes at once; nothing fades. Only things that change place move, whole, so the eye can follow them.
5. **Fix the floor, free the room.** The compiler and the tests hold the grammar (alignment, contrast, line length, touch targets, focus), so your mind is free for the real design of your product.

## A grammar, not a template

Following a strict system turns into mediocrity when you treat it as a list of "don'ts" and copy the default page. As Josef Müller-Brockmann wrote: _"The grid system is an aid, not a guarantee."_

Standard holds the floor; you design what makes your product yours:

- **Voice**: Standard ships no typeface and forces no colour. Choose a typeface that fits your work (`--s-font`), and one theme colour (`Standard.theme("#…")`) — vivid, quiet, or pure grey.
- **Proportion**: Twelve columns are not for rows of three equal boxes. Use asymmetric splits (`3 + 9`, `5 + 7`, `8 + 4`), open columns (`start`), and `sticky` columns to create tension and room to breathe.
- **Scale**: Without ornament, size and weight carry the page. Use the full type scale from `display` to `caption`, and let what matters most take the largest type.
- **Rhythm**: Pace a page with `paper`, `ink`, and `accent` grounds, and tune `pad`, `gap`, and `dense` to fit dense tools or open reading views.
- **Wayfinding**: Place the navigator where your users work (`side`, `top`, or `bottom`), name your real places, and attach actions directly to the surface they act on (`tile`, `card`, `item`, `dialog`).
- **Own instruments**: Place maps, canvases, or custom tools cleanly on the grid with `s.child`, give them the whole window with `s.fullscreen`, or build a domain layer on top with `@nmnmcc/standard/Extend`.

## Installation

Standard is one package, organised by module like `effect`, with one stylesheet: `@nmnmcc/standard/standard.css`.

| Module     | Entry point                                     | Contents                                                                                                                                    |
| ---------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `Standard` | `@nmnmcc/standard`, `@nmnmcc/standard/Standard` | The language: grid, typography, flat colour, text, forms, icons, theme, and view travel                                                     |
| `Ui`       | `@nmnmcc/standard`, `@nmnmcc/standard/Ui`       | Interactive components in this language; its `s` holds all builders of `Standard` plus the components                                       |
| `Palette`  | `@nmnmcc/standard`, `@nmnmcc/standard/Palette`  | The OKLCH colour algorithm: computes vivid, WCAG 4.5:1 readable colours from any hue                                                        |
| `Extend`   | only `@nmnmcc/standard/Extend`                  | The door left open for layers built on top. Not exported from the main entry point: a page that does not import it cannot leave this system |

```sh
pnpm add @nmnmcc/standard effect
```

```ts
import "@nmnmcc/standard/standard.css"
import { Standard, Ui } from "@nmnmcc/standard"
```

Set your typeface in CSS (without this, the system neo-grotesque is used):

```css
:root {
  --s-font: "Geist Variable";
  --s-font-mono: "Geist Mono Variable"; /* optional: code */
}
```

The documentation, written with the library itself, is at <https://nmnmcc.github.io/standard/>. The changes of every version are in the [changelog](https://github.com/nmnmcc/standard/blob/main/CHANGELOG.md).

## Quick start

The logic is plain `effect/ui` (Effect 4). The view gets `s` instead of `h`, and `s` accepts only tokens: no `class`, no `style`, no `attr`.

```ts
import "@nmnmcc/standard/standard.css"
import { Standard, Ui } from "@nmnmcc/standard"
import { Schema } from "effect"
import { Component } from "effect/ui"

const Logic = Component.define({
  name: "Counter",
  model: Schema.Number,
  message: Schema.Literal("ClickedAdd")
}).logic({
  init: () => 0,
  update: ($) => $.model + 1
})

export const Counter = Ui.component(
  Logic,
  (s, count) =>
    s.page(
      {},
      s.section(
        { as: "main", pad: 8 },
        s.grid(
          {},
          s.col({ span: 4 }, s.text("label", "Total")),
          s.col({ span: 8 }, s.text("display", String(count)), s.button({ onClick: "ClickedAdd" }, "Add one"))
        )
      )
    ),
  { head: () => [Standard.theme("#0a7cff")] }
)
```

`Standard.component` and `Ui.component` return plain `effect/ui` HTML components. Mount them, render them on the server, route to them, or test them with `effect/ui` directly.

## `Standard`: the language

### What is guaranteed

| Rule                         | How it is guaranteed                                                                                                 |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| A twelve-column grid         | `span` and `start` can only be 1–12; nested grids continue the same twelve lines through `subgrid`                   |
| A fixed type scale           | The `role` of `s.text(role, …)` is one of seven string literals; body lines stop at 68ch                             |
| One spacing scale            | `gap` and `pad` accept only steps of the scale (`0, 1, 2, 3, 4, 6, 8, 12, 16, 24`)                                   |
| Flat, readable colour        | Every colour is computed in OKLCH to reach at least 4.5:1 contrast on every ground, in light and dark                |
| Flush left, not centred      | `align` has no `center`; text and blocks start at the same edge so the eye finds every line at once                  |
| No ornament                  | No shadows, no rounded corners, no textures, no hover-only states                                                    |
| No back door in normal views | There is no `class`, `style`, or `attr` on `s`; `Standard.Node` uses a private `symbol`, so only builders make nodes |

### What is not restricted

- **Nesting is free.** `grid`, `col`, `stack`, `row`, and `section` nest in any order. Only two node kinds are kept apart: blocks and inline text.
- **Columns inside a column.** An `s.grid` placed directly in an `s.col` uses CSS `subgrid`, so alignment holds at any depth.
- **Outside components.** `s.child((h) => MapView(h, { props }))` places any `effect/ui` component on the grid, and its dependencies propagate to the parent. That component owns what it draws inside.

### Builders

| Builder                                                                                 | What it is                                                                                                                        |
| --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `s.page({ scheme? }, …)`                                                                | Root of a page: type, ground, and container width (`48rem` folds columns). `scheme` is `"auto"` (default), `"light"`, or `"dark"` |
| `s.section({ as?, tone?, pad?, gap?, label?, select? }, …)`                             | Full-width region with its own ground (`paper`, `ink`, `accent`); children stack vertically                                       |
| `s.grid({ gap?, align? }, …)`                                                           | Twelve columns; a child that is not a `col` takes the full row                                                                    |
| `s.col({ span, start?, gap?, align?, only?, sticky?, fill? }, …)`                       | Spans 1–12 columns; `fill` lets the first child fill the row height so side-by-side cards match                                   |
| `s.stack({ gap?, as?, label?, only?, select? }, …)` / `s.row({ … }, …)`                 | Vertical / horizontal (wrapping) containers; `as` makes a landmark inside a column (such as `article`)                            |
| `s.rule({ weight?, accent? })`                                                          | Horizontal rule                                                                                                                   |
| `s.text(role, …)`                                                                       | Block of text: `display`, `title`, `heading`, `lead`, `body`, `caption`, `label`                                                  |
| `s.em(emphasis, …)` / `s.code(…)` / `s.link({ href, external?, current? }, …)` / `s.br` | Inline text, code, links (external links get a pictogram automatically), line break                                               |
| `s.listing({ label?, select? }, code)`                                                  | Block of code                                                                                                                     |
| `s.list({ marker?, ruled? }, …)`                                                        | List; each child is one item                                                                                                      |
| `s.facts({ beside? }, { name, value }, …)`                                              | Name–value pairs, stacked or side by side with `beside`                                                                           |
| `s.image({ src, alt, ratio?, caption?, srcset?, sizes? })`                              | Image cropped to a ratio; with `caption`, a `figure`; responsive widths with `srcset` and `sizes`                                 |
| `s.quote({ by?, from? }, …)`                                                            | Quotation on its own surface, with who said it and where                                                                          |
| `s.table({ columns, rows })`                                                            | Table of text; `numeric` columns align right with tabular figures                                                                 |
| `s.button({ onClick?, kind?, type?, icon?, disabled? }, label)`                         | Primary or secondary button                                                                                                       |
| `s.field(…)` / `s.textarea(…)` / `s.select(…)` / `s.form(…)`                            | Inputs with labels, hints, errors, IME-safe `onInput`, native pickers (`date`, `time`, `suggestions`), and forms                  |
| `s.icon(name, label?)`                                                                  | Sharp, bold, filled pictogram from Material Symbols (`Standard.Icon` token)                                                       |
| `s.child(place)` / `s.props`                                                            | Places an outside `effect/ui` component / reads the current component's props                                                     |

All tokens are exported as Schemas (`Standard.Span`, `Space`, `Colour`, `Tone`, `Scheme`, `Role`, `Emphasis`, `Align`, `Ratio`, `Landmark`, `Icon`, `Hex`, `Travel`), so they can be used directly in your Model and messages.

### Text selection

An interface is for pressing, not for accidental dragging. By default, text on a page is not selectable. Enable selection explicitly on regions meant to be read and copied (`select: true` on `s.section`, `s.stack`, or `s.listing`). Controls inside selectable regions stay unselectable; text typed into inputs is always selectable.

### Theme, light & dark, and the colour algorithm

- **One theme per app.** Give any hex colour in `head`: `Standard.theme("#0a7cff")`. `Palette.themed` derives paper, ink, muted text, error red (`--s-wrong`), the accent block, text on it, and the accent as text on paper and ink. Paper and ink take a faint trace of the hue (chroma ≤ 0.016), binding the whole app into one place. A quiet colour gives a quiet theme; a grey gives pure greys. With no theme, the accent is red on neutral paper and ink.
- **CSP safe.** `Standard.theme` outputs a stylesheet in `<head>` (which `effect/ui` attaches a nonce to), and `s.page` falls back to `adoptedStyleSheets` when a page has a strict CSP without a nonce.
- **Light and dark.** `s.page({ scheme: "auto" | "light" | "dark" })` swaps paper and ink; every surface (`ground` one step towards `text`) follows automatically. `tone: "ink"` reverses the scheme for a region when asked.
- **Computed in OKLCH (`Palette`).** Every colour in the eight-colour palette (`red`, `orange`, `yellow`, `green`, `teal`, `blue`, `purple`, `grey`) and every theme is computed in OKLCH so that blocks are vivid (chroma ≥ 0.14 when full-strength, capped at 0.22) and all text — on blocks, on paper, on ink, on tinted surfaces, and muted — reaches at least **4.5:1** WCAG contrast. Tests verify this across all 360 degrees of hue.

```ts
import { Palette } from "@nmnmcc/standard"

const orange = Palette.swatch(55)
Palette.hex(orange.fill) // "#fe8400", the block
Palette.contrast(orange.on, orange.fill) // ≥ 4.5
Palette.hex(orange.onWhite) // "#954b00", orange as text on paper
```

### View travel

A change of view moves the window across one canvas: `in` (going on) or `out` (going back). The two views move side by side under the navigator, which stays in place. Nothing turns, nothing is at an angle, and nothing fades.

```ts
Navigated: ($, { route, at }) => $.evolve({ route, at }).viewTransition(Standard.travel($.model.at, at))
```

`Standard.travel(from, to)` returns `["in"]`, `["out"]`, or `[]`. Three rules work well for most apps: between top-level places of the navigator, `[]` (instant); between sibling pages under one place, `Standard.travel(oldOrder, newOrder)`; anywhere else, `Standard.travel(oldHistoryIndex, newHistoryIndex)`.

## `Ui`: interactive components

Every component is built around one thing a person does, and behaves the same wherever the grid puts it.

| What you do           | Builders                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Press                 | `tile` (with optional `href`, `image`, `actions`), and `button` from `Standard`                                                                             |
| Choose one of several | `tabs` (switch view), `choice` (segmented), `options` (radio list), and `select` from `Standard`                                                            |
| Toggle and check      | `toggle`, `check` (with optional `error`)                                                                                                                   |
| Input                 | `slider`, `stepper`, plus `field`, `textarea`, `select` from `Standard`                                                                                     |
| Expand and pop up     | `disclosure` (same `name` forms an accordion), `menu`, `popover`                                                                                            |
| Take over the page    | `dialog` (side panel when wide, full sheet when narrow, over a flat half-ground veil), `fullscreen` (gives one thing the whole window)                      |
| Inform                | `notice`, `toasts` (always in the top layer and pressable even over a dialog), `progress`, `skeleton`                                                       |
| Wayfinding            | `navigator` (`side`, `top`, or `bottom`; up to 5 places, optional second layer `top` or `side`, optional `action`), `trail`, `pager`, `pagination`, `route` |
| Grouped content       | `card`, `carousel`, `board` (scannable rows, `dense` option), `item` (ruled list row with attached actions)                                                 |
| Signs                 | `bullet`, `arrow` (8 directions), `flap` (split-flap readout), `tag`, `avatar`, `key`                                                                       |
| Charts                | `lines` (and areas), `bars`, `pie` (≤ 5 parts), `radial` (1 value), `radar` (≤ 3 series)                                                                    |

### Key rules in `Ui`

- **One interaction model.** No hover styles anywhere (a finger cannot hover). Press gives immediate `:active` feedback; keyboard focus draws an inner `:focus-visible` ring; disabled is muted and inert. Touch targets are at least `44px` (`48px` on coarse pointers), with `touch-action: manipulation`.
- **No frames, except on what is active.** Interactive blocks (secondary buttons, fields, checks, toggles, choices, tags, menus, popovers) are solid surfaces stepped from the ground. Frames appear only for an active caret or keyboard focus.
- **Actions belong to their surface.** `tile`, `card`, `item`, `notice`, and `dialog` share one `actions` pattern: at most two actions (`[action]` or `[secondary, primary]`), flush across the foot of the surface so there is no doubt what they act on. An action without `onPress` submits its enclosing form.
- **Charts are SVG, accessible, and tooltip-free.** Names sit directly on the data (`lines`, `bars`) or in an ordered list beside it (`pie`, `radar`). Selecting or dragging across a chart updates a fixed split-flap readout above it — no hovering tooltips. Every non-compact chart includes its data table in a `disclosure` below it for screen readers.
- **Motion & Shift slow-down.** Duration tokens are `--s-quick` (60ms), `--s-move` (140ms), and `--s-travel` (260ms); all become `0` under `prefers-reduced-motion`. Holding `Shift` slows every movement ten times so you can inspect it.

## `Extend`: building a layer on top

`@nmnmcc/standard/Extend` is the explicit boundary for libraries or domain components built on top of `Standard` (the `Ui` module itself is built this way). It exports `node`, `content`, `contents`, `builders`, `component`, and token class helpers (`tone`, `accent`, `gap`, `pad`). Whoever imports `Extend` takes responsibility for keeping the result aligned with the language; normal application views never import it.

## Browsers

The supported browser list is kept in [`browsers.ts`](browsers.ts): Safari 18.2+ (macOS, iOS, iPadOS), Chrome and Edge 131+, and Firefox 147+. In each, a page does everything it does in the newest version and moves the same way.

`test/Browsers.test.ts` checks every stylesheet against MDN's `browser-compat-data`. A CSS feature newer than the oldest supported browser is allowed only if:

- It has a fallback in the same stylesheet inside an `@supports not (…)` block from the same specification (for example, `popover` anchor positioning).
- It is listed as a finishing touch in `browsers.ts`, meaning nothing stops working and nothing is out of place without it.

Script features and HTML attributes are checked at runtime before use (for example, `inFront` in `ui/modal/modal.ts` checks for `showPopover`).

## Source layout

Every component has its own folder holding its builder and its stylesheet. The folder name matches the builder name after `s.`.

```
src/
  index.ts          main entry point: Standard, Ui, Palette
  Standard.ts       assembles builders in standard/ into s
  Ui.ts             adds components in ui/ on top of Standard
  Extend.ts         boundary for layers built on top
  Node.ts           node types accepted and returned by builders
  standard/         the language
    tokens/         tokens.ts (Schemas, travel), classes.ts, tokens.module.css
    page/           page, reset, fonts, view transitions
    layout/         section, grid, col, stack, row, rule
    text/           text, em, code, listing, link, br, facts, quote
    colour/         OKLCH colour algorithm (Palette)
    icon/           icon builder and Material Symbols set
    list/  image/  table/  button/
    field/          field, textarea, select
    form/
  ui/               interactive components, one folder each
    control/        shared interaction model, native radio group, line colours, surface actions
    modal/          dialog frame, veil, and top-layer popover handling
    arrow/ avatar/ bars/ board/ bullet/ card/ carousel/ check/ choice/ dialog/
    disclosure/ flap/ fullscreen/ item/ key/ lines/ menu/ navigator/ notice/
    options/ pager/ pagination/ pie/ plot/ popover/ progress/ radar/ radial/
    route/ skeleton/ slider/ stepper/ tabs/ tag/ tile/ toasts/ toggle/ trail/
test/
  Standard.test.ts    language and type tests (including @ts-expect-error)
  Ui.test.ts          component tests
  Palette.test.ts     OKLCH contrast and chroma guarantees across 0–359°
  Browsers.test.ts    stylesheets checked against browsers.ts and MDN BCD
  Stylesheets.test.ts shared stylesheet conventions
browsers.ts           oldest supported browsers and finishing touches
```

### Stylesheet rules

All stylesheets are hand-written CSS Modules merged at build time into `dist/standard.css`, with typed class names (`typed-css-modules`) and readable built names (`s-*` for `Standard`, `s-ui-*` for `Ui`). The tests enforce these rules:

- A class is defined in only one stylesheet: the one of the component it belongs to.
- To refer to another component's class, use its built name: `:global(.s-ui-toasts)`.
- Cascade layer order (`@layer standard.*`) is declared once, in `tokens.module.css`, imported first by `Standard.ts`.
- Shared patterns live in one place (`test/Stylesheets.test.ts`):
  - **Type**: labels, captions, and headings reuse their role class from `text.module.css`.
  - **Grounds**: a surface on the page's ground uses `tone-paper` with only its own `--s-bg`; a colour block uses `tone-accent`. `--s-read`, `--s-muted`, and `--s-wrong` are computed automatically on every element.
  - **Sizes**: vertical room inside a control is `--s-inset`; a lone pictogram uses `iconOf(h, name, label, "alone")`; ratios use `ratio-*`.
  - **Shapes and motion**: arrows, chart lines/rules, wait indicators, and modal frames/veils each live in one stylesheet.
- A builder attaches classes from another stylesheet directly (for example `text["role-label"]`). Never use CSS Modules `composes` across files.
- Source code has no `any`, no type assertions, no non-null assertions (`!`), and no `@ts-ignore`. The only `as` is `as const`.

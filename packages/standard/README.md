# @nmnmcc/standard

The Standard design language, built on `effect/ui`. It is one package, organised by module, the same way as `effect`:

| Module     | Entry point                                     | Contents                                                                                                                                          |
| ---------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Standard` | `@nmnmcc/standard`, `@nmnmcc/standard/Standard` | The language itself: the grid, typography, flat colour, text, forms, and the direction of a view change                                           |
| `Ui`       | `@nmnmcc/standard`, `@nmnmcc/standard/Ui`       | Interactive components written in this language; its `s` is all the builders of `Standard` plus the components                                    |
| `Palette`  | `@nmnmcc/standard`, `@nmnmcc/standard/Palette`  | The colour algorithm: it computes vivid, readable colours from a hue                                                                              |
| `Extend`   | only `@nmnmcc/standard/Extend`                  | The door left open for layers built on top. It is not exported from the main entry point: a page that does not import it cannot leave this system |

There is only one stylesheet: `@nmnmcc/standard/standard.css`. The language and the components are both in it.

```sh
pnpm add @nmnmcc/standard effect
```

```ts
import "@nmnmcc/standard/standard.css"
import { Standard, Ui } from "@nmnmcc/standard"
```

The documentation, written with the library itself, is at <https://nmnmcc.github.io/standard/>. The changes of every version are in the [changelog](https://github.com/nmnmcc/standard/blob/main/CHANGELOG.md).

It works in Safari 18.2 and later (on a Mac, an iPhone and an iPad), Chrome and Edge 131 and later, and Firefox 147 and later. In each, a page does all it does in the newest version of the same browser, and moves in the same way. The few finishing touches that came to these browsers later are on the [Installation](https://nmnmcc.github.io/standard/#/docs/installation) page.

## Browsers

The list is kept in one place, [`browsers.ts`](browsers.ts): the oldest version of each browser, and the finishing touches that came later. The library, the documentation site and the examples are built for it, and the documentation site shows it.

`test/Browsers.test.ts` reads what each stylesheet uses, and looks up in MDN's browser-compat-data from which version each browser has it. A stylesheet may use something that came later than the oldest version on the list only if it is one of these:

- It has a fallback in the same stylesheet: an `@supports not (…)` block for something from the same specification. For example, `popover` places itself against its button with anchor positioning, and in `@supports not (position-area: block-end)` by where a script says the button is.
- It is a finishing touch in `browsers.ts`: without it, nothing stops working, and nothing is out of place. The test makes certain that what the list says about it is true.

What a script uses, and the HTML attributes a builder gives, are not checked by the test. Where a browser on the list does not have one, look for it before using it, as `PressOutside` in `ui/modal/modal.ts` does for `closedby`.

## Source layout

Every component has its own folder, which holds the builder and its stylesheet together. The folder name is the name that comes after `s.`.

```
src/
  index.ts          the main entry point: the two namespaces Standard and Ui
  Standard.ts       assembles the builders in standard/ into the s of the language
  Ui.ts             adds the components in ui/ on top of that
  Extend.ts         the door left open for layers built on top
  Node.ts           the nodes that builders take and return
  standard/         the language
    tokens/         tokens.ts: the Schemas of the tokens, and turn; classes.ts: the classes for the tokens; tokens.module.css
    page/           page, plus the reset, the fonts, and how a view turns on a page change
    layout/         section, grid, col, stack, row, rule
    text/           text, em, code, listing, link, br
    colour/         the colour algorithm: it computes the palette from hues
    icon/           icon, and the icon set (Material Symbols)
    list/  image/  table/  button/
    field/          field, textarea, select
    form/
  ui/               the components, one folder each
    control/        what all components share: the interaction model for press, focus and disabled; the native radio group; line colours; the actions across the foot of a dialog, a sheet, a notice, a tile, a card and an item
    modal/          the part shared by sheet and dialog
    arrow/ avatar/ board/ bullet/ card/ carousel/ check/ choice/ dialog/
    disclosure/ flap/ item/ key/ menu/ navigator/ notice/ options/ pager/ pagination/
    popover/ progress/ route/ sheet/ skeleton/ slider/ stepper/ tabs/
    tag/ tile/ toasts/ toggle/ trail/
test/
  Standard.test.ts  Ui.test.ts  Palette.test.ts
  Browsers.test.ts  the stylesheets, against the browsers Standard works in
browsers.ts         the browsers Standard works in (see "Browsers" below)
```

For example, `s.navigator` is in `src/ui/navigator/navigator.ts`, and its styles are next to it in `navigator.module.css`.
Every file exports one function that takes `h` and returns builders. `Standard.ts` / `Ui.ts` spread them all into `s`.

The conventions between stylesheets (the tests check them):

- A class is defined in only one stylesheet: the one of the component it belongs to.
- To refer to the class of another component, use its built name: `:global(.s-ui-toasts)`.
- The order of the layers is declared only once, in `tokens.module.css`, and `Standard.ts` imports that file first.

## `Standard`: the language

A thin wrapper over `effect/ui` (Effect 4): a view can only be written with `s`, and `s` accepts nothing but tokens.
This guarantees the basic rules of Swiss Style (the International Typographic Style). Within the rules, you can combine things freely.

### Usage

```ts
import "@nmnmcc/standard/standard.css"
import { Standard } from "@nmnmcc/standard"
import { Schema } from "effect"
import { Component } from "effect/ui"

// The logic is plain effect/ui
const Logic = Component.define({
  name: "Counter",
  model: Schema.Number,
  message: Schema.Literal("ClickedAdd")
}).logic({
  init: () => 0,
  update: ($) => $.model + 1
})

// The view gets s, not h
export const Counter = Standard.component(Logic, (s, count) =>
  s.page(
    {},
    s.section(
      { as: "main", pad: 8 },
      s.grid({}, s.col({ span: 8 }, s.text("display", String(count)), s.button({ onClick: "ClickedAdd" }, "Add one")))
    )
  )
)
```

`Standard.component` returns a plain `effect/ui` HTML component. To mount it, render it on the server,
route to it or call `Component.provide`, use the API of `effect/ui` itself.

### Guarantees

| Rule                             | How it is guaranteed                                                                                                                                                                                                                                                                                                      |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A twelve-column grid             | `span` and `start` can only be 1–12; when a start is out of range, CSS shortens the span                                                                                                                                                                                                                                  |
| A fixed type scale               | The `role` of `s.text(role, …)` is one of seven string literals                                                                                                                                                                                                                                                           |
| The same spacing everywhere      | `gap` and `pad` can only be values on the spacing scale                                                                                                                                                                                                                                                                   |
| Colour is flat and has a meaning | An app has one theme, and every page and region is in its one colour. The eight colours of the palette are for marks that tell things apart (a tag, a card, a series of a chart). Their values are only in the stylesheet                                                                                                 |
| Flush left, not centred          | `align` has no `center`. What is written in a block starts at its top left, however large the block is made: tiles, cards, tabs and segments in a row all start on one line. Only a single glyph in a square of its own (a pictogram in a button, a page number, the letter of a roundel) has the same room on every side |
| No ornament                      | There are no rounded corners or shadows to choose                                                                                                                                                                                                                                                                         |

There is no `class`, `style` or `attr` on `s`. The key of the node type `Standard.Node` is a `symbol` that is
not exported, so the builders of `s` are the only way to make a node.

### What it does not restrict

- **Nesting is free.** `grid`, `col`, `stack`, `row` and `section` can be nested in one another in any way.
  Only two kinds of node are kept apart: blocks and inline text. `s.text` takes only inline nodes; all the other containers take both.
- **Columns inside a column.** An `s.grid` placed directly in an `s.col` continues the twelve columns of the outer grid through `subgrid`,
  so however deep the nesting, everything lands on the same column lines.
- **Outside components.** `s.child((h) => Chart(h, { props }))` puts in any `effect/ui` component,
  and its dependencies show up among those of the parent component. This is the only way out: that component is responsible for what it draws inside.

### Builders

| Builder                                                            | What it is                                                                                                                         |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `s.page({ scheme? }, …)`                                           | The root of a page: the font and the ground. It is also the container that the folding of the columns is measured against          |
| `s.section({ as?, tone?, pad?, gap?, label? }, …)`                 | A full-width region; its children are stacked vertically                                                                           |
| `s.grid({ gap?, align? }, …)`                                      | Twelve columns; a child that is not a `col` takes the full row                                                                     |
| `s.col({ span, start?, gap?, align? }, …)`                         | Spans a number of columns; its children are stacked vertically                                                                     |
| `s.stack({ gap?, as?, label? }, …)` / `s.row({ gap?, align? }, …)` | Vertical / horizontal (wraps automatically). With `as`, a stack is a landmark inside a column, such as an `article`                |
| `s.rule({ weight?, accent? })`                                     | A horizontal rule                                                                                                                  |
| `s.text(role, …)`                                                  | A block of text: `display` `title` `heading` `lead` `body` `caption` `label`                                                       |
| `s.em(emphasis, …)` / `s.link({ href, external? }, …)` / `s.br`    | Inline                                                                                                                             |
| `s.list({ marker?, ruled? }, …)`                                   | A list; every child is one item                                                                                                    |
| `s.facts({ beside? }, { name, value }, …)`                         | Facts about one thing: each a name and what it is. The names are small labels above their values, or beside them with `beside`     |
| `s.image({ src, alt, ratio?, caption?, srcset?, sizes? })`         | An image cropped to a ratio; with a `caption`, a figure; with `srcset` (`{ src, width }[]`), the browser loads the width that fits |
| `s.quote({ by?, from? }, …)`                                       | A quotation, with who said it and where                                                                                            |
| `s.table({ columns, rows })`                                       | A table of text; number columns are aligned right, with tabular figures                                                            |
| `s.button({ onClick?, kind?, type?, disabled? }, label)`           | A button                                                                                                                           |
| `s.field({ name, label, value, onInput, error?, … })`              | An input with a label and an error message                                                                                         |
| `s.form({ onSubmit, gap? }, …)`                                    | A form                                                                                                                             |
| `s.child(place)`                                                   | Puts in another component                                                                                                          |
| `s.props`                                                          | The props of the current component                                                                                                 |

The tokens are exported as Schemas (`Standard.Span`, `Space`, `Colour`, `Tone`, `Role`, `Emphasis`,
`Align`, `Ratio`, `Landmark`), so you can use them directly in the Schemas of a Model and of messages.

### Styles

The visual system is hand-written CSS Modules, one for every component, kept in the component's own folder (see the source layout above). At build time they are merged into one `dist/standard.css`.

- **Class names are typed.** `typed-css-modules` generates declaration files from the stylesheets, and what the builders write is
  `styles[`span-${span}`]` and `styles.col`. If a token has no class in the stylesheet,
  or a class name is misspelt, the library does not compile.
- **The built class names are stable and readable.** The library is built with Vite. The `.col` of the language is built as `s-col`,
  and the `.toggle` of the components is built as `s-ui-toggle`. Users of the library need no CSS Modules configuration:

  ```ts
  import "@nmnmcc/standard/standard.css"
  ```

The CSS features used in the stylesheets:

- `@layer standard.*`: all the styles are in cascade layers, and the order of the layers is fixed
- `@property`: `--s-span`, `--s-gap` and others are registered as non-inheriting, so the span and the gap of a column do not leak to its descendants
- `subgrid`: nested grids share the column lines of the outer grid
- `@container` and `cqi`: when the **page container** (not the viewport) is narrower than 48rem, every column takes the full row;
  the size of the titles and the gutter between columns change with the width of that container
- `:where()` gives the defaults zero specificity, so the token classes always win
- `:has()`: when a field has `aria-invalid` in it, the whole field changes colour
- `color-mix(in oklch, …)`, native nesting, logical properties, `text-wrap: balance / pretty`

It needs browsers that support these features (roughly: Chrome, Safari and Firefox from the end of 2023 on).

### Type safety

The source has no `any`, no type assertions, no non-null assertions (`!`),
and no `@ts-ignore`. The only `as` is `as const`. The `@ts-expect-error` lines in the tests
are there to check that code which breaks the rules really does not compile.

### Building another layer on top

`@nmnmcc/standard/Extend` is the door left open for libraries built on top (the `Ui` module of this package is built this way):
`node` / `content` / `contents` convert between content built with `h` and nodes; `builders(h)` gives all the builders;
`component` defines a component whose view returns nodes; `tone` / `accent` / `gap` / `pad` give the class names for the tokens.
Anyone who imports this entry point is responsible for keeping the result in Swiss Style; a page that does not import it cannot leave this system.

### Input

There are no hover styles: when the pointer rests on a control, nothing changes. A press gives the `:active` feedback, the same for a mouse and a finger.
The smallest touch target of a control is `--s-target` (44px for a fine pointer, 48px for a coarse one, `pointer: coarse`). `touch-action: manipulation` removes the tap delay.
With an input method (for Chinese, Japanese or Korean), `s.field` and `s.textarea` do not send `onInput` for each key while a word is being put together: they send it once, when the word is done. So a search does not start on half a word. While the word is being put together, the field keeps what is typed in it, whatever the Model says.

### A change of view

The navigator is the post of a revolving door, and every view is a leaf of that door. A change of view is the door turning by a quarter of a turn,
on the edge of the window the navigator is at, and which way it turns is said by the history:

- **The history goes on** (a link is pressed): the new view turns in from in front of the window, and the view that is left turns on the same way, back from the window. This is `in`.
- **The history goes back**: the door turns the other way. The view that is left turns out to the front, and the one before it comes back from behind. This is `out`.

Nothing slides across, up or down, and nothing moves at an angle.

```ts
// The Model keeps the entry of the history it is at: the `index` of the router's `Location`.
Navigated: ($, { route, at }) => $.evolve({ route, at }).viewTransition(Standard.turn($.model.at, at))
```

`Standard.turn(from, to)` takes two entries of the history and returns `["in"]`, `["out"]`, or an empty array for the same entry.

You do not need to mark which part will turn: what turns is the screen seen in the window, wherever the page is scrolled to, with whatever was in front of the page.
Things that should stay in place (for example the `navigator` of ui) carry a `view-transition-name`. The view in front of the window is over them for as long as it turns,
and the view behind it is under them. With no navigator a view turns on the edge of the window where the page starts.
**Nothing fades**: state changes instantly, and what changes place really moves. The colour of the page is the one thing that changes by degrees (`--s-tint`): it is not a state, it follows the content.
The duration tokens are `--s-quick`, `--s-move` and `--s-travel`; with the system's “reduce motion” setting, all of them are 0.

### New builders and options in this version

`s.code`, `s.listing` (code), `s.textarea`, `s.select`; `hint`, `suggestions`, `date` / `time` on `s.field`;
`current` on `s.link` (an external link gets an arrow automatically); `only`, `sticky`, `fill` on `s.col` (the first child fills the height left in this row, so cards side by side are the same height); `only` on `s.stack`.

### Added while building the bank example

`examples/bank` is a whole banking app written with this package, built to find out what was missing. What it turned up is now in the library:

- `s.facts`: names and their values, such as the lines of a payment before it is sent.
- `href` on `s.tile`: a tile that leads to a place is a link, and looks no different.
- `dense` on `s.board`, and `only` on its columns: rows of body text for a long list, and columns that are left out of a narrow page so that the last one, the amount, is never pushed out of sight.
- `colour` on `s.progress`, for telling several apart.
- `inputMode`, `autoComplete` and `autoFocus` on `s.field`; `hint` and `error` on `s.select` and `s.textarea`.
- `disabled` on every action of `s.dialog`.
- 23 more icons, among them `account-balance`, `credit-card`, `payments`, `savings` and `swap-horiz`.

And what it found wrong is fixed: a long value no longer breaks out of a tile; a sheet on a narrow screen no longer lets a line of the page show above it; code inside muted text keeps its contrast on a tinted surface.

`examples/estate`, an estate agency, was built the same way, and added:

- `image` on `s.tile`: a picture across its top, edge to edge, for a tile that leads to a thing to be seen, such as a home.
- `actions` on `s.tile`: what can be done to the thing the tile shows, such as removing a saved home. They are large buttons across the tile's foot, edge to edge and touching, the same as the answers of a `dialog`, and made by the same code: part of the tile's block, so there is no doubt what they act on, and each a block of its own, a step from the surface, so there is no doubt it can be pressed. A button set under a tile, with a gap between, did not say what it acted on.
- `actions` on `s.card`, and the new `s.item`: the same list, for the same reason. A card's are across its foot (the sum of an order, and “Check out”). `s.item` is a row of a ruled `s.list` with its actions at the end of the row, as high as the row and out to its edge; on a narrow page they are across its foot. A row of buttons inside a list row, or a button under a card, is no longer needed.
- **No frames, except on what is active.** Everything that was drawn as an outline is now a solid block, a step from the ground towards the text: the secondary `button`, `field` / `select` / `textarea`, the box of a `check`, the track of a `toggle`, the segments of a `choice`, a `tag` with no colour, a `key`, and the panel of a `popover` and a `menu`. A frame is left for one thing only: what is active. A field is framed while the caret is in it, and whatever has the keyboard's focus keeps its ring. A disabled field is a lighter block (it used to be dashed), a wrong one is a red block, and a read-only one is as light as what is only shown. This replaces “a field is a framed, empty box” below.
- **Two actions at most, and one alone is as wide as its surface.** A surface has one action that goes on and one that doesn't, and no more: `actions` is `[action]` or `[secondary, primary]`, and the type refuses anything else. How wide they are follows from how wide the surface is. A surface up to 36rem wide is one column of a page (a tile, a card, a sheet, a dialog): its actions share the whole foot, one filling it from edge to edge and two taking half each. A wider surface is a band across the page, such as a notice over the whole measure or a row of a list: there each action is 16rem wide, and they stand at the end of the foot. They are at the foot of the surface however high it is made, not under the last line of what is written. A third thing to do goes in a `menu`, or in the surface itself.
- **A notice is as wide as what it says.** A line of text ends at 68ch, so a notice ends there too, with its margin on each side; it used to run across the whole page, however short its sentence. In a narrower column it is as wide as the column.
- `actions` on `s.notice` and on `s.sheet`: the same list again. A notice's are across its foot (“Your basket is empty”, and “Go to the menu”); a sheet's are across its bottom, in view whatever it is scrolled to, and on a narrow screen over the button that closes it. The `dismiss` button of a notice is drawn the same way: at its end, as high as the notice.
- An action with no `onPress` submits the form it is in, so a card at the end of a form can carry the button that sends it.
- `actions` on `s.dialog` is now the same list: `[{ label, onPress, icon?, disabled?, primary? }]`, in place of `{ primary, secondary? }`. Mark the one that goes on `primary`, and put it last.
- `error` on `s.check`, for a consent that has to be given.
- **An error is red, whatever the accent is.** It used to take the accent, so on a green page what was wrong was said in green. The new `--s-wrong` is the red as text, picked for the ground it is on like `--s-read`; fields, selects, textareas and checks use it.
- In `s.options`, `s.tabs` and `s.pagination`, what can be chosen is now in the text's colour, and only what can't be is muted. Before, a value that was not chosen and one that could not be chosen looked the same.
- **A field is a framed, empty box.** It used to be a tinted block, the same as a card or a listing, and could not be told from something that is only shown. Now what is shown is a filled block and what is filled in has a frame; the frame doubles and takes the accent with the caret in it, is dashed when disabled, and goes back to a block when `readOnly`.
- On `s.field`: `required`, `icon`, `prefix`, `suffix`, `action` (a button at the end of the box, to clear what is typed or show a password), `maxLength` with a count, `min` / `max` / `step`, `readOnly` and `onBlur`. `s.textarea` takes `required`, `maxLength`, `rows`, `readOnly` and `onBlur`; `s.select` takes `required`, `icon` and `placeholder`.

`examples/cafe`, a café to order from, added:

- `s.stepper`: a small whole number between two buttons, for how many of a thing. A slider is for a wide range, and a field for a number that is typed; neither suits “two flat whites”.
- 12 more icons, among them `local-cafe`, `bakery-dining`, `shopping-bag`, `takeout-dining` and `redeem`.
- **Tints don't stack.** A ruled list in a card used to put its tint on the card's, and muted text in it fell below the contrast it is picked for. Now the list's items are cut out of the card, down to the ground the card is on.

`examples/blog`, a journal to read and to write for, added what long text needs:

- `s.quote({ by?, from? }, …)`: somebody else's words, on a surface of their own and in the size of a lead, with who said it and where under them. It is a `figure` with a `blockquote` in it, so a screen reader is told that the words are quoted.
- `caption` on `s.image`: the image becomes a figure, with the caption set small under it.
- `as` and `label` on `s.stack`: a landmark inside a column, such as the `article` of a page that has an aside beside it. A `section` is always as wide as the page, with the page's margin.
- 6 more icons: `article`, `chat`, `sell`, `rss-feed`, `inventory-2` and `edit-note`.

### Text selection

An interface is for pressing, not for selecting text by dragging: by default, no text on the page can be selected. To let the text of a region be selected and copied, say so explicitly:

```ts
s.section({ as: "main", select: true }, …)   // the text in this region can be selected
s.stack({ select: true }, …)
s.listing({ select: true }, code)             // make a single piece of code selectable
```

- Buttons and other controls inside such a region still cannot be selected.
- What you type into an input can always be selected; these rules do not change that.
- On the docs site, only the body region (`main`) has `select` on; the header, the navigator and the pager cannot be selected.

### Fonts

Standard ships no font and does not force any one typeface on you: there are too many to choose from. The app loads its own fonts, then tells Standard which they are with custom properties:

```css
:root {
  --s-font: "Geist Variable"; /* body text and headings */
  --s-font-mono: "Geist Mono Variable"; /* optional: code */
}
```

- **A neo-grotesque is recommended** (in the line of Helvetica, Univers, Akzidenz-Grotesk): the type scale, the two weights and the icons were all designed against this kind of typeface.
- **When none is set**, the one that comes with the system is used (Helvetica Neue / Helvetica / Nimbus Sans / Arial).
- **Only one family.** It is best to have two weights, regular and bold. A family with only one weight works too: the browser then synthesises the bold (`font-synthesis: weight`; italic and `small-caps` are still not synthesised).
- The docs site uses the variable fonts of [Geist](https://fonts.google.com/specimen/Geist) and its companion [Geist Mono](https://fonts.google.com/specimen/Geist+Mono) (OFL-1.1, self-hosted by the site through `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`): one file holds all the weights 100–900, so the regular and the bold come from the font and are not synthesised.

### Light and dark

A page is light all over, or dark all over:

```ts
s.page({ scheme: "auto" }, …)   // or "light", "dark"; the default is "auto", which follows the system
```

- **Paper and ink swap**: `paper` is what the page is printed on, `ink` is what it is printed with. In the light scheme it is black on white, and in the dark scheme the two swap; every ground, surface and text colour defined from them changes with them.
- **Surfaces follow the ground**: cards, notices, sheets, code blocks, table headers and the first level of the navigator are all “the ground, one small step towards the text colour”. So they are light in the light scheme and dark in the dark scheme. The light scheme no longer has whole dark regions, and the reverse is true too.
- **The palette does not change**: a red block is the same red in both schemes, and the text on it is the same white. What changes is which colour is picked when “a colour is used as text”: the readable one, chosen by the lightness of the ground it is on.
- **`tone: "ink"`** is the scheme reversed for one region. It appears only when it is asked for explicitly; components no longer use it by default (`navigator`, `tile` and `board` used to be on ink by default, and now follow the page by default).
- **Buttons and other small blocks** are still filled with the text colour (white on black in the light scheme, black on white in the dark scheme).

### The colour algorithm

The colours of the palette are not picked by eye: they are computed from hues (`src/standard/colour/colour.ts`, exposed as the `Palette` module), which guarantees that any hue is vivid and readable.
The computation is done in OKLCH. Readability is measured by WCAG contrast ratio, and the threshold is the 4.5:1 required for body text.

1. **The block of colour**: for every lightness, take the highest chroma a screen can show at that hue (capped at 0.22; anything higher is harsh on the eyes). From these, find the most vivid one on which paper-coloured text is readable and the most vivid one on which ink-coloured text is readable. The more vivid of the two is the block of colour, and the text on it is the kind that goes with it; when the two are equally vivid, paper-coloured text is used. So yellow (which is only yellow when it is bright) is bright and has ink-coloured text on it; blue is deep and has paper-coloured text on it.
2. **A colour used as text**: often the colour of the block cannot be used directly for text (yellow text on paper is not readable). So every hue has two more colours: the most vivid one that is readable on paper, and the most vivid one that is readable on ink. Links, the accent and the focus ring pick between them by the ground they are on (`--s-read`); blocks of colour still use `--s-mark` / `--s-on-mark`.
3. **Muted text**: the text colour is pushed towards the ground until it is only just readable. A colour that is already at the threshold (such as paper-coloured text on a red block) is not weakened any further.

The tests check this for every degree of hue, 0–359:

| Guarantee                                             | Measure                                                                                        |
| ----------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| The block of colour is vivid                          | Chroma is at least 0.14, and is the highest possible at that lightness                         |
| The text on a block of colour is readable             | Contrast ≥ 4.5                                                                                 |
| A colour used as text is readable on paper and on ink | Contrast ≥ 4.5, and this also holds on surfaces slightly tinted from the ground, such as cards |
| Muted text is readable on every ground                | Contrast ≥ 4.5                                                                                 |

### The theme

An app has one theme, and the theme has one colour: the accent. Every page, every region and every group of the navigator is in it; no part of the app has a colour of its own. It is everywhere, but faint: the paper and the ink take its hue at a chroma of at most 0.016 (`Palette.faint`), and every surface, being the paper a step towards the ink, takes it too. What is active is a block of the accent at full strength, and is still the one thing in colour. With no theme the accent is the red, on neutral paper and ink. To change it, give any colour, as a hex code, in the `head` of the root component:

```ts
Standard.component(Logic, view, {
  head: () => [Standard.theme("#0a7cff")]
})
```

From that one colour, `Palette.themed` works out the other colours of the theme: the paper and the ink, muted text on each, the red that says something is wrong on each, the block of the accent, what is written on it, muted text on it, and the accent as text on paper and on ink. Only the hue of the colour and its chroma (up to the same cap of 0.22) are taken; how light it is is not. So every guarantee above holds. The tests check them for every hue 5 degrees apart, from grey to more chroma than a screen can show. A colour with little chroma gives a quiet theme, and a grey gives the greys. A block of the accent is then only as vivid as the colour given.

It is a stylesheet in the head (`:root { --s-accent: … }`), not a `style` on an element, so it works under a Content Security Policy with no `'unsafe-inline'` for styles: `effect/ui` puts the page's nonce on it, on the server and in the browser. It may change while the app runs. A text that is not a hex code changes nothing.

The tinted paper is never darker than the neutral white, and the tinted ink never lighter than the neutral black, to the eye. So the eight colours of the palette, which are worked out for the neutrals, are as readable in any theme; the tests check this for every hue 5 degrees apart.

### The colour of the content

The content has a say in the colour of the page. A picture given `sample` is read in the browser:

```ts
s.image({ src, alt, sample: "visible" }) // counts while it is in the window
s.image({ src, alt, sample: "mounted" }) // counts for as long as it is on the page
```

- **What it takes**: the colour the eye takes from the picture, not its average (`Palette.dominant`). The pixels are sorted by hue, a pixel with more chroma counts for more, and the colour is the mean of the hue there is most of. A picture with almost no colour is grey.
- **How much it counts**: with `"visible"`, the share of the window it fills, from the first part of it that comes into the window; with `"mounted"`, as much as one that fills the window. The theme's own colour counts as much as a quarter of the window (`Palette.keep`).
- **The grounds go by proportion** (`Palette.mix`): the paper, the ink and the surfaces take the colours by how much each counts, so the page takes a picture's colour by degrees as it comes in. What is mixed is the faint tint each would give on its own, so a pale picture pulls as hard as a vivid one, and a vivid theme no harder than a quiet one. An app with no theme has grounds of no colour, and a picture tints them from there. They are mixed in a straight line through OKLab, not round the circle of hues, where halfway from red to teal is an orange that is in neither. Where the hues do not agree, the tint goes towards none: what is seen is a quieter hue, never another one.
- **The accent is one hue**: it must be vivid, so it can't be halfway between two. The picture that counts most gives it, as soon as it counts more than the theme's own colour; one with too little chroma to have a hue never does. Its hue is turned towards the theme's own by half the difference, and by 15 degrees at most, so it is the content's colour and still the app's, and it has at least the chroma of the theme's own. From these two colours the whole theme is worked out again, with every guarantee above.
- **How it changes**: every colour of the theme is registered with `@property`, and the page moves from one theme to the next in `--s-tint` (900 ms; at once with reduced motion). As the page is scrolled, the colour follows what is in the window; when nothing counts, it goes back to the theme's own.
- **Content Security Policy**: the colours are a stylesheet the script makes (`document.adoptedStyleSheets`), not a `style` element or attribute, so a policy with no `'unsafe-inline'` and no nonce lets it in. The page is read only in the browser; on the server, and until the pictures have loaded, the page is in the theme's own colour.
- **Pictures from another origin**: a canvas can read a picture from another origin only with that origin's leave (CORS). The picture on the page is loaded as it is; for its colour it is loaded again with `crossorigin="anonymous"`, and if the origin does not allow that, it is not sampled.
- A browser without constructable stylesheets or `IntersectionObserver` keeps the theme as it is.

The eight colours of the palette are not part of the theme. They are for marks that tell things of one kind apart: a tag, a bullet, a card, a tile, a series of a chart.

Every value of the eight colours in the stylesheet must equal the output of the algorithm, and the tests compare them line by line. To use a different hue, change `hues` in `colour.ts`, then copy the computed values into `tokens.module.css`.

```ts
import { Palette } from "@nmnmcc/standard"

const orange = Palette.swatch(55)
Palette.hex(orange.fill) // "#fe8400", the block of colour
Palette.contrast(orange.on, orange.fill) // ≥ 4.5
Palette.hex(orange.onWhite) // "#954b00", orange used as text on paper

const given = Palette.oklch("#0a7cff") // any colour; undefined if it is not a hex code
const ours = given && Palette.like(given) // the colours of a palette like it
```

### Icons

The icons are from [Material Symbols](https://fonts.google.com/icons): Sharp, weight 700, filled (`@material-symbols/svg-700`, Apache-2.0).
The reasons for choosing it: the ends are cut square, not round, which agrees with the rule “no rounded corners”; at weight 700 it does not look thin next to bold sans-serif type; and a filled, flat shape is exactly the pictogram of a signage system.
Of the others compared, Carbon is too thin; Lucide, Tabler and Phosphor are lines with round ends; and the shapes of Remix and Bootstrap are not consistent enough.

```ts
s.text("body", s.icon("schedule"), " Leaves in 4 minutes")
s.button({ icon: "download", onClick }, "Download the report")
s.icon("lock", "Locked") // when it stands alone, give it a label: that is what a screen reader reads
```

- **An icon is one glyph in a line**: as high as the text, in the colour of the text, one flat shape. It has no colour, size or weight of its own to choose.
- **Before a word it is half an em from it**: one unit at body size, and less in smaller type such as a `tag`, so it is never further from its word than the two are from the edge of the button, row or tag they are in. Write one space between them (`s.icon("schedule"), " Leaves…"`); the stylesheet adds the rest. An icon with a label stands alone and has no such margin.
- **It goes next to a word and does not replace the word.** In one list, either every item has an icon or none has.
- **The icon set is a token**: `Standard.Icon` is a selection of 108, under Material's own names (`open-in-new`). A name that is not among them does not compile. To add one, add one line to `icon.ts` and one to `icon.module.css`, in `src/standard/icon/`.
- **How it is built**: in the stylesheet every icon is a `mask`, and the SVG is inlined into `dist/standard.css` at build time. Users of the library do not need to install an icon library.
- **Where they are used now**: before the title of a `notice` (`info` / `warning`; `icon` replaces it); on the close buttons of `sheet`, `dialog` and `notice`; at the end of external links; on the collapse button of the navigator.
- **`icon` as an option**: on `button`, `tile`, `tag`, the items of `menu`, the items of `tabs` / `choice` / `options`, and the pages of `navigator` (before the name). The groups of `navigator` must have an icon.
- Directions are not shown with icons: that is still `arrow`, one shape turned in eight directions.

## `Ui`: interactive components

Interactive components built on top of the `Standard` module.

Two starting points:

- **Everything is designed around interactive components, not around screen space.** Every builder is a component that “a person does one thing to”: press, choose, switch on and off, follow, close.
- **The app is one canvas with no edges, and the screen is only a window onto it.** Nothing is fixed to the window. The navigator is the post of a revolving door, and the page is a leaf of that door: a thing that opens (`sheet`, `dialog`, the pane of the navigator) comes in front of the page, and the page turns away from it on the navigator.

Like Metro, it learns from the signage of public transport. But what it takes is the **method**, not the **look**: one sign says only one thing and can be read at a glance;
direction is shown by position and arrows; colour tells things of the same kind apart and never carries the meaning alone; at any time you know where you are and what comes next.
It does **not** copy lines, stations and maps: an app is not a network of lines.

From Metro itself it takes five ideas: clean, light, open, fast; celebrate typography; alive in motion; content, not chrome; authentically digital. The ideas were right, and the way Metro carried them out was not. Standard works each one out again for today. Where Metro went wrong with each, and what Standard does in its place, is on the Principles page of the docs site.

### Usage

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
  s.page({}, s.section({ as: "main" }, s.toggle({ label: "Step-free routes only", on, onChange: () => "Switched" })))
)
```

`s` is all the builders of `Standard` plus the ones here.

### Components

| What you do           | Builders                                                                                                                                                    |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Press                 | `tile`, and `button` from `Standard`                                                                                                                        |
| Choose one of several | `tabs` (switch view), `choice` (segmented), `options` (a list), and `select` from `Standard`                                                                |
| Toggle and check      | `toggle`, `check`                                                                                                                                           |
| Input                 | `slider`, `stepper` (how many of a thing); from `Standard`, `field` (with `hint`, `suggestions`, `date` and `time`) and `textarea`                          |
| Expand and pop up     | `disclosure` (those with the same name form an accordion), `menu`, `popover`                                                                                |
| Take over the page    | `sheet` (at the side / along the bottom), `dialog` (a question that needs an answer), `fullscreen` (one thing given the whole window)                       |
| Inform                | `notice`, `toasts`, `progress`, `skeleton`                                                                                                                  |
| Wayfinding            | `trail` (the way you came), `navigator` (the navigator: a sidebar, top bar or bottom bar), `pager` (the way on), `pagination`, `route` (steps and progress) |
| Grouped content       | `card`, `carousel`, `board`, `item` (a row of a list, and what can be done to it)                                                                           |
| Signs                 | `bullet`, `arrow`, `flap` (a split-flap readout), `tag`, `avatar`, `key`                                                                                    |
| Show numbers          | `lines` (and areas), `bars`, `pie` (five parts at most), `radial` (one value, as a ring), `radar` (three series at most)                                    |

For the demo of every component, its options and its behaviour under the three kinds of input, see the docs site. For things that are not provided (tooltips, donuts, custom-drawn dropdowns, date pickers,
context menus and so on) and what to use instead, see the Not provided page of the docs site.

### Charts

`lines`, `bars`, `pie`, `radial` and `radar` show numbers. They are SVG, made on the server and drawn with no script, and they keep the rules of every other component:

- **What is written in them keeps its size.** The marks are scaled to the size of the chart; the values on an axis and the names of the series are on the type scale, in tabular figures, and are never scaled with it.
- **Names are on the data.** In `lines` and `bars` the name of each series is beside its end, in its colour as text, and there is no legend. Round a middle there is no such place: a small part of a `pie` has no room for a name, and the lines of a `radar` cross. There the parts or the things are a list beside the chart, flush left, in the order they have in it, each with a square of its colour. Colour helps; the name says which.
- **No tooltip.** With `onSelect`, a press anywhere in a column chooses its point. Held down and moved along the chart, a finger or a mouse takes the point with it, so a column narrower than a finger never has to be hit. The arrow keys move from point to point, because the points are native radio buttons, as in `tabs`. The values there are in the readout over the chart, on split flaps (`flap`), and a stop marks the point on each line. `at` is the point chosen, and the Model keeps it.
- **The numbers are a table.** Under every chart is `s.table` of its numbers, in a `disclosure`. A screen reader reads the table; the chart itself is hidden from it. A `compact` chart, to be read at a glance beside a number, has no table: its name, said to a screen reader, gives the numbers.
- **The type keeps them readable.** Eight series at most (there are eight colours), five parts in a `pie`, one value in a `radial`, three series in a `radar`. A `compact` chart has one series.
- **Flat colour, never laid over itself.** Areas are stacked, a radar's series are lines, a pie is a whole circle with no hole, and a bar has square ends.
- **They move, and nothing is drawn in.** When the values change, the marks move to the new ones on `--s-move`; nothing moves when the page opens, and with reduced motion nothing moves at all. Lines and radars move too: where the stylesheet cannot move the shape of a path (Safari has no `d` in CSS), a small script moves each point, in the same time and on the same curve, and Shift slows it as it slows everything else.

### The navigator, and a block of colour for “selected”

The navigator (`navigator`) is the old sidebar made general: every place in the app that you can go to is in it, on two levels. The first level is the groups (an icon and a name); the second level is the pages of the selected group. It can be placed in three positions:

| `place`                | First level                                                                                                                           | Second level                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `"side"` (the default) | A column against the starting edge of the page, always there and always as wide: the link home, and under it the groups, one to a row | In the same column, in front of the groups: it turns in over them, and the row at its head turns it out again |
| `"top"`                | A row along the top, with icons and names                                                                                             | A list that drops straight down from under the pressed group and hangs over the page like a menu              |
| `"bottom"`             | A row of tabs along the bottom (the icon above the name), within reach of the thumb. Made for four or five groups                     | A pane that turns up over the tabs, with the page names listed vertically                                     |

In a narrow window (a mobile device) it is always the bottom bar, whatever `place` says.

```ts
s.page({},
  s.navigator(
    {
      label: "Contents",
      brand: { name: "Standard" },
      place: "side",      // or "top", "bottom"
      shown: model.group, onShow: (index, as) => Message.ShowedGroup({ index, as }),
      open: model.pane !== null,   // only the groups, by default
      onClose: (as) => Message.ToggledPane({ open: false, as }),
      onLeave: (as) => Message.LeftNavigator({ as }),   // show the group of the current page again, and close a sheet or a menu
      home: { label: "Home", href: "/" },
      groups   // { label, icon, links: { label, href, icon?, current? }[] }[]
    },
    s.section({ as: "main" }, …),
    s.toasts({ label: "Notifications" })
  )
)
```

- **Home, and the brand mark**: `home: { label, href }` is the link to the page the app starts at. It comes first in the first level, as a house. There is no hamburger button. When `brand: { name, icon?, src? }` is given, the mark and the name of the app are the link home, in place of the house. The mark can be an image or an icon; when neither is given it is a block of the accent. With the bottom bar it is in the bar along the top of the page.
- **The back button**: with `back: { label, onPress, disabled? }`, an arrow sits in the corner where the page starts, before the brand mark. It points back, always.
- **Closing and opening**: normally only the first level shows. Pressing any group opens the second level; pressing a group only changes what the second level shows. It does not navigate to a page, and it is the Model that opens it in the same `onShow`. `onClose` is sent when the second level is to go: by pressing the selected group in the top bar and the bottom bar, and by the row that goes back at the head of the second level in the sidebar.
- **Leaving it**: `onLeave(as)` is sent when a press or the focus lands outside the navigator, while it shows a group that the current page is not in, or while its second level is open in a top bar or a bottom bar. The Model shows the group of the current page again, and closes the second level unless `as` is `"docked"`: the sidebar stays as it is. A small script listens for this, and only while there is something to put back. The second level that closes is the one that was open: it turns back with the list it had, and the list of the current page's group takes its place only after, when nothing of it is seen.
- **The sidebar is one whole, with its levels in depth**: it is always there, always as wide, and takes its room from the page. Its two levels are not side by side: the second level is in front of the first. It turns in over the groups on the edge of the window, as the next leaf of a door, and turns out again, and the groups stay behind it all the time. For the Model it is `"docked"`: on a page change it stays as it is, and the new page turns in.
- **Sheet (`sheet`)**: the bottom bar. Its second level takes up no space: it comes up in front of the page.
- **A revolving door**: the navigator is the post, and the page is a leaf of the door. Whenever something is in front of the page (the second level of a top bar or a bottom bar, a `sheet`, a `dialog`), the page turns away by 15 degrees on the edge of the window the navigator is at. It is seen in depth, so its far edge is smaller, and the further back a part of it is, the more of the page's ground it takes: paler in the light scheme, darker in the dark scheme. It turns back when nothing is in front of it. What comes in does not slide in: it is the next leaf of the door, and turns in on the same post, from a quarter of a turn out of the window. That is how a `sheet`, a `dialog` and the pane of the navigator come in. At rest a `sheet` and a `dialog` are never over the navigator. Whatever turns up is over it while it turns. Whatever turns down goes under it, as a thing that falls goes behind the bar it falls past. Along the bottom a leaf turns up as it comes in, and down as it goes out. Along the top it is the other way round. At the side a leaf turns across the column, and is over it both ways. A `menu` and a `popover` are drawn out of their button, and the page does not turn for them. A small script tells the stylesheet where the window is on the page (`--s-ui-seen`), so the turn is right wherever the page is scrolled to.
- **The top bar**: the list turns down out of the bar and hangs over the page. It takes up no space; for the Model it is a `"menu"`. After a page is chosen it closes, as the new page turns in.
- **`as`**: the last argument of `onShow` and of `onClose` tells the Model how the navigator is held in the window where the press happened: `"docked"` for the sidebar, `"menu"` for the top bar, `"sheet"` for the bottom bar (in a narrow window it is always `"sheet"`). From this the Model decides whether to close it on a page change.
- **A page change is always the same movement**: the door turns. The sidebar stays as it is. A bottom bar or a top bar is closed in the same update: its second level was in front of the page that is left, so it goes with that page.
- **Colour**: the selected group and all of its second level are one block of the accent. Every group is in it: a group has no colour of its own. A group that is not shown is in the text colour, as the link home is: only what is active is in colour. The text on the block is the ink or the paper that goes with the accent. The current page is the other way round: its ground is the colour of the text, and its text is the accent. In all three positions the list runs vertically, and the block of colour sweeps from the old row to the new one, in step with the page; the names do not move.
- **A group must have an icon**: in the bottom bar the icon is over the name, and in the others before it.
- **A name along the bottom is never cut off**: the tabs are as wide as each other while they fit, a tab is never narrower than the longest word of its name, and a name of two words goes onto two lines. When more groups are given than fit, the bar scrolls sideways, as `tabs` do. There is no “More” tab, which would put places out of sight: the pages are already one press behind each group. Name each group in one or two short words.
- **Popover direction**: `menu` and `popover` open downwards by default; they open upwards when there is not enough room below the button and there is more room above it. The arrow on the button points in the direction it will open, even before it is open, and the opening animation is pulled out from the button in that direction. The direction is decided again when the page scrolls and when the window changes.
- **No lines as markers**: selected, current and emphasised things are always whole blocks of colour. The selected item of `tabs`, `options` and `pagination` is a block of colour; `card` and `tile` are filled completely when a colour is given; `notice` and `sheet` are surfaces one step deeper than the ground, and `dialog` is a block of the accent; `pager` is two blocks side by side; links are in the accent and bold, with no underline.

- **Where you are**: the name of the page is the largest text on the page; in the `header`, the current page and the tab it is in are marked.
- **Where to go**: the `pager` at the foot of the page gives the names of the previous page and the next page. All the others are in the `header`, two taps away at most: the tab, then the page.
- **Where you came from**: the page you go to turns in over the one you leave, and on going back it turns out again, the way it came. When there really are levels, there is `trail`.

### Motion

**Nothing fades.** State changes instantly; a thing whose position changes moves over as a whole block, so that the eye can follow it. The colour of the page follows the content, slowly (see “The colour of the content”); it is never a state.

- **A view change is the door turning**: `Standard.turn(from, to)` says from two entries of the history whether the view turns in (the history goes on) or out (it goes back). What turns is the screen seen in the window (wherever the page is scrolled to): the new one in from the front as the old one turns on to the back, or the other way round; `navigator` and `toasts` stay in place.
- **The page turns away from what opens**: a `sheet`, a `dialog` and the pane of the navigator come in front of the page. The page does not slide: it turns by 15 degrees on the navigator, and the shade on it comes and goes with the turn. A page with no navigator has nothing to turn on: it slides away from a sheet by as much as the sheet slides in.
- **The large buttons at the bottom of a dialog**: when `dialog` is given `actions` (a list; `tile` takes the same one), the answers are large buttons side by side at the bottom, flush against the left, right and bottom edges of the dialog, with no gap between them (a little like Carbon). The primary button comes last, and is a block of the dialog's text colour with text in the colour of the dialog's ground. The others come before it, and are one step darker or lighter than the ground of the dialog. When there is only one button, it fills the bottom from edge to edge.
- **A dialog on a page with no navigator**: a thin backdrop in the colour of the page's ground is laid over the page. In the light scheme this makes what is behind lighter (whiter), and in the dark scheme darker. The backdrop and the dialog appear and disappear together, and they do not fade.
- **State changes instantly**: in `tabs` and `options`, the selected item becomes a block of colour at once, with no colour transition.
- **Readouts flip**: `flap` is a split-flap board, as at an airport. Each cell is a drum of flaps, and a glyph is on two of them, its top half on one and its bottom half on the next, with the hinge between. When the value changes, the flaps fall one after another through every glyph between, each one hinged on the middle of the cell, in shade when it is edge on. The drum turns one way only: from 7 to 6 is by way of 8, 9 and 0 to 5. A cell that goes from a figure to a figure has a drum of the ten figures; any other has every glyph. Each cell turns by itself, so they come to rest one after another. One flap takes `--s-quick` to fall. On the drum are the figures, the capital letters, the space, and / : - . , % $ +: enough for a time, a code, a price or a per cent.
- **One thing takes the window**: `fullscreen` is a part of the page that can be given the whole window, such as a picture, a map or a chart. It moves and grows, whole, from its place to the edges of the window, over the navigator too, and goes back the same way. It is not in front of the page, so the page does not turn for it. It is one `dialog` element all the time: on the page it fills its place, and over the window it is a modal, so what is in it is never made again and only gets a new size (a map that draws on a canvas should watch its box, as MapLibre does). The way in and the way out are one button in the corner where a page starts, and it never hides. Over the window it has a row of its own along the top, so nothing that is shown is under it; Escape asks to leave too. Toasts stay over it.
- `menu` / `popover` are “pulled” out of the button (what moves is the edge); `dialog` turns in on the navigator, or with no navigator is lowered from above the window; `toasts` are in the top corner of the window, at the end of the line, one under another with a hairline between them; each turns in on the window's edge and turns out the same way. Give each `s.notice` in it a `key`, such as the toast's id: then the one that is taken away is the one that turns out. They are over everything else in the window, always: `s.toasts` is in the browser's top layer, and is put in it again, last, whenever a sheet or a dialog opens.
- Duration tokens: `--s-quick` (parts of a control), `--s-move` (things on the page), `--s-travel` (a leaf of the door turning); with the system's “reduce motion” setting, all of them are 0.
- **Shift slows everything**: while Shift is held down, every movement in the window takes ten times as long, so that it can be looked at. One that is on its way is slowed from where it is. A link of the app that is pressed with Shift down is followed in this window, not opened in a new one, so a change of view can be looked at too; a link that goes somewhere else is left to the browser. `s.page` does this.

### One interaction model

All the components share one `.control` in the stylesheet, so the mouse, the finger and the keyboard get exactly the same states:

- **There is no hover state.** When the pointer rests on a control, nothing changes: a finger cannot hover, so a hover state is a state that some people will never see. There is not a single hover rule in the stylesheet.
- **A press** gives the same `:active` feedback for a finger, a mouse button and the space key, and it shows at once.
- **The focus** ring shows only with keyboard focus (`:focus-visible`). It is drawn inside the control, so a scroll container does not clip it.
- **Disabled** looks the same everywhere: grey, and it does not respond.
- A target is never smaller than `--s-target` (44px for a fine pointer, 48px for a coarse one); `touch-action: manipulation` removes the tap delay.
- As far as possible, keyboard behaviour is left to native elements: the arrow keys of a radio group, space / enter on a button, and Escape and the focus trap of a dialog.

### Still Swiss Style

The stylesheet holds the same line as `Standard`: no shadows, no centred text. The only curves are true circles: the line roundels, the station markers, and the circle of a `pie` or a `radial`.
The class names come from typed CSS Modules (and are built as `s-ui-*`); the builders take no `class` / `style`.

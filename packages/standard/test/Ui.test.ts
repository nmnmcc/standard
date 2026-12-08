import { assert, describe, it } from "@effect/vitest"
import { Array, Effect, pipe, Schema } from "effect"
import { Component, UiSchema } from "effect/ui"
import { HtmlServer } from "effect/ui/html"
import { Ui } from "../src/index.ts"
import styles from "../src/ui/arrow/arrow.module.css"

/** Every stylesheet of the components, by file. */
const sheets = import.meta.glob("../src/ui/*/*.module.css", { query: "?raw", import: "default", eager: true })
// The tests read the rules as one line each, however the formatter sets them.
const css = Object.values(sheets).join("\n").replace(/\s+/g, " ")

/** The classes a stylesheet defines, by their published names. A class from another stylesheet is named through `:global`. */
const classesOf = (sheet: string): ReadonlyArray<string> =>
  Array.dedupe(
    (sheet.replaceAll(/:global\([^)]*\)|@layer [^{;]*/g, "").match(/\.[a-z][\w-]*(?=[^;]*\{)/g) ?? []).map(
      (name) => `s-ui-${name.slice(1)}`
    )
  )
const defined = Array.flatMap(Object.values(sheets), classesOf)

const View = Schema.Literals(["departures", "journey"])

const Message = UiSchema.TaggedEnum({
  ChoseView: { view: View },
  SwitchedStepFree: { on: Schema.Boolean },
  PressedRow: { index: Schema.Number },
  ClosedSheet: {}
})

const Station = Ui.component(
  Component.define({
    name: "Station",
    model: Schema.Struct({ view: View, stepFree: Schema.Boolean, open: Schema.Boolean }),
    message: Message
  }).logic({
    init: () => ({ view: "departures", stepFree: true, open: false }),
    update: {
      ChoseView: ($, { view }) => $.evolve({ view }),
      SwitchedStepFree: ($, { on }) => $.evolve({ stepFree: on }),
      PressedRow: ($) => $.evolve({ open: true }),
      ClosedSheet: ($) => $.evolve({ open: false })
    }
  }),
  (s, model) =>
    s.page(
      {},
      s.section(
        { as: "main" },
        s.tabs({
          name: "view",
          label: "View",
          value: model.view,
          onChange: (view) => Message.ChoseView({ view }),
          items: [
            { value: "departures", label: "Departures" },
            { value: "journey", label: "Journey" }
          ]
        }),
        s.text("body", s.bullet({ colour: "green" }, "4"), " towards the harbour ", s.arrow("up-right")),
        s.toggle({
          label: "Step-free only",
          on: model.stepFree,
          onChange: (on) => Message.SwitchedStepFree({ on })
        }),
        s.check({
          name: "alerts",
          label: "Tell me about delays",
          checked: false,
          onChange: (on) => Message.SwitchedStepFree({ on })
        }),
        s.choice({
          name: "when",
          label: "When",
          value: "now",
          onChange: () => Message.ClosedSheet(),
          items: [
            { value: "now", label: "Now" },
            { value: "later", label: "Later", disabled: true }
          ]
        }),
        s.tile({
          label: "Line 4",
          value: "3",
          note: "minutes",
          colour: "green",
          onPress: Message.PressedRow({ index: 0 })
        }),
        s.route({
          label: "Line 4",
          colour: "green",
          at: 1,
          onSelect: (index) => Message.PressedRow({ index }),
          stops: [{ name: "Depot" }, { name: "Market", note: "Change for 2" }, { name: "Harbour" }]
        }),
        s.route({ label: "Order", axis: "horizontal", stops: [{ name: "Paid" }] }),
        s.board({
          label: "Departures",
          columns: [{ title: "Line" }, { title: "To" }, { title: "Min", numeric: true }],
          rows: [
            { cells: [s.bullet({ colour: "green" }, "4"), "Harbour", "3"], onSelect: Message.PressedRow({ index: 0 }) },
            { cells: [s.bullet({}, "N"), "Depot", s.em("accent", "Delayed")] }
          ]
        }),
        s.tile({ label: "Line 4", value: "CHF 1’204.50", href: "#/lines/4" }),
        s.tile({ label: "Depot", image: { src: "depot.svg", alt: "The depot from the street" }, href: "#/depot" }),
        s.tile({
          label: "Yard",
          image: { src: "yard-400.png", alt: "The yard", srcset: [{ src: "yard-800.png", width: 800 }] },
          href: "#/yard-picture"
        }),
        s.card(
          { actions: [{ label: "Pay", primary: true, onPress: Message.PressedRow({ index: 3 }) }] },
          s.text("body", "To pay")
        ),
        s.list(
          { marker: "none", ruled: true },
          s.item(
            { actions: [{ label: "Cancel", onPress: Message.PressedRow({ index: 4 }) }] },
            s.text("body", "A viewing")
          )
        ),
        s.tile({
          label: "Yard",
          colour: "red",
          href: "#/yard",
          actions: [
            { label: "Remove", icon: "delete", onPress: Message.PressedRow({ index: 1 }) },
            { label: "Share", primary: true, onPress: Message.PressedRow({ index: 2 }) }
          ]
        }),
        s.check({
          name: "consent",
          label: "You may write to me",
          checked: false,
          onChange: (on) => Message.SwitchedStepFree({ on }),
          error: "We need this to answer."
        }),
        s.board({
          label: "Payments",
          dense: true,
          columns: [{ title: "To" }, { title: "Category", only: "wide" }, { title: "CHF", numeric: true }],
          rows: [{ cells: ["Rent", "Housing", "1’640.00"] }]
        }),
        s.progress({ label: "Saved", value: 0.4, colour: "orange" }),
        s.facts({ beside: true }, { name: "From", value: "Everyday" }, false, {
          name: "Amount",
          value: s.em("strong", "CHF 120.50")
        }),
        s.select({
          name: "to",
          label: "To",
          value: "",
          onChange: () => Message.ClosedSheet(),
          error: "Choose who to pay.",
          options: [{ value: "", label: "Choose" }]
        }),
        s.field({
          name: "amount",
          label: "Amount",
          value: "",
          onInput: () => Message.ClosedSheet(),
          inputMode: "decimal",
          autoComplete: "off",
          autoFocus: true
        }),
        s.notice(
          {
            title: "No service on Sunday",
            level: "caution",
            dismiss: { label: "Dismiss", onPress: Message.ClosedSheet() },
            actions: [{ label: "Other ways there", onPress: Message.ClosedSheet() }]
          },
          s.text("body", "Engineering works between Market and Harbour.")
        ),
        s.fullscreen(
          {
            open: false,
            label: "The line on a map",
            enter: { label: "Full screen", onPress: Message.ClosedSheet() },
            leave: { label: "Back to the page", onPress: Message.ClosedSheet() },
            ratio: "4/3"
          },
          s.image({ src: "line.svg", alt: "Line 4 on a map" })
        ),
        s.sheet(
          {
            open: model.open,
            title: "Line 4",
            close: { label: "Close", onPress: Message.ClosedSheet() },
            actions: [{ label: "Save", primary: true }]
          },
          s.text("body", "Every six minutes.")
        )
      )
    )
)

const render = HtmlServer.renderToHtml(Station, {})

const attributes = (html: string, name: string) =>
  pipe(
    html.matchAll(new RegExp(` ${name}="([^"]*)"`, "g")),
    Array.fromIterable,
    Array.flatMap((match) => Array.fromNullishOr(match[1]))
  )

describe("Ui", () => {
  it.effect("renders without failures", () =>
    Effect.gen(function* () {
      const rendered = yield* render
      assert.deepStrictEqual(rendered.failures, [])
    })
  )

  it.effect("builds a choice of one among several from native radio buttons that share a name", () =>
    Effect.gen(function* () {
      const { html } = yield* render
      assert.include(html, `class="s-ui-tabs" role="radiogroup" aria-label="View"`)
      assert.match(
        html,
        /<label class="s-ui-control s-ui-tab"><input class="s-ui-native" type="radio" name="[^"]+" value="departures" checked/
      )
      assert.match(html, /value="later" disabled/)
      const names = pipe(
        html.matchAll(/type="radio" name="([^"]+)"/g),
        Array.fromIterable,
        Array.flatMap((m) => Array.fromNullishOr(m[1])),
        Array.dedupe
      )
      assert.strictEqual(names.length, 2)
    })
  )

  it.effect("makes every page a link when the pages have addresses, and a button when they don't", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(Paged, {})
      // The arrow back has nowhere to go: it is a button that can't be pressed, not a link.
      assert.include(
        html,
        `<li><button class="s-ui-control s-ui-page-item" type="button" aria-label="Previous page" disabled>`
      )
      assert.include(
        html,
        `<li><a class="s-ui-control s-ui-page-item" href="/homes?page=1" aria-current="page">1</a></li><li class="s-ui-page-near"><a class="s-ui-control s-ui-page-item" href="/homes?page=2">2</a></li>`
      )
      assert.include(html, `<a class="s-ui-control s-ui-page-item" href="/homes?page=2" aria-label="Next page">`)
      assert.include(html, `<a class="s-ui-control s-ui-page-item" href="/homes?page=9">9</a>`)
      // In a narrow place the page next to the current one is left out, and a gap says so: it stays one row.
      assert.include(
        css,
        "@container s-ui-pagination (inline-size < 24rem) { .page-near { display: none; } .gap-narrow { display: grid; } }"
      )
    })
  )

  it.effect("puts how many there are of an option at the end of its row, as the app writes it", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(Counted, {})
      assert.include(
        html,
        `<span>3 rooms</span><span class="s-ui-option-count">1,204</span></label><label class="s-ui-control s-ui-option">`
      )
      // An option with no count has no empty place for one.
      assert.match(html, /<span>Any<\/span><\/label>/)
      assert.include(
        html,
        `<label class="s-ui-control s-ui-check s-ui-check-counted"><input class="s-ui-native" type="checkbox" name="lift">`
      )
      assert.include(html, `<span>A lift</span><span class="s-ui-check-count">812</span></label>`)
    })
  )

  it.effect("says what each control is and the state it is in", () =>
    Effect.gen(function* () {
      const { html } = yield* render
      assert.include(html, `role="switch" aria-checked="true"`)
      assert.include(html, `class="s-ui-stop s-ui-state-passed"`)
      assert.include(html, `class="s-ui-stop s-ui-state-current" aria-current="step"`)
      assert.include(html, `role="alert"`)
      assert.include(html, `class="s-ui-arrow s-ui-dir-up-right" aria-hidden="true"`)
      assert.include(
        html,
        `<tr class="s-ui-control s-ui-board-row"><td><button type="button"><span class="s-ui-bullet s-accent-green s-ui-lined">4</span></button></td>`
      )
      assert.match(
        html,
        /<dialog class="s-ui-modal-frame" aria-labelledby="([^"]+)" closedby="any"><div class="s-ui-modal s-ui-sheet"><div class="s-ui-modal-head"><h2 class="s-ui-modal-title" id="\1">/
      )
    })
  )

  it.effect(
    "has what a product needs: a tile that is a link, a dense board, facts, and fields that say what is wrong",
    () =>
      Effect.gen(function* () {
        const { html } = yield* render
        // A tile that leads somewhere is a link, and a long figure in it is set a step smaller.
        assert.include(
          html,
          `<a class="s-ui-control s-ui-tile" href="#/lines/4"><span class="s-ui-tile-value s-ui-tile-long">`
        )
        assert.include(html, `<span class="s-ui-tile-value">3</span>`)
        // A column that can be done without is left out of a narrow page.
        assert.include(html, `<div class="s-ui-board s-ui-board-dense">`)
        assert.include(html, `<td class="s-ui-board-wide">Housing</td><td class="s-ui-numeric">1’640.00</td>`)
        assert.match(css, /@container s-page \(inline-size < 48rem\) \{\s*\.board \.board-wide \{ display: none; \}/)
        assert.include(
          html,
          `<progress class="s-ui-progress s-accent-orange s-ui-lined" aria-label="Saved" max="1" value="0.4">`
        )
        // Facts are a description list, and a hole among them is no fact.
        assert.include(
          html,
          `<dl class="s-facts s-beside"><div><dt>From</dt><dd>Everyday</dd></div><div><dt>Amount</dt><dd><strong class="s-em-strong">CHF 120.50</strong></dd></div></dl>`
        )
        assert.include(
          html,
          `<a class="s-ui-control s-ui-tile" href="#/depot"><img class="s-ui-tile-image" src="depot.svg" alt="The depot from the street" loading="lazy">`
        )
        // Without sizes, the picture of a tile is as wide as the window, unless the browser can see its width.
        assert.include(html, `src="yard-400.png" srcset="yard-800.png 800w" sizes="auto, 100vw" alt="The yard"`)
        // A tile with actions is one block: the colour is on what holds them, and the actions are the same large buttons a dialog has, after the link, never inside it.
        assert.include(
          html,
          `<div class="s-ui-tile-set s-accent-red s-ui-lined"><a class="s-ui-control s-ui-tile" href="#/yard"><span class="s-ui-tile-label">Yard</span></a><div class="s-ui-actions s-ui-tile-actions"><button class="s-ui-control s-ui-action" type="button">`
        )
        assert.include(
          html,
          `Remove</button><button class="s-ui-control s-ui-action s-ui-action-primary" type="button">Share</button></div></div>`
        )
        // A card and a row of a list take the same actions, from the same code: across the card's foot, and at the end of the row.
        assert.include(
          html,
          `<div class="s-ui-card"><p class="s-text s-role-body">To pay</p><div class="s-ui-actions s-ui-card-actions"><button class="s-ui-control s-ui-action s-ui-action-primary" type="button">Pay</button></div></div>`
        )
        assert.include(
          html,
          `<li><div class="s-ui-item"><div class="s-ui-item-body"><p class="s-text s-role-body">A viewing</p></div><div class="s-ui-actions s-ui-item-actions"><button class="s-ui-control s-ui-action" type="button">Cancel</button></div></div></li>`
        )
        assert.include(css, ".item { grid-template-columns: minmax(0, 1fr) auto; }")
        // How wide they are is a rule, not whatever is left: the whole foot of a column, and 16rem each at the end of anything wider.
        assert.include(css, "grid-auto-columns: minmax(0, min(100%, max(16rem, (36rem - 100%) * 9999)));")
        // A notice and a sheet take them too. The button that dismisses a notice is one of them, at its end; an action with nothing to send submits the form it is in.
        assert.include(
          html,
          `<div class="s-ui-actions s-ui-notice-dismiss"><button class="s-ui-control s-ui-action" type="button"><span class="s-icon s-icon-close s-leads" aria-hidden="true"></span> Dismiss</button></div><div class="s-ui-actions s-ui-notice-actions"><button class="s-ui-control s-ui-action" type="button">Other ways there</button></div></div>`
        )
        assert.include(
          html,
          `<div class="s-ui-actions s-ui-sheet-actions"><button class="s-ui-control s-ui-action s-ui-action-primary" type="submit">Save</button></div></div></dialog>`
        )
        // A check says what is wrong under it, and what is wrong is red whatever the accent is.
        assert.match(
          html,
          /<div class="s-ui-check-field"><label class="s-ui-control s-ui-check"><input class="s-ui-native" type="checkbox" name="consent" aria-invalid="true" aria-describedby="([^"]+)"><span class="s-ui-box" aria-hidden="true"><\/span><span>You may write to me<\/span><\/label><p class="s-ui-check-error" id="\1" role="alert">We need this to answer.<\/p><\/div>/
        )
        assert.match(css, /\.check-error \{[^}]*color: var\(--s-wrong\);/)
        // Among options, tabs and pages only what can't be chosen is muted: what is merely not chosen is in the text's colour.
        assert.match(css, /\.option \{[^}]*color: var\(--s-fg\);[^}]*&:has\(:disabled\) \{ color: var\(--s-muted\); \}/)
        assert.match(
          css,
          /\.tab \{[^}]*color: var\(--s-fg\);[^}]*&:has\(:checked\) \{[^}]*\}\s*&:has\(:disabled\) \{ color: var\(--s-muted\); \}/
        )
        assert.match(
          css,
          /\.page-item \{[^}]*color: var\(--s-fg\);[^}]*&\[aria-current="page"\] \{[^}]*\}\s*&:disabled \{ color: var\(--s-muted\); \}/
        )
        // A select says what is wrong the way a field does.
        assert.match(html, /<select id="([^"]+)" name="to" aria-invalid="true" aria-describedby="\1-error">/)
        assert.match(html, /name="amount" type="text" inputmode="decimal" autocomplete="off" autofocus(="")?[ >]/)
      })
  )

  it.effect("counts a few of a thing with a stepper, and lets no tint stand on another", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(Wayfinding, {})
      // Two buttons and the number between them. At the least it can be, the button that takes one off is disabled.
      assert.include(
        html,
        `<div class="s-ui-stepper" role="group" aria-label="How many: Flat white"><button class="s-ui-control s-ui-step" type="button" aria-label="One less" disabled><span class="s-icon s-icon-remove" aria-hidden="true"></span></button><output class="s-ui-stepper-value" aria-live="polite">1</output><button class="s-ui-control s-ui-step" type="button" aria-label="One more"><span class="s-icon s-icon-add" aria-hidden="true"></span></button></div>`
      )
      assert.match(css, /\.step \{[^}]*color: var\(--s-fg\);[^}]*&:disabled \{ color: var\(--s-muted\); \}/)
      // A ruled list in a card is cut out of it, so muted text in it keeps its contrast.
      assert.match(
        css,
        /&:not\(\[class\*="tone-"\], :global\(\.s-ui-lined\)\) :global\(\.s-ruled\) > li \{ background: var\(--s-bg\); \}/
      )
    })
  )

  it.effect("puts a pictogram beside the word, never in its place", () =>
    Effect.gen(function* () {
      const { html } = yield* render
      // A notice says how urgent it is, and the button that closes it says so twice.
      assert.include(
        html,
        `<p class="s-ui-notice-title"><span class="s-icon s-icon-warning s-leads" aria-hidden="true"></span> No service on Sunday</p>`
      )
      assert.include(
        html,
        `<button class="s-button s-kind-secondary" type="button"><span class="s-icon s-icon-close s-leads" aria-hidden="true"></span> Close</button>`
      )
    })
  )

  it("defines each class in one stylesheet, its component's own", () => {
    assert.deepStrictEqual(
      Array.filter(defined, (name, index) => defined.indexOf(name) !== index),
      []
    )
  })

  it.effect("writes no inline style, and only classes from the two stylesheets", () =>
    Effect.gen(function* () {
      const { html } = yield* render
      assert.deepStrictEqual(attributes(html, "style"), [])
      const used = pipe(
        attributes(html, "class"),
        Array.flatMap((list) => list.split(" ")),
        Array.dedupe
      )
      const own = Array.filter(used, (name) => name.startsWith("s-ui-"))
      assert.isAbove(own.length, 25)
      assert.deepStrictEqual(Array.difference(own, defined), [])
      assert.deepStrictEqual(
        Array.filter(used, (name) => !name.startsWith("s-")),
        []
      )
    })
  )

  it("keeps the stylesheet as free of ornament and of centred text as the language's", () => {
    for (const banned of ["shadow", "text-align: center", "text-align: justify", "filter:"]) {
      assert.notInclude(css, banned)
    }
    // The only gradients are the shade on a page that has turned away: one for each place a navigator can be.
    assert.deepStrictEqual(
      (css.match(/[a-z-]+: linear-gradient\(/g) ?? []).map((rule) => rule.split(":")[0]),
      ["background", "background", "background"]
    )
    assert.strictEqual((css.match(/\.shell-body::after \{[^}]*linear-gradient\(/g) ?? []).length, 3)
    assert.strictEqual((css.match(/gradient\(/g) ?? []).length, 3)
    // The roundel and the stop marker are the only curves.
    const curves = (css.match(/border-radius: [^;]+/g) ?? []).filter((rule) => rule !== "border-radius: 0")
    assert.deepStrictEqual(curves, ["border-radius: 999px", "border-radius: 50%"])
  })

  it.effect("says where you came from, where you are and where you can go", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(Wayfinding, {})
      assert.deepStrictEqual(failures, [])
      // where from: every step a link back, the last one the page itself
      assert.match(
        html,
        /<nav aria-label="You are here"><ol class="s-ui-trail"><li><a href="\/">Network<\/a><\/li><li><span aria-current="page">Line 4<\/span>/
      )
      // where: one current place in the navigator
      assert.strictEqual(
        (html.match(/class="s-ui-control s-ui-nav-place" href="[^"]+" aria-current="page"/g) ?? []).length,
        1
      )
      // where to: the previous and next places by name, each with an arrow pointing its way
      assert.match(
        html,
        /rel="prev"><span class="s-ui-legend">Previous<\/span><span class="s-ui-pager-title"><span class="s-ui-arrow s-ui-dir-left"/
      )
      assert.match(html, /rel="next">.*s-ui-dir-right.*Oper/)
      // and with pull, the pager says so: a finger that pulls the page past its edge turns it, which the stylesheet makes room for
      assert.include(html, `<nav class="s-ui-pager s-ui-pager-pulls" aria-label="Stops">`)
    })
  )

  it.effect(
    "guides you around the page with a two-layer navigator: a bar of groups, and a pane with the places of one",
    () =>
      Effect.gen(function* () {
        const { failures, html } = yield* HtmlServer.renderToHtml(Wayfinding, {})
        assert.deepStrictEqual(failures, [])
        // Until it is opened only the groups are there. At the side, unless told otherwise. At the start of the bar is the link home: a house.
        assert.match(html, /<div class="s-ui-shell s-ui-place-side"><nav class="s-ui-navigator" aria-label="Lines">/)
        assert.match(
          html,
          /<div class="s-ui-nav-bar"><a class="s-ui-control s-ui-nav-home" href="\/" aria-label="Home"><span class="s-icon s-icon-home" aria-hidden="true"><\/span><\/a>/
        )
        // A group: a pictogram and its name, pressed for the one that is shown. Once in the bar of a wide window, once among the tabs along the bottom.
        const cell = (look: string, pressed: boolean, icon: string, name: string) =>
          `<button class="s-ui-control s-ui-nav-cell${look}" type="button" aria-controls="[^"]+" aria-pressed="${pressed}"><span class="s-icon s-icon-${icon}" aria-hidden="true"></span><span class="s-ui-nav-name">${name}</span></button>`
        const groups =
          cell(" s-accent-green s-ui-lined", false, "map", "Lines") + cell("", true, "description", "Fares")
        assert.match(
          html,
          new RegExp(
            `<span class="s-icon s-icon-home" aria-hidden="true"></span></a>${groups}</div><div class="s-ui-nav-tabs">${groups}</div>`
          )
        )
        // There is no button of three bars any more.
        assert.notInclude(html, "s-icon-menu")
        assert.notInclude(html, "aria-expanded")
        // The pane: at its head the row that goes back to the groups, which only a navigator at the side shows, with the name of the group shown.
        assert.match(
          html,
          /<div class="s-ui-nav-pane" id="[^"]+"><button class="s-ui-control s-ui-nav-up" type="button"><span class="s-icon s-icon-arrow-back" aria-hidden="true"><\/span><span class="s-ui-nav-name">Fares<\/span><\/button>/
        )
        assert.include(css, ".nav-up { display: none; }")
        // Then every group's list, and the block under the current place.
        assert.match(
          html,
          /<div class="s-ui-nav-list s-ui-is-before s-accent-green s-ui-lined"><div class="s-ui-nav-rows"><ul class="s-ui-nav-places" aria-label="Lines">/
        )
        // The block is every name again, with the row it is on; the names under it stay links.
        assert.include(
          html,
          `<div class="s-ui-nav-here" aria-hidden="true" data-at="1"><div class="s-ui-nav-lit">Ring</div><div class="s-ui-nav-lit">Hafen</div></div>`
        )
        assert.match(
          html,
          /<div class="s-ui-nav-list"><div class="s-ui-nav-rows"><ul class="s-ui-nav-places" aria-label="Fares">/
        )
        // A group is named once: in the bar, and not again over its places.
        assert.notInclude(html, "nav-title")
        // The page comes after it, in a container of its own.
        assert.match(html, /<\/nav><div class="s-ui-shell-body"><main/)
        // Along the top, and open: the Model says. There it hangs over the page, and counts as a sheet.
        const sheet = yield* HtmlServer.renderToHtml(Beside, {})
        assert.match(
          sheet.html,
          /<div class="s-ui-shell s-ui-place-top s-ui-state-open"><nav class="s-ui-navigator s-tone-accent"/
        )
        // With a brand, the link home is the app's mark and name, instead of the house.
        assert.match(
          sheet.html,
          /<a class="s-ui-control s-ui-nav-home s-ui-nav-brand" href="\/" aria-label="Home"><span class="s-ui-nav-mark s-accent-blue s-ui-lined" aria-hidden="true"><\/span><span class="s-ui-nav-name">App<\/span><\/a>/
        )
        assert.notInclude(sheet.html, "s-icon-home")
        // A rule separates the mark from the groups. Among the tabs along the bottom there is neither.
        assert.match(sheet.html, /<\/span><\/a><div class="s-ui-nav-rule" aria-hidden="true"><\/div>/)
        assert.notMatch(sheet.html, /<div class="s-ui-nav-tabs">(?:(?!<\/div>).)*nav-(?:rule|mark)/)
        // Along the bottom is the stylesheet's default until a wide window is told otherwise, and there it is always a sheet.
        const foot = yield* HtmlServer.renderToHtml(Underfoot, {})
        assert.match(foot.html, /<div class="s-ui-shell"><nav class="s-ui-navigator"/)
        assert.notInclude(css, ".place-bottom")
        // The arrow that goes back points back, always: it does not turn.
        assert.include(
          foot.html,
          `<button class="s-ui-control s-ui-nav-back" type="button" aria-label="Back"><span class="s-icon s-icon-arrow-back" aria-hidden="true"></span></button>`
        )
        assert.notInclude(css, "nav-way")
        assert.notInclude(css, "s-ui-navigator-back")
        // The root says where the navigator's post is, for a change of view to turn on.
        // The pane in front of a page has no name: it goes with the view it was opened over.
        assert.include(css, ".nav-bar, .nav-tabs { view-transition-name: s-ui-navigator; }")
        assert.include(
          css,
          ":root.turn-side:has(.shell) { --s-out-layer: 3; --s-clear: inset(0 0 0 14.25rem); --s-post-x: 0px; --s-post-y: 50dvb;"
        )
        // What turns up is over the navigator for as long as it turns, and what turns down goes under it. Along the bottom a view turns up as it comes in; along the top it turns down; at the side it turns across, and is over it both ways.
        assert.match(css, /:root:has\(\.shell\) \{ \/\*.*?\*\/ --s-in-layer: 3; --s-out-layer: 1;/)
        assert.include(css, ":root.turn-top:has(.shell) { --s-in-layer: 1; --s-out-layer: 3;")
        // Where the navigator is comes from the width of the page, not of the window, which can be wider by its scroll bar: the shell says it, and its script puts it on the root.
        assert.notInclude(css, "@media (width >= 48rem) { :root")
        assert.match(css, /\.shell \{ [^}]*--s-ui-where: bottom;/)
        assert.include(css, "--s-ui-where: side;")
        assert.include(css, "--s-ui-where: top;")
        assert.include(
          css,
          "::view-transition-group(s-ui-navigator), ::view-transition-group(s-ui-navigator-top), ::view-transition-group(s-ui-navigator-pane) { z-index: 2; }"
        )
        // A sheet and a dialog are cut off at the navigator's edges while they turn down.
        assert.match(css, /\*\/ --s-ui-cut-in: none; --s-ui-cut-out: inset\(0\);/)
        assert.match(css, /--s-ui-cut-out: none; --s-ui-where: side; --s-ui-clear-top: 0px;/)
        assert.match(
          css,
          /--s-ui-cut-in: inset\(0\); --s-ui-cut-out: none; --s-ui-where: top; --s-ui-clear-top: var\(--s-ui-row\);/
        )
        assert.include(css, "&[open] { display: block; clip-path: var(--s-ui-cut-in, none); }")
        assert.include(css, "&:not([open]) { clip-path: var(--s-ui-cut-out, none); }")
        // The pane is over the bar while it turns up, and behind it while it turns down.
        assert.include(css, ".shell.state-open .nav-pane { z-index: 2; transform: none; visibility: visible; }")
        assert.include(css, "&.state-open .nav-pane { z-index: 0; transform: none; }")
        // The pane does not slide in and the page does not slide out: the pane turns in on the edge of the window where the bar is, a quarter of a turn, in the time the page takes to turn away.
        // Along the top it hangs from the start of its group, or from its end where there is no room after the start.
        assert.include(css, "--s-ui-start: anchor(--s-ui-group start, 0px); --s-ui-end: anchor(--s-ui-group end, 0px);")
        assert.deepStrictEqual(css.match(/rotate[XY]\(-?90deg\)/g), [
          "rotateX(-90deg)",
          "rotateX(-90deg)",
          "rotateY(-90deg)",
          "rotateY(-90deg)",
          "rotateX(90deg)",
          "rotateX(90deg)",
          // And for a change of view, said on the root: in front and behind, along the bottom, at the side, along the top.
          "rotateX(-90deg)",
          "rotateX(90deg)",
          "rotateY(-90deg)",
          "rotateY(90deg)",
          "rotateX(90deg)",
          "rotateX(-90deg)",
          // And a toast, on the edge of the window at the end of the line.
          "rotateY(90deg)"
        ])
        assert.include(css, "&.state-open .nav-pane { transform: none; }")
        assert.include(css, "transform var(--s-travel) var(--s-glide), visibility var(--s-travel);")
        // A sheet and a dialog turn in on the same post, each from where it is itself.
        assert.include(
          css,
          ":global(.s-ui-shell) .modal { transform-origin: var(--s-ui-post-x) var(--s-ui-post-y); transform: var(--s-ui-flip);"
        )
        // A navigator that closes and shows another group in one update turns out the places it had: the lists change places after.
        assert.match(
          css,
          /\.shell:not\(\.state-open\) \.nav-list \{\s+transition:\s+display 0s var\(--s-travel\) allow-discrete,/
        )
        assert.include(css, "transition: anchor-name 0s var(--s-travel) allow-discrete;")
      })
  )

  it("marks what is selected or current with a block of colour, never a line under or beside it", () => {
    assert.notInclude(css, "underline")
    // No side of anything has a border of its own: what is left is the ring of a navigator's block, the stop marker, and the frame a field shows while it is written in.
    assert.deepStrictEqual(css.match(/border-(?:block|inline)-(?:start|end)[^;]*;/g) ?? [], [])
    // And nothing at rest is drawn as an outline: what was a frame is a block, a step from the ground.
    assert.notInclude(css, "border-width")
    assert.include(css, '&[aria-current="page"] { background: var(--s-on-line);')
  })

  it.effect("puts a sheet on the side where a page starts, when asked", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(Beside, {})
      assert.deepStrictEqual(failures, [])
      assert.match(
        html,
        /<dialog class="s-ui-modal-frame" aria-labelledby="[^"]+" closedby="any"><div class="s-ui-modal s-ui-sheet s-ui-side-start">/
      )
      // A page with no navigator slides one way exactly as far as the sheet comes the other, on either side.
      assert.include(
        css,
        ":global(.s-page):has([open] > .sheet.side-start) > :not(dialog, :global(.s-ui-toasts), :global(.s-ui-shell)) { translate: min(28rem, 100vi) 0; }"
      )
    })
  )

  it.effect("builds what opens from native elements that close and return focus by themselves", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(Wayfinding, {})
      assert.match(
        html,
        /<button class="s-button s-kind-secondary s-ui-trigger" type="button" popovertarget="([^"]+)" aria-haspopup="menu">.*<div class="s-ui-popover" id="\1" popover="auto" role="menu">/
      )
      assert.match(html, /role="menuitem" popovertarget="[^"]+" popovertargetaction="hide"/)
      assert.match(html, /<details class="s-ui-disclosure" name="faq" open(="")?>/)
      assert.match(
        html,
        /<dialog class="s-ui-modal-frame" role="alertdialog" aria-labelledby="[^"]+" closedby="closerequest"><div class="s-ui-modal s-ui-dialog">/
      )
      // Its answers: two large buttons along its bottom, the one that goes ahead last.
      assert.include(
        html,
        `<div class="s-ui-actions s-ui-dialog-actions"><button class="s-ui-control s-ui-action" type="button">Keep it</button><button class="s-ui-control s-ui-action s-ui-action-primary" type="button"><span class="s-icon s-icon-delete s-leads" aria-hidden="true"></span> Cancel it</button></div></div></dialog>`
      )
      // They reach the edges of the dialog, through its padding, and the one that doesn't go ahead steps away from the text, never towards it.
      assert.include(css, ".dialog-actions { margin: 0 calc(-3 * var(--s-unit)) calc(-3 * var(--s-unit)); }")
      assert.include(css, "--s-ui-away: oklch(from var(--s-fg) clamp(0, (0.5 - l) * 1000, 1) 0 0);")
      assert.include(html, `<progress class="s-ui-progress" aria-label="Loading" max="1" value="0.5">`)
      assert.match(
        html,
        /<input class="s-ui-slider" id="[^"]+" name="walk" type="range" min="0" max="30" step="5" value="10"/
      )
      assert.match(html, /aria-current="page"[^>]*>2<\/button>/)
      assert.include(html, `>…</li>`)
      assert.include(html, `role="img" aria-label="Josef Müller">JM</span>`)
    })
  )

  it("moves things and fades nothing, and respects reduced motion", () => {
    const timed = css.match(/(?:transition|animation):[^;]+;/g) ?? []
    assert.isAbove(timed.length, 9)
    for (const rule of timed) {
      // Every one runs on the language's durations, which reduced motion sets to zero.
      assert.match(rule, /var\(--s-(?:quick|move|travel)\)|run|none/)
      // What is timed is a position, a size or an edge: never an `opacity` or a colour.
      // The one colour named waits for the navigator's block to arrive, and then changes at once: it takes no time.
      assert.notMatch(rule, /opacity|color|background/)
    }
    // The only `opacity` hides the native input a control is built on.
    assert.deepStrictEqual(css.match(/opacity: [^;]+/g), ["opacity: 0"])
    assert.include(css, "@starting-style")
    // In a change of page the navigator and the toasts are not part of what moves.
    assert.include(css, "view-transition-name: s-ui-navigator;")
    assert.include(css, "view-transition-name: s-ui-toasts;")
    // The block that marks the current place is a window that moves over the names, in the page's time and on its easing curve.
    assert.match(
      css,
      /\.nav-here \{[^}]*clip-path: inset\([^;]+;\s+transition: clip-path var\(--s-travel\) var\(--s-glide\);/
    )
    assert.notInclude(css, "s-ui-here")
    // With no navigator, a sheet moves the window: the page goes one way exactly as far as the sheet comes the other.
    assert.include(css, "inline-size: min(28rem, 100vi);")
    assert.include(
      css,
      ":global(.s-page):has([open] > .sheet) > :not(dialog, :global(.s-ui-toasts), :global(.s-ui-shell)) { translate: calc(-1 * min(28rem, 100vi)) 0; }"
    )
    // Behind a sheet there is no backdrop. Behind a dialog a page with no navigator steps back under a backdrop of its own ground, light or dark.
    assert.include(css, "&::backdrop { background: transparent; }")
    assert.include(
      css,
      ":global(.s-ui-modal-frame):has(> .dialog)::backdrop { background: color-mix(in oklch, var(--s-paper) 72%, transparent); }"
    )
    assert.include(
      css,
      ":global(.s-ui-shell) :global(.s-ui-modal-frame):has(> .dialog)::backdrop { background: transparent; }"
    )
    // The `dialog` element is a frame that keeps clear of the navigator: at rest a sheet or a dialog is never over it. Nothing is cut off what turns in it.
    assert.match(
      css,
      /\.modal-frame \{[^}]*inset: var\(--s-ui-clear-top, 0px\) 0 var\(--s-ui-clear-bottom, 0px\) var\(--s-ui-clear-start, 0px\);[^}]*overflow: visible;/
    )
    // A page with a navigator turns away from whatever is in front of it, by 15 degrees on the edge of the window the navigator is at:
    // the bottom of the window, the side where the page starts, or the top. It does not slide.
    assert.include(css, ".shell:is(.state-open, :has(:modal:not(:global(.s-ui-fullscreen-frame)))) > .shell-body {")
    assert.deepStrictEqual(css.match(/rotate[XY]\(-?15deg\)/g), ["rotateX(15deg)", "rotateY(15deg)", "rotateX(-15deg)"])
    assert.notMatch(css, /\.shell-body \{[^}]*translate:/)
    // The shade on it is worked out from how far it has turned, and comes and goes with the turn.
    assert.include(css, "--s-ui-far var(--s-travel) var(--s-glide)")
  })

  it.effect("gives one thing the whole window, and gives it back, from the same element", () =>
    Effect.gen(function* () {
      // On the page: a place of a ratio, and a dialog element in it that is a part of the page, with the way in at its start.
      const { html } = yield* render
      assert.include(
        html,
        `<div class="s-ui-fullscreen s-ui-ratio-4x3"><dialog class="s-ui-fullscreen-frame" role="group" aria-label="The line on a map"><div class="s-ui-fullscreen-way"><button class="s-button s-kind-secondary" type="button"><span class="s-icon s-icon-open-in-full s-leads" aria-hidden="true"></span> Full screen</button></div><div class="s-ui-fullscreen-content"><img class="s-image" src="line.svg" alt="Line 4 on a map" loading="lazy"></div></dialog></div>`
      )
      // Given the window, the same element is a dialog, and the same button is the way out. The script shows it as a modal: nothing on the server says it is open.
      const open = yield* HtmlServer.renderToHtml(Beside, {})
      assert.include(
        open.html,
        `<div class="s-ui-fullscreen s-ui-ratio-16x9"><dialog class="s-ui-fullscreen-frame s-ui-fullscreen-open" aria-label="The line on a map"><div class="s-ui-fullscreen-way"><button class="s-button s-kind-secondary" type="button"><span class="s-icon s-icon-close-fullscreen s-leads" aria-hidden="true"></span> Back to the page</button></div>`
      )
      // On the page it is seen in its place; over the window it fills the window, over the navigator too. The page does not turn for it, and does not scroll under it.
      assert.match(
        css,
        /\.fullscreen-frame \{ position: absolute; inset: 0; display: block;[^}]*&:modal \{ position: fixed;/
      )
      assert.include(css, ":root:has(.fullscreen-frame:modal) { overflow: hidden; }")
      // Over the window the way out has a row of its own, and what is shown is under it: nothing is covered.
      assert.include(
        css,
        ".fullscreen-open > & { inset-block-start: calc(1.5rem + 3.5 * var(--s-unit) + env(safe-area-inset-top, 0px)); }"
      )
      assert.notInclude(css, ".shell:is(.state-open, :has(:modal)) >")
    })
  )

  it.effect("builds a readout of split flaps, and says its value as text", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(Beside, {})
      assert.match(
        html,
        /<span class="s-ui-flap" role="img" aria-label="c 07"><span class="s-ui-flap-cell s-ui-g-13" aria-hidden="true"><span class="s-ui-flap-face s-ui-flap-top"><\/span><span class="s-ui-flap-face s-ui-flap-bottom"><\/span><span class="s-ui-flap-leaf"><span class="s-ui-flap-face s-ui-flap-front"><\/span><span class="s-ui-flap-face s-ui-flap-back"><\/span><\/span><\/span>/
      )
      // A glyph is on two halves, with the hinge between them. Each shows the glyph of the cell's class until the script turns the drum.
      assert.include(css, '.g-13 { --s-ui-glyph: "C"; }')
      assert.include(css, 'content: var(--s-ui-face, var(--s-ui-glyph, "\\a0 "));')
      // The flap that falls is hinged on the line across the middle, and its back is the bottom half of the next glyph.
      assert.include(css, "transform-origin: 50% calc(100% + var(--s-hair) / 2);")
      assert.include(css, "& > .flap-back { transform: rotateX(180deg); }")
      assert.include(html, `class="s-ui-flap-cell s-ui-g-0"`)
      assert.include(html, `class="s-ui-flap-cell s-ui-g-8"`)
      assert.strictEqual((html.match(/s-ui-flap-cell/g) ?? []).length, 4)
      // A number is written with more than figures: the thousands, money, a rise and the per cent are on the drum too.
      assert.include(css, '.g-41 { --s-ui-glyph: ","; }')
      assert.include(css, '.g-42 { --s-ui-glyph: "%"; }')
      assert.include(css, '.g-43 { --s-ui-glyph: "$"; }')
      assert.include(css, '.g-44 { --s-ui-glyph: "+"; }')
      const { html: price } = yield* HtmlServer.renderToHtml(Charts, {})
      assert.include(price, `<span class="s-ui-flap" role="img" aria-label="HK$12,300 +3.2%">`)
      for (const glyph of ["g-43", "g-41", "g-44", "g-42"])
        assert.include(price, `class="s-ui-flap-cell s-ui-${glyph}"`)
    })
  )

  it.effect("draws a chart with its names on the data, a readout of split flaps, and its numbers as a table", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(Charts, {})
      assert.deepStrictEqual(failures, [])
      assert.deepStrictEqual(attributes(html, "style"), [])
      const own = pipe(
        attributes(html, "class"),
        Array.flatMap((list) => list.split(" ")),
        Array.dedupe,
        Array.filter((name) => name.startsWith("s-ui-"))
      )
      assert.deepStrictEqual(Array.difference(own, defined), [])
      // The figure is named, and its numbers are a table behind a disclosure.
      assert.include(html, `<figure class="s-ui-plot s-ui-lines" aria-label="Price a square foot">`)
      assert.match(html, /<summary[^>]*><span>The numbers<\/span>/)
      assert.include(html, `<th scope="col">Month</th><th scope="col" class="s-numeric">Kowloon</th>`)
      assert.include(html, `<td>Mar</td><td class="s-numeric">13</td>`)
      // The readout says the values at the point chosen, each on split flaps, all written to the same length.
      assert.match(
        html,
        /<div class="s-ui-plot-readout" aria-live="polite"><span class="s-ui-legend s-ui-plot-at">Feb<\/span>/
      )
      assert.include(html, `<span class="s-ui-flap" role="img" aria-label=" 9">`)
      // The points are native radio buttons under one name: the arrow keys move between them.
      assert.match(html, /<div class="s-ui-plot-points" role="radiogroup" aria-label="Price a square foot">/)
      assert.strictEqual(
        (html.match(/type="radio" name="[^"]+" value="\d" aria-label="(?:Jan|Feb|Mar)"/g) ?? []).length,
        6
      )
      assert.match(html, /value="1" aria-label="Feb" checked/)
      // Each chart's points are a group of their own, so two charts on a page each keep their own point.
      const names = [...html.matchAll(/type="radio" name="([^"]+)"/g)].map(([, name]) => name)
      assert.strictEqual(names.length, 6)
      assert.strictEqual(new Set(names).size, 2)
      assert.strictEqual((html.match(/value="1" aria-label="Feb" checked/g) ?? []).length, 2)
      // Two series: each has its name beside its end, in its colour, and a stop marks the point chosen.
      assert.match(html, /<text class="s-ui-plot-name s-ui-plot-series s-accent-orange s-ui-lined"[^>]*>Island<\/text>/)
      assert.strictEqual((html.match(/<circle class="s-ui-lines-stop"/g) ?? []).length, 2)
      // The lines are drawn on a square pulled to the chart's size, and are not made thicker by it.
      assert.match(
        html,
        /<path class="s-ui-lines-line s-ui-plot-series s-accent-blue s-ui-lined" d="M0 [\d.]+ L33\.3+ [\d.]+ L66\.6+7 [\d.]+" vector-effect="non-scaling-stroke">/
      )
      // A bar starts at 0.
      assert.match(html, /<rect class="s-ui-bar" x="0%" y="[\d.]+%" width="25%" height="[\d.]+%">/)
      // A small chart is a picture whose name says its numbers.
      assert.include(html, `role="img" aria-label="Sales: Jan 3, Feb 5, Mar 4"`)
    })
  )

  it.effect("cuts a pie into five parts at most, the largest first from twelve o'clock, each named beside it", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(Charts, {})
      const parts = html.match(/<circle class="s-ui-pie-part[^>]*>/g) ?? []
      assert.strictEqual(parts.length, 3)
      assert.match(parts[0] ?? "", /s-accent-orange[^>]*stroke-dasharray="50 100" stroke-dashoffset="0"/)
      assert.match(parts[1] ?? "", /stroke-dasharray="30 100" stroke-dashoffset="-50"/)
      assert.include(html, `<g transform="rotate(-90 50 50)">`)
      // It is a whole disc: a line as wide as the radius it is drawn at.
      assert.match(parts[0] ?? "", /r="25" stroke-width="50"/)
      // The parts are a list beside the circle, flush left, the largest first: a square of the colour, the name, the value.
      assert.include(
        html,
        `<ul class="s-ui-plot-keys" aria-hidden="true"><li class="s-ui-plot-key-row s-ui-plot-series s-accent-orange s-ui-lined"><span class="s-ui-plot-key"></span><span class="s-ui-plot-key-name">Kowloon</span><span class="s-ui-plot-key-value">5</span></li>`
      )
      // A ring for one value, which says its value to a screen reader.
      assert.include(
        html,
        `<div class="s-ui-radial" role="progressbar" aria-label="Deposit saved" aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-valuetext="40%">`
      )
      assert.include(html, `stroke-dasharray="40 100"`)
      // A radar keeps the order of its axes, and draws its things as lines, not areas.
      assert.match(
        html,
        /<path class="s-ui-radar-line s-ui-plot-series s-accent-blue s-ui-lined" d="M50 [\d.]+ L[\d.]+ 50 L50 [\d.]+ L[\d.]+ 50 Z"/
      )
      assert.match(css, /\.radar-line \{ fill: none;/)
      // The name of an axis is just past its end: over the top one, and after one on the end side. The room at each side is as wide as the longest name there needs.
      assert.include(html, `<text class="s-ui-radar-name s-ui-radar-name-top" x="50%" y="0%">Light</text>`)
      assert.include(html, `<text class="s-ui-radar-name s-ui-radar-name-end" x="100%" y="50%">Space</text>`)
      assert.include(html, `<div class="s-ui-radar-chart s-ui-radar-start-3 s-ui-radar-end-3 s-ui-radar-foot">`)
      // The last rule is at the end of the axes, and a small whole max has a rule at each whole number.
      assert.strictEqual((html.match(/<path class="s-ui-radar-rule" d="M50 [\d.]+ L[\d.]+ 50 L/g) ?? []).length, 5)
      // The things are a list beside the chart, each with a square of the colour of its line.
      assert.include(
        html,
        `<span class="s-ui-plot-key s-ui-plot-key-ink"></span><span class="s-ui-plot-key-name">Flat A</span></li>`
      )
      assert.match(css, /\.lines-area \{ fill: var\(--s-line\); stroke: none;/)
    })
  )

  it("changes nothing on hover, and sizes every control for a finger", () => {
    // Nothing has a hover state.
    assert.notInclude(css, ":hover")
    assert.notInclude(css, "(hover:")
    assert.include(css, "&:active,")
    assert.include(css, "min-block-size: var(--s-target)")
    assert.include(css, "touch-action: manipulation")
  })
})

// ---------------------------------------------------------------------------
// types
// ---------------------------------------------------------------------------

const Beside = Ui.component(
  Component.define({ name: "Beside", model: Schema.Boolean, message: Schema.Literal("Closed") }).logic({
    init: () => true,
    update: () => false
  }),
  (s, open) =>
    s.page(
      {},
      s.navigator(
        {
          label: "Menu",
          brand: { name: "App", colour: "blue" },
          place: "top",
          open: true,
          tone: "accent",
          shown: 0,
          onShow: () => "Closed",
          onClose: () => "Closed",
          home: { label: "Home", href: "/" },
          groups: []
        },
        s.section(
          { as: "main" },
          s.text("body", s.flap("c 07")),
          s.fullscreen(
            {
              open,
              label: "The line on a map",
              enter: { label: "Full screen", onPress: "Closed" },
              leave: { label: "Back to the page", onPress: "Closed" }
            },
            s.text("body", "A map.")
          )
        )
      ),
      s.sheet(
        { open, side: "start", title: "Contents", close: { label: "Close", onPress: "Closed" } },
        s.text("body", "Beside the page.")
      )
    )
)

const Underfoot = Ui.component(
  Component.define({ name: "Underfoot", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 0,
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.navigator(
        {
          label: "Menu",
          back: { label: "Back", onPress: "Pressed" },
          place: "bottom",
          shown: 0,
          onShow: () => "Pressed",
          onClose: () => "Pressed",
          home: { label: "Home", href: "/" },
          groups: []
        },
        s.section({ as: "main" }, s.text("body", "Over the tabs."))
      )
    )
)

const Wayfinding = Ui.component(
  Component.define({ name: "Wayfinding", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 2,
    update: ($) => $.model
  }),
  (s, page) =>
    s.page(
      {},
      s.navigator(
        {
          label: "Lines",
          shown: 1,
          onShow: () => "Pressed",
          onClose: () => "Pressed",
          onLeave: () => "Pressed",
          home: { label: "Home", href: "/" },
          groups: [
            {
              label: "Lines",
              icon: "map",
              colour: "green",
              links: [
                { label: "Ring", href: "/2" },
                { label: "Hafen", href: "/4", current: true }
              ]
            },
            {
              label: "Fares",
              icon: "description",
              links: [
                { label: "Single", href: "/single" },
                { label: "Day", href: "/day" }
              ]
            }
          ]
        },
        s.section(
          { as: "main" },
          s.trail({ label: "You are here", steps: [{ label: "Network", href: "/" }], here: "Line 4" }),
          s.pager({
            label: "Stops",
            pull: true,
            previous: { label: "Previous", title: "Bahnhof", href: "/a" },
            next: { label: "Next", title: "Oper", href: "/b" }
          }),
          s.pagination({
            label: "Results",
            page,
            count: 9,
            onChange: () => "Pressed",
            previous: "Previous page",
            next: "Next page"
          }),
          s.menu({ name: "ticket", label: "Ticket", items: [{ label: "Show code", onPress: "Pressed" }] }),
          s.popover({ name: "zones", label: "About zones" }, s.text("body", "Zones.")),
          s.disclosure({ name: "faq", title: "Bicycles?", open: true }, s.text("body", "Yes.")),
          s.dialog({
            open: false,
            alert: true,
            title: "Cancel?",
            close: { label: "Keep", onPress: "Pressed" },
            actions: [
              { label: "Keep it", onPress: "Pressed" },
              { primary: true, label: "Cancel it", icon: "delete", onPress: "Pressed" }
            ]
          }),
          s.options({
            name: "ticket",
            label: "Ticket",
            value: "day",
            onChange: () => "Pressed",
            items: [{ value: "day", label: "Day" }]
          }),
          s.progress({ label: "Loading", value: 0.5 }),
          s.slider({ name: "walk", label: "Walk", value: 10, min: 0, max: 30, step: 5, onInput: () => "Pressed" }),
          s.stepper({
            label: "How many: Flat white",
            value: 1,
            min: 1,
            max: 9,
            onChange: () => "Pressed",
            less: "One less",
            more: "One more"
          }),
          s.card(
            { colour: "green" },
            s.text("body", s.avatar({ name: "Josef Müller" }), s.tag({ colour: "red" }, "Late"), s.key("Esc"))
          ),
          s.skeleton({ label: "Loading" }),
          s.carousel({ label: "Lines" }, s.card({}, "A"), false, s.card({}, "B"))
        ),
        s.toasts({ label: "Notifications" }, s.notice({ title: "Saved" }))
      )
    )
)

const Charts = Ui.component(
  Component.define({ name: "Charts", model: Schema.Number, message: Schema.Literal("Chose") }).logic({
    init: () => 1,
    update: ($) => $.model
  }),
  (s, at) =>
    s.page(
      {},
      s.section(
        { as: "main" },
        s.lines({
          label: "Price a square foot",
          points: { title: "Month", names: ["Jan", "Feb", "Mar"] },
          series: [
            { name: "Kowloon", values: [10, 12, 13] },
            { name: "Island", values: [8, 9, 11] }
          ],
          numbers: "The numbers",
          at,
          onSelect: () => "Chose"
        }),
        s.bars({
          label: "Sales by month",
          points: { title: "Month", names: ["Jan", "Feb", "Mar"] },
          series: [{ name: "Sales", values: [3, 5, 4] }],
          numbers: "The numbers",
          at,
          onSelect: () => "Chose"
        }),
        s.bars({
          label: "Sales",
          compact: true,
          points: { title: "Month", names: ["Jan", "Feb", "Mar"] },
          series: [{ name: "Sales", values: [3, 5, 4] }],
          numbers: "The numbers"
        }),
        s.pie({
          label: "Homes sold",
          title: "District",
          parts: [
            { name: "Island", value: 2 },
            { name: "Kowloon", value: 5 },
            { name: "New Territories", value: 3 }
          ],
          numbers: "The numbers"
        }),
        s.radial({ label: "Deposit saved", value: 0.4 }),
        s.text("body", s.flap("HK$12,300 +3.2%")),
        s.radar({
          label: "Two homes",
          axes: { title: "Measure", names: ["Light", "Space", "Quiet", "Price"] },
          series: [
            { name: "Flat A", values: [4, 3, 5, 2] },
            { name: "Flat B", values: [2, 5, 3, 4] }
          ],
          numbers: "The numbers",
          max: 5
        })
      )
    )
)

// Pages of results, each with an address.
const Paged = Ui.component(
  Component.define({ name: "Paged", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 0,
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.section(
        { as: "main" },
        s.pagination({
          label: "Pages of homes",
          page: 1,
          count: 9,
          href: (page) => `/homes?page=${page}`,
          previous: "Previous page",
          next: "Next page"
        })
      )
    )
)

// Options and checks with a count, as a filter shows them.
const Counted = Ui.component(
  Component.define({ name: "Counted", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 0,
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.section(
        { as: "main" },
        s.options({
          name: "rooms",
          label: "Rooms",
          value: "any",
          onChange: () => "Pressed",
          items: [
            { value: "any", label: "Any" },
            { value: "3", label: "3 rooms", count: "1,204" },
            { value: "4", label: "4 rooms", count: "86" }
          ]
        }),
        s.check({ name: "lift", label: "A lift", checked: false, count: "812", onChange: () => "Pressed" })
      )
    )
)

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

// Rows built in a `map`, with a cell that is text or a node, require nothing.
const Mapped = Ui.component(
  Component.define({ name: "Mapped", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 0,
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.board({
        label: "B",
        columns: [],
        rows: [1, 2].map((n) => ({ cells: [n > 1 ? s.em("accent", "x") : "y"], onSelect: "Pressed" as const }))
      })
    )
)
export const requiresNothing: Equals<Component.Requirements<typeof Mapped | typeof Station>, never> = true

const nine: Ui.Series = { name: "S", values: [] }
const part: Ui.Part = { name: "P", value: 1 }

export const refused = (s: Ui.S<"Pressed">) => [
  // @ts-expect-error a class the stylesheet doesn't define can't be used
  styles["dir-north"],
  // @ts-expect-error a line is one of the language's colours
  s.bullet({ colour: "pink" }, "9"),
  // @ts-expect-error an arrow points one of eight ways
  s.arrow("north"),
  // @ts-expect-error a message is one of the component's
  s.tile({ label: "Go", onPress: "Other" }),
  // prettier-ignore
  // @ts-expect-error a value is one of the items'
  s.tabs({ name: "v", label: "V", value: "c", onChange: (_: "a" | "b") => "Pressed", items: [{ value: "a", label: "A" }] }),
  // prettier-ignore
  // @ts-expect-error a page is a link or a button, not both
  s.pagination({ label: "P", page: 1, count: 2, previous: "<", next: ">", onChange: () => "Pressed", href: (n: number) => `/${n}` }),
  // @ts-expect-error a page goes somewhere: to an address, or by a message
  s.pagination({ label: "P", page: 1, count: 2, previous: "<", next: ">" }),
  // prettier-ignore
  // @ts-expect-error a tab names a view, and has no count: only an option in a list down the page does
  s.tabs({ name: "v", label: "V", value: "a", onChange: () => "Pressed", items: [{ value: "a", label: "A", count: "3" }] }),
  // prettier-ignore
  // @ts-expect-error a segment of a choice is as wide as its word, and has no count
  s.choice({ name: "v", label: "V", value: "a", onChange: () => "Pressed", items: [{ value: "a", label: "A", count: "3" }] }),
  // @ts-expect-error there is no class to pass
  s.toggle({ label: "On", on: true, onChange: () => "Pressed", class: "mine" }),
  // @ts-expect-error a cell holds a run of text, not a block
  s.board({ label: "B", columns: [], rows: [{ cells: [s.stack({})] }] }),
  // prettier-ignore
  // @ts-expect-error a chart tells eight series apart at most
  s.lines({ label: "L", points: { title: "P", names: [] }, numbers: "N", series: [nine, nine, nine, nine, nine, nine, nine, nine, nine] }),
  // @ts-expect-error a small chart has one series
  s.bars({ label: "B", points: { title: "P", names: [] }, numbers: "N", compact: true, series: [nine, nine] }),
  // @ts-expect-error a pie has five parts at most
  s.pie({ label: "P", title: "T", numbers: "N", parts: [part, part, part, part, part, part] }),
  // @ts-expect-error a radar has three series at most
  s.radar({ label: "R", axes: { title: "A", names: [] }, numbers: "N", series: [nine, nine, nine, nine] }),
  // @ts-expect-error a radial has one value
  s.radial({ label: "R", value: [0.2, 0.4] }),
  // the language's builders are all still here
  s.col({ span: 6 }, s.tile({ label: "Go", onPress: "Pressed" }))
]

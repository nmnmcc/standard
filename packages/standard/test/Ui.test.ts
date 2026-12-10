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
        s.tabs({
          label: "Payments",
          items: [
            { label: "Transfer", href: "/transfer", current: true },
            { label: "Payees", href: "/payees" }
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
        s.dialog(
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
      // Tabs can be links: then each view is a page of its own, and the current one says so.
      assert.include(
        html,
        `<nav class="s-ui-tabs" aria-label="Payments"><div class="s-ui-swept s-ui-tab-row"><a class="s-ui-control s-ui-tab s-role-heading" href="/transfer" aria-current="page"><span>Transfer</span></a><a class="s-ui-control s-ui-tab s-role-heading" href="/payees"><span>Payees</span></a>`
      )
      // Over the tabs is the block that marks the one shown: every name again, with nothing to press in it.
      assert.include(
        html,
        `<div class="s-ui-here" aria-hidden="true"><div class="s-ui-control s-ui-tab s-role-heading"><span>Transfer</span></div><div class="s-ui-control s-ui-tab s-role-heading"><span>Payees</span></div></div></div></nav>`
      )
      assert.include(
        html,
        `<div class="s-ui-here" aria-hidden="true"><div class="s-ui-control s-ui-tab s-role-heading"><span>Departures</span></div><div class="s-ui-control s-ui-tab s-role-heading"><span>Journey</span></div></div></div></div>`
      )
      // Until the block is put, the tab shown is filled itself.
      assert.include(
        css,
        '&:has(:checked), &[aria-current="page"] { background: var(--s-ui-lit-bg, var(--s-mark)); color: var(--s-ui-lit-fg, var(--s-on-mark)); }'
      )
      assert.match(
        html,
        /<label class="s-ui-control s-ui-tab s-role-heading"><input class="s-ui-native" type="radio" name="[^"]+" value="departures" checked/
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
        /<dialog class="s-ui-modal-frame" aria-labelledby="([^"]+)" aria-modal="true" popover="manual"><div class="s-ui-modal s-ui-dialog s-tone-paper"><div class="s-ui-modal-head"><h2 class="s-ui-modal-title s-role-heading" id="\1">/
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
          `<dl class="s-facts s-beside"><div><dt class="s-role-label">From</dt><dd>Everyday</dd></div><div><dt class="s-role-label">Amount</dt><dd><strong class="s-em-strong">CHF 120.50</strong></dd></div></dl>`
        )
        assert.include(
          html,
          `<a class="s-ui-control s-ui-tile" href="#/depot"><img class="s-ui-tile-image s-ratio-3x2" src="depot.svg" alt="The depot from the street" loading="lazy">`
        )
        // Without sizes, the picture of a tile is as wide as the window, unless the browser can see its width.
        assert.include(html, `src="yard-400.png" srcset="yard-800.png 800w" sizes="auto, 100vw" alt="The yard"`)
        // A tile with actions is one block: the colour is on what holds them, and the actions are the same large buttons a dialog has, after the link, never inside it.
        assert.include(
          html,
          `<div class="s-ui-tile-set s-accent-red s-ui-lined s-tone-accent"><a class="s-ui-control s-ui-tile" href="#/yard"><span class="s-ui-tile-label">Yard</span></a><div class="s-ui-actions s-ui-tile-actions"><button class="s-ui-control s-ui-action" type="button">`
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
        // A notice and a dialog take them too. The button that dismisses a notice is one of them, at its end; an action with nothing to send submits the form it is in.
        assert.include(
          html,
          `<div class="s-ui-actions s-ui-notice-dismiss"><button class="s-ui-control s-ui-action" type="button"><span class="s-icon s-icon-close s-leads" aria-hidden="true"></span> Dismiss</button></div><div class="s-ui-actions s-ui-notice-actions"><button class="s-ui-control s-ui-action" type="button">Other ways there</button></div></div>`
        )
        assert.include(
          html,
          `<div class="s-ui-actions s-ui-dialog-actions"><button class="s-ui-control s-ui-action s-ui-action-primary" type="submit">Save</button></div></div></dialog>`
        )
        // A check says what is wrong under it, and what is wrong is red whatever the accent is.
        assert.match(
          html,
          /<div class="s-ui-check-field"><label class="s-ui-control s-ui-check"><input class="s-ui-native" type="checkbox" name="consent" aria-invalid="true" aria-describedby="([^"]+)"><span class="s-ui-box" aria-hidden="true"><\/span><span>You may write to me<\/span><\/label><p class="s-ui-check-error s-role-caption" id="\1" role="alert">We need this to answer.<\/p><\/div>/
        )
        assert.match(css, /\.check-error \{[^}]*color: var\(--s-wrong\);/)
        // Among options, tabs and pages only what can't be chosen is muted: what is merely not chosen is in the text's colour.
        assert.match(css, /\.option \{[^}]*color: var\(--s-fg\);[^}]*&:has\(:disabled\) \{ color: var\(--s-muted\); \}/)
        assert.match(
          css,
          /\.tab \{[^}]*color: var\(--s-fg\);[^}]*&:has\(:checked\), &\[aria-current="page"\] \{[^}]*\}\s*&:has\(:disabled\) \{ color: var\(--s-muted\); \}/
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
        `<div class="s-ui-stepper" role="group" aria-label="How many: Flat white"><button class="s-ui-control s-ui-step" type="button" aria-label="One less" disabled><span class="s-icon s-icon-remove s-alone" aria-hidden="true"></span></button><output class="s-ui-stepper-value" aria-live="polite">1</output><button class="s-ui-control s-ui-step" type="button" aria-label="One more"><span class="s-icon s-icon-add s-alone" aria-hidden="true"></span></button></div>`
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
    // There is no gradient: nothing is shaded, and nothing is seen at an angle.
    assert.notInclude(css, "gradient(")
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
        /<nav aria-label="You are here"><ol class="s-ui-trail s-role-caption"><li><a href="\/">Network<\/a><\/li><li><span class="s-ui-arrow s-ui-dir-right" aria-hidden="true"><\/span><span aria-current="page">Line 4<\/span>/
      )
      // where: one current place in the navigator, in its bar and among its tabs
      assert.strictEqual(
        (html.match(/class="s-ui-control s-ui-nav-cell" href="[^"]+" aria-current="page"/g) ?? []).length,
        2
      )
      // where to: the previous and next places by name, each with an arrow pointing its way
      assert.match(
        html,
        /rel="prev"><span class="s-role-label">Previous<\/span><span class="s-ui-pager-title"><span class="s-ui-arrow s-ui-dir-left"/
      )
      assert.match(html, /rel="next">.*s-ui-dir-right.*Oper/)
    })
  )

  it.effect("guides you around the page with a navigator: every place is a link, one press away", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(Wayfinding, {})
      assert.deepStrictEqual(failures, [])
      // At the side, unless told otherwise. At the start of the bar is the link home: a house.
      assert.match(html, /<div class="s-ui-shell s-ui-place-side"><nav class="s-ui-navigator" aria-label="Lines">/)
      assert.match(
        html,
        /<div class="s-ui-nav-bar"><a class="s-ui-control s-ui-nav-home" href="\/" aria-label="Home"><span class="s-icon s-icon-home" aria-hidden="true"><\/span><\/a>/
      )
      // A place: a pictogram and its name, and a link. The current one says so. Once in the bar of a wide window, once among the tabs along the bottom.
      const cell = (current: boolean, href: string, icon: string, name: string) =>
        `<a class="s-ui-control s-ui-nav-cell" href="${href}"${current ? ` aria-current="page"` : ""}><span class="s-icon s-icon-${icon}" aria-hidden="true"></span><span class="s-ui-nav-name">${name}</span></a>`
      // Over them is the block that marks the current one: every name again, with nothing to press in it.
      const again = (icon: string, name: string) =>
        `<div class="s-ui-control s-ui-nav-cell"><span class="s-icon s-icon-${icon}" aria-hidden="true"></span><span class="s-ui-nav-name">${name}</span></div>`
      const places = `<div class="s-ui-swept s-ui-nav-places">${cell(false, "/lines", "map", "Lines")}${cell(true, "/fares", "description", "Fares")}<div class="s-ui-here" aria-hidden="true">${again("map", "Lines")}${again("description", "Fares")}</div></div>`
      assert.include(
        html,
        `<span class="s-icon s-icon-home" aria-hidden="true"></span></a>${places}</div><div class="s-ui-nav-tabs">${places}</div></nav>`
      )
      // The current place is a block of the accent; the others are in the text's colour.
      assert.include(
        css,
        '&[aria-current="page"] { background: var(--s-ui-lit-bg, color-mix(in oklch, var(--s-on-line) var(--s-ui-press), var(--s-line)));'
      )
      // There is no button of three bars any more.
      assert.notInclude(html, "s-icon-menu")
      assert.notInclude(html, "aria-expanded")
      // There is no second layer: nothing to open, and nothing for the Model to keep.
      assert.notMatch(html, /<nav class="s-ui-navigator"(?:(?!<\/nav>).)*<button/)
      assert.notInclude(html, "aria-pressed")
      for (const gone of ["nav-pane", "nav-list", "nav-up", "nav-here", "state-open"]) {
        assert.notInclude(css, gone)
      }
      // The page comes after it, in a container of its own.
      assert.match(html, /<\/nav><div class="s-ui-shell-body"><main/)
      // Along the top.
      const sheet = yield* HtmlServer.renderToHtml(Beside, {})
      assert.match(sheet.html, /<div class="s-ui-shell s-ui-place-top"><nav class="s-ui-navigator s-tone-accent"/)
      // With a brand, the link home is the app's mark and name, instead of the house.
      assert.match(
        sheet.html,
        /<a class="s-ui-control s-ui-nav-home s-ui-nav-brand" href="\/" aria-label="Home"><span class="s-ui-nav-mark" aria-hidden="true"><\/span><span class="s-ui-nav-name">App<\/span><\/a>/
      )
      assert.notInclude(sheet.html, "s-icon-home")
      // A rule separates the mark from the places. Among the tabs along the bottom there is neither.
      assert.match(sheet.html, /<\/span><\/a><div class="s-ui-nav-rule" aria-hidden="true"><\/div>/)
      assert.notMatch(sheet.html, /<div class="s-ui-nav-tabs">(?:(?!<\/div>).)*nav-(?:rule|mark)/)
      // Along the bottom is the stylesheet's default until a wide window is told otherwise.
      const foot = yield* HtmlServer.renderToHtml(Underfoot, {})
      assert.match(foot.html, /<div class="s-ui-shell"><nav class="s-ui-navigator"/)
      assert.notInclude(css, ".place-bottom")
      // There is no button that goes back: the browser has one.
      assert.notInclude(foot.html, "s-icon-arrow-back")
      assert.notInclude(css, "nav-back")
      // At the end of the navigator is the one thing the app is most for: a button, after the places in the bar. A narrow window has it at the end of the bar along its top, not among the tabs.
      const action = `<button class="s-ui-control s-ui-nav-cell s-ui-nav-action" type="button"><span class="s-icon s-icon-edit-note" aria-hidden="true"></span><span class="s-ui-nav-name">Write</span></button>`
      assert.include(foot.html, `</div></div>${action}</div><div class="s-ui-nav-tabs">`)
      assert.include(foot.html, `</nav><div class="s-ui-nav-top">${action}</div><div class="s-ui-shell-body">`)
      assert.notMatch(foot.html, /<div class="s-ui-nav-tabs">(?:(?!<\/nav>).)*nav-action/)
      // It is a block of the text's colour, as a primary button is: never the accent, which says where you are.
      assert.include(
        css,
        ".nav-action.nav-action { background: color-mix(in oklch, var(--s-bg) var(--s-ui-press), var(--s-fg)); color: var(--s-bg); }"
      )
      // With an href it is a link.
      assert.include(
        sheet.html,
        `<a class="s-ui-control s-ui-nav-cell s-ui-nav-action" href="/new"><span class="s-icon s-icon-add" aria-hidden="true"></span><span class="s-ui-nav-name">New</span></a>`
      )
      // In a change of view the navigator is not part of what moves: it stays, over the views.
      assert.include(css, ".nav-bar, .nav-tabs { view-transition-name: s-ui-navigator; }")
      assert.include(
        css,
        "::view-transition-group(s-ui-navigator), ::view-transition-group(s-ui-navigator-top), ::view-transition-group(s-ui-navigator-under) { z-index: 2; }"
      )
      // Nothing turns, anywhere: there is no revolving door. What turns is a split flap, an arrow and a chart, which are not movements of the page.
      assert.notInclude(css, "perspective(")
      assert.notMatch(css, /rotate[XY]\(-?(?:90|15)deg\)/)
      for (const gone of [
        "--s-ui-hinge",
        "--s-ui-swing",
        "--s-ui-flip",
        "--s-ui-seen",
        "--s-ui-far",
        "turn-side",
        "turn-top"
      ]) {
        assert.notInclude(css, gone)
      }
    })
  )

  it("marks what is selected or current with a block of colour, never a line under or beside it", () => {
    assert.notInclude(css, "underline")
    // No side of anything has a border of its own: what is left is the ring of a navigator's block, the stop marker, and the frame a field shows while it is written in.
    assert.deepStrictEqual(css.match(/border-(?:block|inline)-(?:start|end)[^;]*;/g) ?? [], [])
    // And nothing at rest is drawn as an outline: what was a frame is a block, a step from the ground.
    assert.notInclude(css, "border-width")
    assert.include(
      css,
      '&[aria-current="page"] { background: var(--s-ui-lit-bg, color-mix(in oklch, var(--s-on-line) var(--s-ui-press), var(--s-line)));'
    )
  })

  it.effect(
    "gives the navigator a second layer when a place has pages under it, and puts them at the top of the page",
    () =>
      Effect.gen(function* () {
        const { failures, html } = yield* HtmlServer.renderToHtml(Layered, {})
        assert.deepStrictEqual(failures, [])
        // A place with pages under it goes to the first of them, and is current while you are at any of them.
        assert.include(html, `<a class="s-ui-control s-ui-nav-cell" href="/transfer" aria-current="page">`)
        assert.include(html, `<a class="s-ui-control s-ui-nav-cell" href="/cards">`)
        // The pages are at the top of the page, before what the app gives. In a wide window they are tabs that are links.
        assert.match(
          html,
          /<div class="s-ui-shell-body"><div class="s-ui-nav-under"><div class="s-ui-nav-under-tabs"><nav class="s-ui-tabs" aria-label="Payments">/
        )
        assert.include(
          html,
          `<a class="s-ui-control s-ui-tab s-role-heading" href="/payees" aria-current="page"><span>Payees</span></a>`
        )
        // A narrow window names the one you are at. The pages are in their order, each with its pictogram and its name: only the one you are at shows its name, and the others are links. At the end of the row is the button of three bars.
        assert.match(
          html,
          /<div class="s-ui-nav-under-row"><div class="s-ui-nav-under-pages"><div class="s-ui-nav-under-strip s-ui-at-1"><a class="s-ui-control s-ui-nav-under-item s-role-heading" href="\/transfer"><span class="s-icon s-icon-send" aria-hidden="true"><\/span><span class="s-ui-nav-under-name"><span>Transfer<\/span><\/span><\/a><a class="s-ui-control s-ui-nav-under-item s-role-heading s-ui-nav-under-here" href="\/payees" aria-current="page"><span class="s-ui-nav-under-name"><span>Payees<\/span><\/span><\/a><\/div><\/div><button class="s-ui-control s-ui-nav-under-more" type="button" commandfor="([^"]+)" command="show-modal" popovertarget="\1" aria-haspopup="dialog" aria-label="Pages here"><span class="s-icon s-icon-menu s-alone" aria-hidden="true"><\/span><\/button><\/div><dialog class="s-ui-modal-frame" id="\1" aria-labelledby="([^"]+)" aria-modal="true" popover="manual"><div class="s-ui-modal s-ui-dialog s-tone-paper"><div class="s-ui-modal-head"><h2 class="s-ui-modal-title s-role-heading" id="\2">Payments<\/h2><button class="s-button s-kind-secondary" type="button" commandfor="\1" command="close" popovertarget="\1" popovertargetaction="hide"><span class="s-icon s-icon-close s-leads" aria-hidden="true"><\/span> Close<\/button><\/div><div class="s-ui-modal-body">/
        )
        // The pages are one strip, moved along by as many pictograms as are before the one you are at: so that one is at the start of the row, and those before it are off the edge of the window. It moves there in the time a view takes.
        assert.match(
          css,
          /\.nav-under-strip \{ --s-ui-at: 0; display: flex; inline-size: max-content; translate: calc\(var\(--s-ui-at\) \* -1 \* var\(--s-target\)\) 0;/
        )
        // As the strip moves, the name of the page you chose is uncovered and the name of the one you left is covered, in the same time. A name has no width until then.
        assert.match(
          css,
          /\.nav-under-name \{ display: grid; grid-template-columns: 0fr; transition: grid-template-columns var\(--s-travel\) var\(--s-glide\);/
        )
        assert.include(css, "& > .nav-under-name { grid-template-columns: 1fr; }")
        assert.include(css, ".at-1 { --s-ui-at: 1; }")
        // The list it opens is a dialog, the same one `dialog` makes: its frame, its ground, its title and the same button that closes it. In it are the pages as rows, each a link, drawn as it is in the row outside and at the same size, with every name open. It is put in front as a dialog the Model opens is, so the toasts are over it and can be pressed; with no script the browser opens it as a modal dialog. The Model keeps nothing.
        assert.include(
          html,
          `<nav class="s-ui-nav-under-list" aria-label="Payments"><a class="s-ui-control s-ui-nav-under-item s-role-heading" href="/transfer"><span class="s-icon s-icon-send" aria-hidden="true"></span><span class="s-ui-nav-under-name"><span>Transfer</span></span></a><a class="s-ui-control s-ui-nav-under-item s-role-heading s-ui-nav-under-here" href="/payees" aria-current="page"><span class="s-ui-nav-under-name"><span>Payees</span></span></a></nav>`
        )
        assert.include(css, "& .nav-under-name { grid-template-columns: 1fr; }")
        // The shell says which of the two is shown: the row until the window is wide, then the tabs.
        assert.include(css, ".nav-under-tabs { display: var(--s-ui-under-tabs, none); }")
        assert.match(css, /\.nav-under-row \{ display: var\(--s-ui-under-row, flex\);/)
        assert.include(css, ".shell { --s-ui-under-tabs: block; --s-ui-under-row: none; }")
        assert.notInclude(css, ".nav-pages")
        // In a change of page the second layer stays where it is, as the navigator does: only its block moves.
        assert.include(
          css,
          ".nav-under-tabs, .nav-under-row, .nav-side { view-transition-name: s-ui-navigator-under; }"
        )
        // A page under one of them shows that one alone, as the way back up: no page beside it, and no list.
        const deep = yield* HtmlServer.renderToHtml(Deep, {})
        assert.include(
          deep.html,
          `<nav class="s-ui-tabs" aria-label="Payments"><div class="s-ui-swept s-ui-tab-row"><a class="s-ui-control s-ui-tab s-role-heading" href="/payees" aria-current="page"><span>Payees</span></a><div class="s-ui-here"`
        )
        assert.include(
          deep.html,
          `<div class="s-ui-nav-under-row"><div class="s-ui-nav-under-pages"><div class="s-ui-nav-under-strip s-ui-at-0"><a class="s-ui-control s-ui-nav-under-item s-role-heading s-ui-nav-under-here" href="/payees"><span class="s-ui-nav-under-name"><span>Payees</span></span></a></div></div></div></div>`
        )
        assert.notInclude(deep.html, 'command="show-modal"')
        assert.notInclude(deep.html, "Transfer")
        // The place it is in is still the current one.
        assert.include(deep.html, `<a class="s-ui-control s-ui-nav-cell" href="/transfer" aria-current="page">`)
        // A navigator of one layer has none of this.
        const one = yield* HtmlServer.renderToHtml(Wayfinding, {})
        assert.notInclude(one.html, "nav-under")
      })
  )

  it.effect("puts the pages under a place in a column down the side of the page, when asked", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(Shelved, {})
      assert.deepStrictEqual(failures, [])
      // The shell says it, and the column is between the navigator and the page: a landmark named by its place.
      assert.match(
        html,
        /<div class="s-ui-shell s-ui-place-top s-ui-pages-side"><nav class="s-ui-navigator" aria-label="Bank">.*<\/nav><nav class="s-ui-nav-side" aria-label="Payments"><div class="s-ui-swept s-ui-nav-side-pages">/
      )
      // One page to a row, each as it is in the list of a narrow window, every one a link. Over them is the block that marks the page you are on.
      assert.include(
        html,
        `<div class="s-ui-swept s-ui-nav-side-pages"><a class="s-ui-control s-ui-nav-under-item s-role-heading" href="/transfer"><span class="s-icon s-icon-send" aria-hidden="true"></span><span class="s-ui-nav-under-name"><span>Transfer</span></span></a><a class="s-ui-control s-ui-nav-under-item s-role-heading" href="/payees" aria-current="page"><span class="s-ui-nav-under-name"><span>Payees</span></span></a><div class="s-ui-here" aria-hidden="true">`
      )
      // A narrow window still has them as one strip, along the top of the page.
      assert.match(html, /<\/nav><div class="s-ui-shell-body"><div class="s-ui-nav-under">/)
      // It is only for a wide window, and there the pages are not at the top of the page as well. A dialog keeps clear of the column.
      assert.include(css, ".nav-side { display: none; }")
      assert.match(
        css,
        /\.shell\.pages-side:has\(> \.nav-side\) \{ --s-ui-clear-start: var\(--s-ui-pane\);.*?--s-ui-under: none; grid-template-columns: auto minmax\(0, 1fr\);/
      )
      // The shell says it to the page, which is narrower than the window by the column: the page does not see for itself whether the window is wide.
      assert.match(css, /--s-ui-clear-start: var\(--s-ui-pane\); \/\*.*?\*\/ --s-ui-under: none;/)
      assert.match(css, /\.nav-under \{ display: var\(--s-ui-under, block\);/)
      assert.notInclude(css, "& .nav-under { display: none; }")
      // It stays in the window while the page scrolls, and scrolls by itself when it is longer than the window.
      assert.match(
        css,
        /\.nav-side \{ grid-row: 2; grid-column: -3; position: sticky; inset-block-start: var\(--s-ui-clear-top\);/
      )
      // It is a surface, as the bar is, and goes all the way down: it is not part of the page.
      assert.match(
        css,
        /block-size: calc\(100dvb - var\(--s-ui-clear-top\) - var\(--s-ui-clear-bottom\)\);.*?background: color-mix\(in oklch, var\(--s-fg\) 8%, var\(--s-bg\)\);/
      )
      // Its first page is flush with the bar, and nothing is under its last: the column has no room of its own at its top or its foot.
      assert.notMatch(css, /\.nav-side \{[^}]*padding-block/)
      // A name longer than the column goes onto a second line: it is never cut off.
      assert.include(
        css,
        "& .nav-under-item { padding-inline: var(--s-ui-inset); white-space: normal; text-wrap: balance; }"
      )
      // By default, and with pages: "top", there is no column.
      const top = yield* HtmlServer.renderToHtml(Layered, {})
      assert.notInclude(top.html, "nav-side")
      assert.notInclude(top.html, "pages-side")
    })
  )

  it.effect("puts a dialog on the side where a page starts, when asked", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(Beside, {})
      assert.deepStrictEqual(failures, [])
      assert.match(
        html,
        /<dialog class="s-ui-modal-frame" aria-labelledby="[^"]+" aria-modal="true" popover="manual"><div class="s-ui-modal s-ui-dialog s-tone-paper s-ui-side-start">/
      )
      // It comes in from past that edge, and the page stays where it is.
      assert.match(css, /\.dialog\.side-start \{ inset-inline: 0 auto; translate: -100% 0;/)
      assert.notInclude(css, ":global(.s-page):has([open]")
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
        /<dialog class="s-ui-modal-frame" role="alertdialog" aria-labelledby="[^"]+" aria-modal="true" popover="manual"><div class="s-ui-modal s-ui-dialog s-tone-paper">/
      )
      // Its answers: two large buttons along its bottom, the one that goes ahead last.
      assert.include(
        html,
        `<div class="s-ui-actions s-ui-dialog-actions"><button class="s-ui-control s-ui-action" type="button">Keep it</button><button class="s-ui-control s-ui-action s-ui-action-primary" type="button"><span class="s-icon s-icon-delete s-leads" aria-hidden="true"></span> Cancel it</button></div></div></dialog>`
      )
      // They reach the edges of the dialog, through its padding. The one that doesn't go ahead steps towards the text, and on a block of colour away from it.
      assert.match(
        css,
        /& > \.dialog-actions \{[^}]*margin: 0 calc\(-3 \* var\(--s-unit\)\) calc\(-3 \* var\(--s-unit\)\);/
      )
      assert.include(css, ".action { --s-ui-step: var(--s-fg);")
      assert.include(
        css,
        ":global(.s-tone-accent) > .actions > .action { --s-ui-step: oklch(from var(--s-fg) clamp(0, (0.5 - l) * 1000, 1) 0 0); }"
      )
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
    // The block that marks the current place, or the tab shown, is a window that moves over the names, in the page's time and on its easing curve.
    assert.match(
      css,
      /\.here \{[^}]*clip-path: inset\([^;]+;[^}]*transition: clip-path calc\(var\(--s-ui-sweep, 0\) \* var\(--s-travel\)\) var\(--s-glide\);/
    )
    assert.notInclude(css, "s-ui-here")
    // A dialog moves in from the edge of the window, and the page stays where it is.
    assert.include(css, "inline-size: min(28rem, 100vi);")
    assert.match(css, /\.modal \{[^}]*transition: translate var\(--s-travel\) var\(--s-glide\);/)
    // What makes it stand out is the veil behind it: half of the page's own ground, so the page is paler in the light scheme and darker in the dark one. The veil does not fade.
    assert.include(css, "&::backdrop { background: color-mix(in oklch, var(--s-paper) 50%, transparent); }")
    assert.include(css, "&:not([open], :popover-open)::backdrop { background: transparent; }")
    // The `dialog` element is a frame that keeps clear of the navigator's tabs and its column, and goes up to the top of the window, over a bar there. A dialog comes in from the edge of the frame.
    assert.match(
      css,
      /\.modal-frame \{[^}]*inset: 0 0 var\(--s-ui-clear-bottom, 0px\) var\(--s-ui-clear-start, 0px\);[^}]*overflow: clip;/
    )
    // What is in a dialog keeps clear of the edge of the device at the top, in a wide window and a narrow one.
    assert.include(css, "inset-block: 0 calc(var(--s-ui-bare, 1) * env(safe-area-inset-bottom, 0px));")
    assert.match(
      css,
      /\.dialog \{[^}]*padding-block-start: calc\(3 \* var\(--s-unit\) \+ env\(safe-area-inset-top, 0px\)\);/
    )
    assert.include(
      css,
      "& > :global(.s-ui-modal-head) { padding: calc(3 * var(--s-unit)); padding-block-start: calc(3 * var(--s-unit) + env(safe-area-inset-top, 0px)); }"
    )
    // The page behind it does not move and does not turn.
    assert.notMatch(css, /\.shell-body \{[^}]*(?:translate|transform):/)
  })

  it.effect("gives one thing the whole window, and gives it back, from the same element", () =>
    Effect.gen(function* () {
      // On the page: a place of a ratio, and a dialog element in it that is a part of the page, with the way in at its start.
      const { html } = yield* render
      assert.include(
        html,
        `<div class="s-ui-fullscreen s-ratio-4x3"><dialog class="s-ui-fullscreen-frame" role="group" aria-label="The line on a map" popover="manual"><div class="s-ui-fullscreen-way"><button class="s-button s-kind-secondary" type="button"><span class="s-icon s-icon-open-in-full s-leads" aria-hidden="true"></span> Full screen</button></div><div class="s-ui-fullscreen-content"><img class="s-image" src="line.svg" alt="Line 4 on a map" loading="lazy"></div></dialog></div>`
      )
      // Given the window, the same element is a dialog, and the same button is the way out. The script puts it in front: nothing on the server says it is open.
      const open = yield* HtmlServer.renderToHtml(Beside, {})
      assert.include(
        open.html,
        `<div class="s-ui-fullscreen s-ratio-16x9"><dialog class="s-ui-fullscreen-frame s-ui-fullscreen-open" aria-label="The line on a map" aria-modal="true" popover="manual"><div class="s-ui-fullscreen-way"><button class="s-button s-kind-secondary" type="button"><span class="s-icon s-icon-close-fullscreen s-leads" aria-hidden="true"></span> Back to the page</button></div>`
      )
      // On the page it is seen in its place; over the window it fills the window, over the navigator too. The page does not scroll under it.
      assert.match(
        css,
        /\.fullscreen-frame \{ position: absolute; inset: 0; display: block;[^}]*&:popover-open \{ position: fixed;/
      )
      assert.include(css, ":root:has(.fullscreen-frame:popover-open) { overflow: hidden; }")
      // Over the window the way out has a row of its own, and what is shown is under it: nothing is covered.
      assert.include(
        css,
        ".fullscreen-open > & { inset-block-start: calc(1.5rem + 3.5 * var(--s-unit) + env(safe-area-inset-top, 0px)); }"
      )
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
      assert.include(
        html,
        `<th scope="col" class="s-role-label">Month</th><th scope="col" class="s-role-label s-numeric">Kowloon</th>`
      )
      assert.include(html, `<td>Mar</td><td class="s-numeric">13</td>`)
      // The readout says the values at the point chosen, each on split flaps, all written to the same length.
      assert.match(
        html,
        /<div class="s-ui-plot-readout" aria-live="polite"><span class="s-role-label s-ui-plot-at">Feb<\/span>/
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
      assert.match(
        html,
        /<text class="s-ui-plot-name s-role-caption s-ui-plot-series s-accent-orange s-ui-lined"[^>]*>Island<\/text>/
      )
      assert.strictEqual((html.match(/<circle class="s-ui-lines-stop"/g) ?? []).length, 2)
      // The lines are drawn on a square pulled to the chart's size, and are not made thicker by it.
      assert.match(
        html,
        /<path class="s-ui-plot-line s-ui-plot-series s-accent-blue s-ui-lined" d="M0 [\d.]+ L33\.3+ [\d.]+ L66\.6+7 [\d.]+" vector-effect="non-scaling-stroke">/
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
        /<path class="s-ui-plot-line s-ui-plot-series s-accent-blue s-ui-lined" d="M50 [\d.]+ L[\d.]+ 50 L50 [\d.]+ L[\d.]+ 50 Z"/
      )
      assert.match(css, /\.plot-line \{ fill: none;/)
      // The name of an axis is just past its end: over the top one, and after one on the end side. The room at each side is as wide as the longest name there needs.
      assert.include(
        html,
        `<text class="s-ui-radar-name s-role-caption s-ui-radar-name-top" x="50%" y="0%">Light</text>`
      )
      assert.include(
        html,
        `<text class="s-ui-radar-name s-role-caption s-ui-radar-name-end" x="100%" y="50%">Space</text>`
      )
      assert.include(html, `<div class="s-ui-radar-chart s-ui-radar-start-3 s-ui-radar-end-3 s-ui-radar-foot">`)
      // The last rule is at the end of the axes, and a small whole max has a rule at each whole number.
      assert.strictEqual((html.match(/<path class="s-ui-plot-rule" d="M50 [\d.]+ L[\d.]+ 50 L/g) ?? []).length, 5)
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
          brand: { name: "App" },
          place: "top",
          tone: "accent",
          home: { label: "Home", href: "/" },
          action: { label: "New", icon: "add", href: "/new" },
          links: []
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
      s.dialog(
        { open, side: "start", title: "Contents", close: { label: "Close", onPress: "Closed" } },
        s.text("body", "Beside the page.")
      )
    )
)

const Layered = Ui.component(
  Component.define({ name: "Layered", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 0,
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.navigator(
        {
          label: "Bank",
          home: { label: "Home", href: "/" },
          more: { label: "Pages here", close: "Close" },
          links: [
            {
              label: "Payments",
              icon: "payments",
              links: [
                { label: "Transfer", icon: "send", href: "/transfer" },
                { label: "Payees", href: "/payees", current: true }
              ]
            },
            { label: "Cards", icon: "credit-card", href: "/cards" }
          ]
        },
        s.section({ as: "main" }, s.text("body", "The payees."))
      )
    )
)

const Shelved = Ui.component(
  Component.define({ name: "Shelved", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 0,
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.navigator(
        {
          label: "Bank",
          place: "top",
          pages: "side",
          home: { label: "Home", href: "/" },
          more: { label: "Pages here", close: "Close" },
          links: [
            {
              label: "Payments",
              icon: "payments",
              links: [
                { label: "Transfer", icon: "send", href: "/transfer" },
                { label: "Payees", href: "/payees", current: true }
              ]
            },
            { label: "Cards", icon: "credit-card", href: "/cards" }
          ]
        },
        s.section({ as: "main" }, s.text("body", "The payees."))
      )
    )
)

const Deep = Ui.component(
  Component.define({ name: "Deep", model: Schema.Number, message: Schema.Literal("Pressed") }).logic({
    init: () => 0,
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.navigator(
        {
          label: "Bank",
          home: { label: "Home", href: "/" },
          links: [
            {
              label: "Payments",
              icon: "payments",
              links: [
                { label: "Transfer", href: "/transfer" },
                { label: "Payees", href: "/payees", above: true }
              ]
            }
          ]
        },
        s.section({ as: "main" }, s.text("body", "One payee."))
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
          action: { label: "Write", icon: "edit-note", onPress: "Pressed" },
          place: "bottom",
          home: { label: "Home", href: "/" },
          links: []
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
          home: { label: "Home", href: "/" },
          links: [
            { label: "Lines", icon: "map", href: "/lines" },
            { label: "Fares", icon: "description", href: "/fares", current: true }
          ]
        },
        s.section(
          { as: "main" },
          s.trail({ label: "You are here", steps: [{ label: "Network", href: "/" }], here: "Line 4" }),
          s.pager({
            label: "Stops",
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
  // prettier-ignore
  // @ts-expect-error a place of the navigator is in the app's one colour, and has none of its own
  s.navigator({ label: "N", home: { label: "H", href: "/" }, links: [{ label: "G", icon: "map", href: "/g", colour: "green" }] }),
  // prettier-ignore
  // @ts-expect-error there is no button that goes back: the browser has one
  s.navigator({ label: "N", home: { label: "H", href: "/" }, links: [], back: { label: "Back", onPress: "Pressed" } }),
  // prettier-ignore
  // @ts-expect-error a place is a page, or has pages under it: not both
  s.navigator({ label: "N", home: { label: "H", href: "/" }, links: [{ label: "G", icon: "map", href: "/g", links: [] }] }),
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
  // @ts-expect-error tabs are views the Model keeps, or links: not both
  s.tabs({ name: "v", label: "V", value: "a", onChange: () => "Pressed", items: [{ label: "A", href: "/a" }] }),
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

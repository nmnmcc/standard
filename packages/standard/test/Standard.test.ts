import { assert, describe, it } from "@effect/vitest"
import { Array, Effect, pipe, Schema } from "effect"
import { Command, Component, Route, UiSchema } from "effect/ui"
import { Locator } from "effect/ui/testing"
import { Html, HtmlServer } from "effect/ui/html"
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing"
import { Palette, Standard } from "../src/index.ts"
import styles from "../src/standard/layout/layout.module.css"
import { sheet, themeOf } from "../src/standard/tokens/theme.ts"

/** Every stylesheet of the language, by file. */
const sheets = import.meta.glob("../src/standard/*/*.module.css", { query: "?raw", import: "default", eager: true })
// The tests read the rules as one line each, however the formatter sets them.
const css = Object.values(sheets).join("\n").replace(/\s+/g, " ")

/** The classes a stylesheet defines, by their published names. A class from another stylesheet is named through `:global`. */
const classesOf = (sheet: string): ReadonlyArray<string> =>
  Array.dedupe(
    (sheet.replaceAll(/:global\([^)]*\)|@layer [^{;]*/g, "").match(/\.[a-z][\w-]*(?=[^;]*\{)/g) ?? []).map(
      (name) => `s-${name.slice(1)}`
    )
  )
const defined = Array.flatMap(Object.values(sheets), classesOf)

const Message = UiSchema.TaggedEnum({
  ClickedAdd: {},
  UpdatedName: { name: Schema.String },
  SubmittedForm: {}
})

const Counter = Standard.component(
  Component.define({
    name: "Counter",
    props: Schema.Struct({ start: Schema.Number }),
    model: Schema.Struct({ count: Schema.Number, name: Schema.String }),
    message: Message
  }).logic({
    init: ($) => ({ count: $.props.start, name: "x" }),
    update: {
      ClickedAdd: ($) => $.evolve({ count: (n) => n + 1 }),
      UpdatedName: ($, { name }) => $.evolve({ name }),
      SubmittedForm: ($) => $.model
    }
  }),
  (s, model) =>
    s.col(
      { span: 4, start: 9 },
      s.text("heading", String(model.count), " from ", String(s.props.start)),
      s.form(
        { onSubmit: Message.SubmittedForm() },
        s.field({
          name: "name",
          label: "Name",
          value: model.name,
          onInput: (name) => Message.UpdatedName({ name }),
          error: model.name === "x" ? "Too short" : null
        }),
        s.button({ onClick: Message.ClickedAdd() }, "Add one")
      )
    )
)

const Home = Standard.component(
  Component.define({ name: "Home", model: Schema.Struct({}), message: Schema.Never }).logic({
    init: () => ({}),
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.section({ as: "header", tone: "accent", pad: 12 }, s.text("display", "Neue", s.br, "Grafik")),
      s.section(
        { as: "main", label: "Content" },
        s.rule({ weight: "bold", accent: true }),
        s.grid(
          { align: "end" },
          s.col(
            { span: 7 },
            s.text("title", "Form follows ", s.em("accent", "function")),
            s.text("body", "Flush left, ", s.em("strong", "ragged right"), ". ", s.link({ href: "/about" }, "More")),
            s.list({ marker: "number", ruled: true }, "Grid", false, s.text("body", "Type")),
            s.row({ gap: 1 }, s.em("muted", "a"), "b"),
            s.table({ columns: [{ title: "Year" }, { title: "Copies", numeric: true }], rows: [["1958", "2,000"]] }),
            s.image({ src: "/poster.jpg", alt: "A poster", ratio: "3/4", sample: "visible" }),
            // A grid in a column: the nesting is free.
            s.grid({}, s.col({ span: 3 }, s.stack({ gap: 0 }, s.text("caption", "Nested"))))
          ),
          s.child((h) => Counter(h, { props: { start: 3 } }))
        )
      )
    )
)

const render = HtmlServer.renderToHtml(Home, {})

/** A page in the app's theme, whose colour is any colour: it changes with the model. */
const Branded = Standard.component(
  Component.define({ name: "Branded", model: Schema.Struct({ colour: Standard.Hex }), message: Schema.Never }).logic({
    init: () => ({ colour: "#0a7cff" as const }),
    update: ($) => $.model
  }),
  (s) => s.page({}, s.section({ tone: "accent" }, s.text("body", "Ours"))),
  { head: ($) => [Standard.theme($.model.colour)] }
)

const attributes = (html: string, name: string) =>
  pipe(
    Array.fromIterable(html.matchAll(new RegExp(` ${name}="([^"]*)"`, "g"))),
    Array.map((match) => match[1] ?? "")
  )

describe("Standard", () => {
  it.effect("renders a page as plain elements and token classes", () =>
    Effect.gen(function* () {
      const rendered = yield* render
      assert.deepStrictEqual(rendered.failures, [])
      assert.include(rendered.html, `<div class="s-page">`)
      assert.include(rendered.html, `<header class="s-section s-tone-accent s-pad-12">`)
      assert.include(rendered.html, `<main class="s-section" aria-label="Content">`)
      assert.include(rendered.html, `<h1 class="s-text s-role-display">Neue<br>Grafik</h1>`)
      assert.include(rendered.html, `<hr class="s-rule s-weight-bold s-rule-accent">`)
      assert.include(rendered.html, `<div class="s-grid s-align-end">`)
      assert.include(rendered.html, `<span class="s-em-accent">function</span>`)
      assert.include(rendered.html, `<ol class="s-list s-marker-number s-ruled"><li>Grid</li><li><p`)
      assert.include(rendered.html, `<td class="s-numeric">2,000</td>`)
      // A picture that is sampled is the same picture: the colour is read in the browser, and it is loaded as any other.
      assert.include(rendered.html, `<img class="s-image s-ratio-3x4" src="/poster.jpg" alt="A poster" loading="lazy"`)
    })
  )

  it.effect("renders a child component, with its props and the Model's error", () =>
    Effect.gen(function* () {
      const { html } = yield* render
      assert.include(html, `class="s-col s-span-4 s-placed s-start-9"`)
      assert.include(html, "3 from 3")
      assert.include(html, `aria-invalid="true"`)
      assert.include(html, `role="alert">Too short</p>`)
      assert.include(html, `<button class="s-button" type="button">Add one</button>`)
    })
  )

  it("takes every pictogram from one family, in one cut", () => {
    for (const name of Standard.Icon.literals) {
      assert.include(
        css,
        `.icon-${name} { --s-icon: url("@material-symbols/svg-700/sharp/${name.replaceAll("-", "_")}-fill.svg"); }`
      )
    }
    assert.strictEqual(css.match(/url\(/g)?.length, Standard.Icon.literals.length)
  })

  it("makes text selectable only where a region says so", () => {
    assert.match(css, /user-select: none;\s+-webkit-user-select: none;\s+\/\* A press is answered/)
    assert.match(css, /\.selectable \{\s+user-select: text;/)
    // Text being typed can always be selected.
    assert.match(css, /appearance: none;\s+\/\*[^*]*\*\/\s+user-select: text;/)
  })

  it("defines each class in one stylesheet, its component's own", () => {
    assert.deepStrictEqual(
      Array.filter(defined, (name, index) => defined.indexOf(name) !== index),
      []
    )
  })

  it.effect("writes no inline style, and only classes from the stylesheet", () =>
    Effect.gen(function* () {
      const { html } = yield* render
      assert.deepStrictEqual(attributes(html, "style"), [])
      const used = pipe(
        attributes(html, "class"),
        Array.flatMap((list) => list.split(" ")),
        Array.dedupe
      )
      assert.isAbove(used.length, 20)
      assert.deepStrictEqual(Array.difference(used, defined), [])
    })
  )

  it.effect("sets the app's theme in the head, with the nonce, and no style on any element", () =>
    Effect.gen(function* () {
      const { head, html } = yield* HtmlServer.renderToHtml(Branded, {}, { nonce: "n0nce" })
      const seed = Palette.oklch("#0a7cff") ?? Palette.black
      // Every colour of the theme, worked out from the one, and the one itself, for what the page samples to be mixed with.
      const text = sheet(themeOf(seed), seed)
      assert.match(text, /^:root,\.s-page\{--s-seed:oklch\([\d. ]+\);--s-white:oklch\(/)
      assert.include(text, `--s-accent:${Palette.hex(themeOf(seed).accent.fill)};`)
      assert.match(head, /<style[^>]* nonce="n0nce"[^>]*>/)
      assert.include(head, text)
      assert.deepStrictEqual(attributes(html, "style"), [])
      // Not a hex code: nothing is set, and the page keeps the red.
      assert.strictEqual(Standard.theme("#nope").css, "")
    })
  )

  it.effect("sets a quotation and a figure apart, each with what belongs to it", () =>
    Effect.gen(function* () {
      const { html } = yield* HtmlServer.renderToHtml(Travelling, {})
      assert.include(
        html,
        `<figure class="s-quote"><blockquote><p>Typography has one plain duty.</p></blockquote><figcaption>Emil Ruder, <cite>Typographie</cite></figcaption></figure>`
      )
      // An article inside a column: a landmark, not a region as wide as the page.
      assert.include(html, `<article class="s-stack s-selectable" aria-label="Essay">`)
      // With nobody to name, there is no caption at all.
      assert.include(html, `<figure class="s-quote"><blockquote><p>Anonymous.</p></blockquote></figure>`)
      assert.match(
        html,
        /<figure class="s-figure"><img class="s-image s-ratio-3x2" src="\/grid.svg" alt="A grid" loading="lazy"\s?\/?><figcaption>Fig. 1<\/figcaption><\/figure>/
      )
      // Other widths of the same picture: the browser loads the one that fits, and takes the width it is laid out at when it can.
      assert.include(
        html,
        `src="/grid-600.png" srcset="/grid-600.png 600w, /grid-1200.png 1200w" sizes="auto, (min-width: 48rem) 75vw, 100vw" alt="A grid, in pixels"`
      )
    })
  )

  it.effect("names what a change of view replaces, and says where a link goes", () =>
    Effect.gen(function* () {
      const { failures, html } = yield* HtmlServer.renderToHtml(Travelling, {})
      assert.deepStrictEqual(failures, [])
      assert.include(html, `class="s-col s-span-9"`)
      assert.include(html, `class="s-col s-span-3 s-only-wide s-sticky"`)
      assert.include(html, `<a class="s-link" href="/here" aria-current="page">`)
      assert.include(html, `<pre class="s-listing" aria-label="Install" tabindex="0"><code>pnpm add x</code></pre>`)
      assert.match(
        html,
        /<select id="[^"]+" name="zone"><option value="a">A<\/option><option value="b" selected>B<\/option>/
      )
      assert.match(html, /aria-describedby="\S+-hint" list="\S+-list"/)
      // Each of the two ways a view turns has a rule, and reduced motion stops them both.
      for (const travel of Standard.Travel.literals) {
        assert.include(css, `:root:active-view-transition-type(${travel})`)
      }
      // Nothing cross-fades or morphs, in any transition.
      assert.include(css, "::view-transition-old(*) { display: none; }")
      assert.include(css, "::view-transition-new(*) { animation: none; mix-blend-mode: normal; }")
      // A named element that changes place moves in the time a view takes to turn, and not at all under reduced motion.
      assert.match(
        css,
        /::view-transition-group\(\*\) \{\s+animation-duration: 260ms;\s+animation-timing-function: cubic-bezier\(0\.6, 0, 0\.2, 1\);/
      )
      assert.match(css, /prefers-reduced-motion: reduce\) \{\s+::view-transition-group\(\*\) \{ animation: none; \}/)
      assert.match(css, /prefers-reduced-motion: reduce\) \{\s+--s-quick: 0s;\s+--s-move: 0s;\s+--s-travel: 0s;/)
    })
  )

  it("turns a view in when the history goes on, and out when it goes back", () => {
    assert.deepStrictEqual(Standard.turn(0, 1), ["in"])
    assert.deepStrictEqual(Standard.turn(4, 7), ["in"])
    assert.deepStrictEqual(Standard.turn(3, 2), ["out"])
    assert.deepStrictEqual(Standard.turn(3, 0), ["out"])
    // An address that is replaced is the same entry: nothing turns.
    assert.deepStrictEqual(Standard.turn(2, 2), [])
    // Resting the pointer on something changes nothing: there is no hover anywhere.
    assert.notInclude(css, ":hover")
    // A change of view is one movement, and no fade: the new view turns in over the old one, or the old one turns out off the new, on the navigator's post.
    assert.include(
      css,
      "@keyframes turn-in { from { transform: var(--s-turn, perspective(150vmax) rotateY(-90deg)); } }"
    )
    assert.include(
      css,
      "@keyframes turn-out { to { transform: var(--s-turn, perspective(150vmax) rotateY(-90deg)); } }"
    )
    assert.match(
      css,
      /type\(in\)::view-transition-new\(root\) \{\s+z-index: var\(--s-in-layer, 1\);\s+animation: turn-in 260ms cubic-bezier\(0\.6, 0, 0\.2, 1\) both;/
    )
    assert.match(
      css,
      /type\(out\)::view-transition-old\(root\) \{\s+z-index: var\(--s-out-layer, 1\);\s+animation: turn-out 260ms cubic-bezier\(0\.6, 0, 0\.2, 1\) both;/
    )
    // The two views are not kept together in one layer, so the navigator can be between them.
    assert.include(css, "type(in, out)::view-transition-group(root) { animation: none; transform: none; }")
    // The other view turns too, the same way round: on to the back, or back from it. The one in front is over every other named thing, and the one behind is under it all.
    assert.match(css, /type\(in\)::view-transition-old\(root\) \{\s+z-index: -1;\s+animation: turn-away 260ms/)
    assert.match(css, /type\(out\)::view-transition-new\(root\) \{\s+z-index: -1;\s+animation: turn-back 260ms/)
    assert.include(css, "::view-transition-image-pair(root) { isolation: auto; }")
    // Nothing slides: there is no across, no up or down, and nothing at an angle.
    assert.notMatch(css, /--s-travel-[xy]|view-transition-type\([^)]*(?:forward|back|down|up)/)
    // The only `opacity` undoes the browser's own dimming of a `::placeholder`.
    assert.deepStrictEqual(css.match(/opacity: [^;]+/g), ["opacity: 1"])
    // Nothing fades from one colour into another.
    for (const rule of css.match(/transition:[^;]+;/g) ?? []) {
      assert.notMatch(rule, /color|background|opacity/)
    }
  })

  it("publishes each class under a stable name", () => {
    assert.strictEqual(styles.col, "s-col")
    assert.strictEqual(styles["span-7"], "s-span-7")
  })

  it("keeps the stylesheet free of ornament and of centring", () => {
    for (const banned of [
      "border-radius: 0.",
      "text-align: center",
      "text-align: justify",
      "items: center",
      "text-shadow"
    ]) {
      assert.notInclude(css, banned)
    }
    // What a fact says is text: a line of it has 68 characters at most.
    assert.match(css, /& dd \{\s+max-inline-size: 68ch;/)
    // No colour is a gradient.
    assert.notMatch(css, /(?:background|color|border)[a-z-]*:[^;]*gradient\(/)
  })

  it.effect("sends what an input method puts together once, when it is done", () =>
    Effect.gen(function* () {
      for (const label of ["Search", "Note"]) {
        const scene = yield* HtmlScene.make(Typing, {})
        const box = HtmlLocator.label(label)
        scene
          // The letters an input method is putting together are not sent.
          .type(box, "b", { composing: true })
          .expectIgnored()
          .type(box, "bei", { composing: true })
          .expectIgnored()
          .expect(Locator.text("Sent"))
          .toHaveText("Sent 0")
          // The word is sent when it is done.
          .compositionEnd(box, "北")
          .expect(box)
          .toHaveValue("北")
          .expect(Locator.text("Sent"))
          .toHaveText("Sent 1")
          // Typing with no input method is sent at once.
          .type(box, "北京")
          .expect(box)
          .toHaveValue("北京")
          .expect(Locator.text("Sent"))
          .toHaveText("Sent 2")
      }
    }).pipe(Effect.scoped)
  )
})

/** A field and a text area, and how many times they have sent what is in them. */
const Typing = Standard.component(
  Component.define({
    name: "Typing",
    model: Schema.Struct({ text: Schema.String, sent: Schema.Number }),
    message: Schema.String
  }).logic({
    init: () => ({ text: "", sent: 0 }),
    update: ($, text) => $.evolve({ text: () => text, sent: (n) => n + 1 })
  }),
  // With no page round it: what a page does when Shift is held down is not what is tested here.
  (s, model) =>
    s.section(
      { as: "main" },
      s.field({ name: "search", label: "Search", value: model.text, onInput: (text) => text }),
      s.textarea({ name: "note", label: "Note", value: model.text, onInput: (text) => text }),
      s.text("body", `Sent ${model.sent}`)
    )
)

const Travelling = Standard.component(
  Component.define({ name: "Travelling", model: Schema.Struct({}), message: Schema.Literal("Changed") }).logic({
    init: () => ({}),
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.section(
        { as: "main" },
        s.grid(
          {},
          s.col(
            { span: 3, only: "wide", sticky: true },
            s.text("body", s.link({ href: "/here", current: true }, "Here"))
          ),
          s.col(
            { span: 9 },
            s.listing({ label: "Install" }, "pnpm add x"),
            s.stack({ as: "article", label: "Essay", select: true }, s.text("body", "Read me")),
            s.quote({ by: "Emil Ruder", from: "Typographie" }, "Typography has one plain duty."),
            s.quote({}, "Anonymous."),
            s.image({ src: "/grid.svg", alt: "A grid", ratio: "3/2", caption: "Fig. 1" }),
            s.image({
              src: "/grid-600.png",
              alt: "A grid, in pixels",
              srcset: [
                { src: "/grid-600.png", width: 600 },
                { src: "/grid-1200.png", width: 1200 }
              ],
              sizes: "(min-width: 48rem) 75vw, 100vw"
            }),
            s.select({
              name: "zone",
              label: "Zone",
              value: "b",
              onChange: () => "Changed",
              options: [
                { value: "a", label: "A" },
                { value: "b", label: "B" }
              ]
            }),
            s.field({
              name: "from",
              label: "From",
              value: "",
              onInput: () => "Changed",
              hint: "A stop",
              suggestions: ["Hafen"]
            }),
            s.textarea({ name: "note", label: "Note", value: "", onInput: () => "Changed" })
          )
        )
      )
    )
)

// ---------------------------------------------------------------------------
// types
// ---------------------------------------------------------------------------

class Tick extends Command.Service<Tick>()("test/Tick", { args: {}, success: Schema.Literal("Ticked") }) {}

const Timed = Html.component({ name: "Timed", model: Schema.String, message: Schema.Literal("Ticked") }).make({
  init: ($) => $.set("").run(Tick.make({})),
  update: ($) => $.model,
  view: (h, model) => h.p.children(model)
})

const Parent = Standard.component(
  Component.define({ name: "Parent", model: Schema.Struct({}), message: Schema.Never }).logic({
    init: () => ({}),
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.child((h) => Timed(h, {}))
    )
)

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

// A child's requirements show up in the component that renders it, and nothing else does.
export const requiresTheCommand: Equals<Component.Requirements<typeof Parent>, Tick> = true
export const requiresNothing: Equals<Component.Requirements<typeof Home>, never> = true
export const sendsItsMessages: Equals<Component.Message<typeof Counter>, typeof Message.Type> = true

export const refused = (s: Standard.S<"Clicked">) => [
  // @ts-expect-error a class the stylesheet doesn't define can't be used
  styles["span-13"],
  // @ts-expect-error a span is one of the twelve columns
  s.col({ span: 13 }),
  // @ts-expect-error a distance is a step of the scale
  s.stack({ gap: 5 }),
  // @ts-expect-error nothing is centred
  s.grid({ align: "center" }),
  // @ts-expect-error there is no class to pass
  s.stack({ class: "mine" }),
  // @ts-expect-error there is no style to pass
  s.text("body", { style: "color: hotpink" }),
  // @ts-expect-error text holds runs of text, not blocks
  s.text("body", s.stack({})),
  // @ts-expect-error a message is one of the component's
  s.button({ onClick: "Other" }, "Go"),
  // @ts-expect-error a view node isn't a Standard node
  s.stack({}, Html.tags.div),
  // @ts-expect-error a node can't be built by hand
  s.stack({}, { content: "x" }),
  // @ts-expect-error the colour of the theme is a hex code
  Standard.theme("0a7cff"),
  // @ts-expect-error a page is in the app's one colour, and picks none of its own
  s.page({ accent: "blue" }),
  // @ts-expect-error and so is a region
  s.section({ accent: "green" }),
  // @ts-expect-error a picture is sampled while it is in the window, or while it is on the page
  s.image({ src: "/a.jpg", alt: "", sample: "always" })
]

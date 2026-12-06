import { assert, describe, it } from "@effect/vitest"
import { Array, Effect, pipe, Schema } from "effect"
import { Command, Component, Route, UiSchema } from "effect/ui"
import { Html, HtmlServer } from "effect/ui/html"
import { Standard } from "../src/index.ts"
import styles from "../src/standard/layout/layout.module.css"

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
      { accent: "blue" },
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
            s.image({ src: "/poster.jpg", alt: "A poster", ratio: "3/4" }),
            // A grid in a column: the nesting is free.
            s.grid({}, s.col({ span: 3 }, s.stack({ gap: 0 }, s.text("caption", "Nested"))))
          ),
          s.child((h) => Counter(h, { props: { start: 3 } }))
        )
      )
    )
)

const render = HtmlServer.renderToHtml(Home, {})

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
      assert.include(rendered.html, `<div class="s-page s-accent-blue">`)
      assert.include(rendered.html, `<header class="s-section s-tone-accent s-pad-12">`)
      assert.include(rendered.html, `<main class="s-section" aria-label="Content">`)
      assert.include(rendered.html, `<h1 class="s-text s-role-display">Neue<br>Grafik</h1>`)
      assert.include(rendered.html, `<hr class="s-rule s-weight-bold s-rule-accent">`)
      assert.include(rendered.html, `<div class="s-grid s-align-end">`)
      assert.include(rendered.html, `<span class="s-em-accent">function</span>`)
      assert.include(rendered.html, `<ol class="s-list s-marker-number s-ruled"><li>Grid</li><li><p`)
      assert.include(rendered.html, `<td class="s-numeric">2,000</td>`)
      assert.include(rendered.html, `class="s-image s-ratio-3x4"`)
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
      // Each of the four ways a view travels has a rule, and reduced motion stops them all.
      for (const travel of Standard.Travel.literals) {
        assert.include(css, `:root:active-view-transition-type(${travel})`)
      }
      // Nothing cross-fades or morphs, in any transition.
      assert.include(css, "::view-transition-old(*) { display: none; }")
      assert.include(css, "::view-transition-new(*) { animation: none; mix-blend-mode: normal; }")
      // A named element that changes place moves in the same time as the window, and not at all under reduced motion.
      assert.match(
        css,
        /::view-transition-group\(\*\) \{\s+animation-duration: 260ms;\s+animation-timing-function: cubic-bezier\(0\.6, 0, 0\.2, 1\);/
      )
      assert.match(css, /prefers-reduced-motion: reduce\) \{\s+::view-transition-group\(\*\) \{ animation: none; \}/)
      assert.match(css, /prefers-reduced-motion: reduce\) \{\s+--s-quick: 0s;\s+--s-move: 0s;\s+--s-travel: 0s;/)
    })
  )

  it("works out the way from one route to another from the route table", () => {
    const Routes = Route.union({
      Latest: Route.make("/read/latest"),
      Post: Route.make("/read/latest/:id", { params: { id: Schema.String } }),
      Archive: Route.make("/read/archive"),
      Dated: Route.make("/read/archive/:year/:id", { params: { year: Schema.Number, id: Schema.String } }),
      Topics: Route.make("/read/topics"),
      Topic: Route.make("/read/topics/:id", { params: { id: Schema.Literals(["type", "grid", "colour"]) } }),
      Saved: Route.make("/yours/saved"),
      Author: Route.make("/yours/:id", { params: { id: Schema.Literals(["lena", "jonas"]) } }),
      Write: Route.make("/yours/write"),
      Display: Route.make("/settings/display"),
      NotFound: Route.make("/*")
    })
    const way = (from: typeof Routes.Type, to: typeof Routes.Type) => Standard.travel(Routes, from, to)
    const topic = (id: "type" | "grid" | "colour") => Routes.Topic({ params: { id } })
    const post = (id: string) => Routes.Post({ params: { id } })
    // The pages of a section lie down the page, in the order the table declares them.
    assert.deepStrictEqual(way(Routes.Latest(), Routes.Topics()), ["down"])
    assert.deepStrictEqual(way(Routes.Topics(), Routes.Archive()), ["up"])
    // Sections lie along the line, and each starts at the top.
    assert.deepStrictEqual(way(Routes.Latest(), Routes.Saved()), ["forward"])
    assert.deepStrictEqual(way(Routes.Display(), Routes.Latest()), ["back"])
    assert.deepStrictEqual(way(Routes.Archive(), Routes.Write()), ["forward", "down"])
    assert.deepStrictEqual(way(Routes.Topics(), Routes.Display()), ["forward", "up"])
    assert.deepStrictEqual(way(Routes.Write(), Routes.Latest()), ["back", "up"])
    // A param takes a place for each of its literals: Saved, then the two authors, then Write.
    assert.deepStrictEqual(way(Routes.Archive(), Routes.Author({ params: { id: "lena" } })), ["forward"])
    assert.deepStrictEqual(way(Routes.Topics(), Routes.Author({ params: { id: "jonas" } })), ["forward"])
    assert.deepStrictEqual(way(Routes.Author({ params: { id: "jonas" } }), Routes.Author({ params: { id: "lena" } })), [
      "up"
    ])
    // What is under a page is straight along from it.
    assert.deepStrictEqual(way(Routes.Topics(), topic("grid")), ["forward"])
    assert.deepStrictEqual(way(topic("grid"), Routes.Topics()), ["back"])
    assert.deepStrictEqual(way(Routes.Latest(), post("a")), ["forward"])
    assert.deepStrictEqual(way(post("a"), Routes.Archive()), ["back", "down"])
    assert.deepStrictEqual(way(post("a"), topic("type")), ["down"])
    assert.deepStrictEqual(way(topic("type"), Routes.Saved()), ["forward", "up"])
    // Params that follow one another are one step between them.
    assert.deepStrictEqual(way(topic("type"), Routes.Dated({ params: { year: 2026, id: "a" } })), ["up"])
    assert.deepStrictEqual(
      way(Routes.Dated({ params: { year: 2026, id: "a" } }), Routes.Dated({ params: { year: 2025, id: "b" } })),
      ["up"]
    )
    // Under one page, the literals of a param are in the order given, and any other param in the order its values are read in.
    assert.deepStrictEqual(way(topic("type"), topic("colour")), ["down"])
    assert.deepStrictEqual(way(topic("colour"), topic("grid")), ["up"])
    assert.deepStrictEqual(way(post("a"), post("b")), ["down"])
    assert.deepStrictEqual(way(post("B10"), post("B9")), ["up"])
    assert.deepStrictEqual(way(post("a"), post("a")), [])
    assert.deepStrictEqual(way(Routes.Saved(), Routes.Saved()), [])
    // Resting the pointer on something changes nothing: there is no hover anywhere.
    assert.notInclude(css, ":hover")
    // What leaves and what arrives move together, rigidly: one window, one movement, and no fade.
    assert.include(
      css,
      "@keyframes enter { from { translate: calc(-1 * var(--s-travel-x, 0px)) calc(-1 * var(--s-travel-y, 0px)); } }"
    )
    assert.notMatch(css, /var\(--s-travel-[xy], 0\)/)
    assert.match(
      css,
      /view-transition-old\(root\) \{\s+display: block;\s+mix-blend-mode: normal;\s+animation: leave 260ms cubic-bezier\(0\.6, 0, 0\.2, 1\) both;/
    )
    assert.match(css, /view-transition-new\(root\) \{\s+animation: enter 260ms cubic-bezier\(0\.6, 0, 0\.2, 1\) both;/)
    // The arrow of the button that goes back leaves and comes in the same way, cut off by its button.
    assert.include(css, "::view-transition-group(s-ui-navigator-back) { overflow: clip; }")
    assert.match(
      css,
      /view-transition-old\(s-ui-navigator-back\) \{\s+display: block;\s+mix-blend-mode: normal;\s+animation: leave 260ms cubic-bezier\(0\.6, 0, 0\.2, 1\) both;/
    )
    assert.match(
      css,
      /view-transition-new\(s-ui-navigator-back\) \{\s+animation: enter 260ms cubic-bezier\(0\.6, 0, 0\.2, 1\) both;/
    )
    // The only `opacity` undoes the browser's own dimming of a `::placeholder`.
    assert.deepStrictEqual(css.match(/opacity: [^;]+/g), ["opacity: 1"])
    // Nothing fades from one colour into another.
    for (const rule of css.match(/transition:[^;]+;/g) ?? []) {
      assert.notMatch(rule, /color|background|opacity/)
    }
  })

  it("works out the way on a canvas drawn by hand, whatever the addresses are", () => {
    const Routes = Route.union({
      Latest: Route.make("/"),
      Post: Route.make("/posts/:id", { params: { id: Schema.String } }),
      Archive: Route.make("/archive"),
      Topics: Route.make("/topics"),
      Topic: Route.make("/topics/:id", { params: { id: Schema.Literals(["type", "grid", "colour"]) } }),
      Saved: Route.make("/saved"),
      Display: Route.make("/settings"),
      NotFound: Route.make("/*")
    })
    const post = (id: string) => Routes.Post({ params: { id } })
    const topic = (id: "type" | "grid" | "colour") => Routes.Topic({ params: { id } })
    const { travel } = Standard.canvas(Routes, [
      // The posts there are, newest first, and any other after them.
      [{ at: "Latest", under: [post("new"), post("old"), "Post"] }, "Archive", { at: "Topics", under: ["Topic"] }],
      ["Saved", "Display"]
    ])
    assert.deepStrictEqual(travel(Routes.Latest(), Routes.Topics()), ["down"])
    assert.deepStrictEqual(travel(Routes.Archive(), Routes.Saved()), ["forward", "up"])
    assert.deepStrictEqual(travel(Routes.Latest(), Routes.Display()), ["forward", "down"])
    assert.deepStrictEqual(travel(Routes.Display(), Routes.Archive()), ["back"])
    assert.deepStrictEqual(travel(Routes.Latest(), post("old")), ["forward"])
    assert.deepStrictEqual(travel(post("old"), post("new")), ["up"])
    assert.deepStrictEqual(travel(post("old"), post("zzz")), ["down"])
    assert.deepStrictEqual(travel(post("b"), post("a")), ["up"])
    assert.deepStrictEqual(travel(post("new"), topic("type")), ["down"])
    assert.deepStrictEqual(travel(topic("colour"), topic("grid")), ["up"])
    assert.deepStrictEqual(travel(topic("grid"), Routes.Saved()), ["forward", "up"])
    assert.deepStrictEqual(travel(Routes.Saved(), Routes.NotFound({ params: { "*": "nowhere" } })), [])
    // A page can't be left off the map.
    assert.throws(
      () => Standard.canvas(Routes, [["Latest", "Archive"]]),
      /no place for Post, Topics, Topic, Saved, Display/
    )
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
    // No colour is a gradient.
    assert.notMatch(css, /(?:background|color|border)[a-z-]*:[^;]*gradient\(/)
  })
})

const Travelling = Standard.component(
  Component.define({ name: "Travelling", model: Schema.Struct({}), message: Schema.Literal("Changed") }).logic({
    init: () => ({}),
    update: ($) => $.model
  }),
  (s) =>
    s.page(
      {},
      s.section(
        { as: "main", accent: "green" },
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
  s.stack({}, { content: "x" })
]

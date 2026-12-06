import type { Block, Demo, Page, S } from "./model.ts"

/** A live demo, on a card, above the code that makes it. */
export const example = (s: S, title: string, code: string, ...shown: ReadonlyArray<Block>): Block =>
  s.stack(
    { gap: 2 },
    s.text("label", title),
    s.card({ gap: 3 }, ...shown),
    s.listing({ label: `${title}, as code` }, code)
  )

/** A part of a page, under its heading. */
export const part = (s: S, title: string, ...children: ReadonlyArray<Block>): Block =>
  s.stack({ gap: 3 }, s.text("heading", title), ...children)

/** Statements, one to a block. */
export const points = (s: S, items: ReadonlyArray<string>): Block =>
  s.list({ marker: "none", ruled: true }, ...items.map((item) => s.text("body", item)))

/** The options of a builder. */
export const options = (s: S, rows: ReadonlyArray<readonly [name: string, type: string, meaning: string]>): Block =>
  s.table({ columns: [{ title: "Option" }, { title: "Type" }, { title: "Description" }], rows })

/** A component's page: when to use it, a live demo, its options, and how each kind of input reaches it. */
export const component = (spec: {
  readonly slug: string
  readonly title: string
  readonly summary: string
  readonly when: string
  readonly code: string
  readonly shown: (s: S, d: Demo) => ReadonlyArray<Block>
  readonly options: ReadonlyArray<readonly [string, string, string]>
  readonly input: ReadonlyArray<string>
}): Page => ({
  slug: spec.slug,
  group: "Components",
  title: spec.title,
  summary: spec.summary,
  body: (s, d) => [
    s.text("body", spec.when),
    example(s, "Example", spec.code, ...spec.shown(s, d)),
    part(s, "Options", options(s, spec.options)),
    part(s, "Mouse, touch and keyboard", points(s, spec.input))
  ]
})

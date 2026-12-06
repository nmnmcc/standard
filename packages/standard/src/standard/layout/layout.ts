/**
 * The layout: `section`, `grid`, `col`, `stack`, `row` and `rule`.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { accent, align, gap, on, pad, selectable, tone } from "../tokens/classes.ts"
import styles from "./layout.module.css"
import type { Align, Colour, Landmark, Only, Space, Span, Tone } from "../tokens/tokens.ts"

export const layout = <Msg>(h: Html.H<Msg>) => ({
  /** A full-width region with its own ground, accent colour and padding. Its children stack. */
  section: <R = never>(
    options: {
      readonly as?: Landmark
      readonly tone?: Tone
      readonly accent?: Colour
      readonly pad?: Space
      readonly gap?: Space
      readonly label?: string
      /** Its text can be selected and copied. No text can be, unless a region says so. */
      readonly select?: boolean
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h[options.as ?? "section"]
        .class(
          styles.section,
          on(options.accent, accent),
          on(options.tone, tone),
          on(options.pad, pad),
          on(options.gap, gap),
          options.select === true && selectable
        )
        .attr("aria-label", options.label)
        .children(inner(children))
    ),

  /**
   * The twelve columns. Children are `s.col`s, and anything else takes the
   * full width. A grid directly inside a column continues the columns of the
   * grid above it instead of starting its own.
   */
  grid: <R = never>(
    options: { readonly gap?: Space; readonly align?: Align },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(h.div.class(styles.grid, on(options.gap, gap), on(options.align, align)).children(inner(children))),

  /**
   * A run of columns in a grid. Its children stack. A `start` that would
   * push the span past the twelfth column shortens the span.
   */
  col: <R = never>(
    options: {
      readonly span: Span
      readonly start?: Span
      readonly gap?: Space
      readonly align?: Align
      readonly only?: Only
      /** Stays in view while the rest of its row scrolls past. */
      readonly sticky?: boolean
      /**
       * Its first child takes whatever height the row leaves over. Columns
       * side by side are as high as the highest of them: with this, what is
       * in them is too, and whatever comes under it sits on one line.
       */
      readonly fill?: boolean
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.div
        .class(
          styles.col,
          styles[`span-${options.span}`],
          on(options.start, (n) => `${styles.placed} ${styles[`start-${n}`]}`),
          on(options.only, (name) => styles[`only-${name}`]),
          options.sticky === true && styles.sticky,
          options.fill === true && styles.fill,
          on(options.gap, gap),
          on(options.align, align)
        )
        .children(inner(children))
    ),

  /**
   * Children one under the other. With `as` it is a landmark as well: an
   * article in a column of a page, or an aside beside one. A `section` is a
   * region as wide as the page; this is one inside it.
   */
  stack: <R = never>(
    options: {
      readonly as?: Landmark
      readonly label?: string
      readonly gap?: Space
      readonly only?: Only
      /** Its text can be selected and copied. No text can be, unless a region says so. */
      readonly select?: boolean
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h[options.as ?? "div"]
        .class(
          styles.stack,
          options.select === true && selectable,
          on(options.gap, gap),
          on(options.only, (name) => styles[`only-${name}`])
        )
        .attr("aria-label", options.label)
        .children(inner(children))
    ),

  /** Children side by side from the left, wrapping when they run out of room. */
  row: <R = never>(
    options: { readonly gap?: Space; readonly align?: Align },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(h.div.class(styles.row, on(options.gap, gap), on(options.align, align)).children(inner(children))),

  /** A horizontal line. */
  rule: (options: { readonly weight?: "hair" | "bold"; readonly accent?: boolean } = {}): Node<"block", Msg> =>
    node(
      h.hr.class(
        styles.rule,
        options.weight === "bold" && styles["weight-bold"],
        options.accent === true && styles["rule-accent"]
      )
    )
})

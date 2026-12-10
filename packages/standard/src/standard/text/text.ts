/**
 * The text: `text`, `em`, `code`, `listing`, `quote`, `link` and `br`.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, node, type Node } from "../../Node.ts"
import { iconOf } from "../icon/icon.ts"
import { selectable } from "../tokens/classes.ts"
import styles from "./text.module.css"
import type { Emphasis, Role } from "../tokens/tokens.ts"

const tags = { display: "h1", title: "h2", heading: "h3", lead: "p", body: "p", caption: "p", label: "p" } as const

export const text = <Msg>(h: Html.H<Msg>) => ({
  /** A block of text at one step of the type scale. */
  text: <R = never>(role: Role, ...children: ReadonlyArray<Child<"inline", Msg, R>>): Node<"block", Msg, R> =>
    node(h[tags[role]].class(styles.text, styles[`role-${role}`]).children(inner(children))),

  /** A run of text set apart by weight or colour. */
  em: <R = never>(emphasis: Emphasis, ...children: ReadonlyArray<Child<"inline", Msg, R>>): Node<"inline", Msg, R> =>
    node(h[emphasis === "strong" ? "strong" : "span"].class(styles[`em-${emphasis}`]).children(inner(children))),

  /** A run of code, in the one monospaced typeface. */
  code: (text: string): Node<"inline", Msg> => node(h.code.class(styles.code).children(text)),

  /** A listing of code. It scrolls sideways instead of wrapping. With `select`, it can be selected and copied. */
  listing: (options: { readonly label?: string; readonly select?: boolean }, text: string): Node<"block", Msg> =>
    node(
      h.pre
        .class(styles.listing, options.select === true && selectable)
        .attr("aria-label", options.label)
        .attr("tabindex", "0")
        .children(h.code.children(text))
    ),

  /**
   * Somebody else's words, set apart from yours: a surface of its own, in
   * the size of a lead. `by` is who said it and `from` is where, and a
   * screen reader is told that the words are quoted.
   */
  quote: <R = never>(
    options: { readonly by?: string; readonly from?: string },
    ...children: ReadonlyArray<Child<"inline", Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.figure.class(styles.quote).children(
        h.blockquote.children(h.p.children(inner(children))),
        (options.by !== undefined || options.from !== undefined) &&
          // Who said it, as a label, in the text's own colour, since muted text has too little contrast on a tint.
          h.figcaption
            .class(styles["role-label"])
            .children(
              options.by,
              options.by !== undefined && options.from !== undefined && ", ",
              options.from !== undefined && h.cite.children(options.from)
            )
      )
    ),

  /** A link. One that leaves the site says so with a pictogram; the one to the current page is marked. */
  link: <R = never>(
    options: { readonly href: string; readonly external?: boolean; readonly current?: boolean },
    ...children: ReadonlyArray<Child<"inline", Msg, R>>
  ): Node<"inline", Msg, R> =>
    node(
      h.a
        .class(styles.link)
        .attr("href", options.href)
        .attr("target", options.external === true ? "_blank" : undefined)
        .attr("rel", options.external === true ? "external noopener noreferrer" : undefined)
        .attr("aria-current", options.current === true ? "page" : undefined)
        .children(inner(children), options.external === true && ["\u00a0", iconOf(h, "open-in-new")])
    ),

  /** A line break. */
  br: node<"inline", Msg, never>(h.br)
})

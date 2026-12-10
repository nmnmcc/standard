/**
 * `pager`: the page before and the page after.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { arrowOf, type Direction } from "../arrow/arrow.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import styles from "./pager.module.css"

export const pager = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Where you can go next: the page before and the page after, each by
   * its name, with an arrow pointing its way. `vertical` when the pages
   * are listed down the page, not across it.
   */
  pager: (options: {
    readonly label: string
    readonly previous?: { readonly label: string; readonly title: string; readonly href: string }
    readonly next?: { readonly label: string; readonly title: string; readonly href: string }
    readonly axis?: "horizontal" | "vertical"
  }): Node<"block", Msg> => {
    const vertical = options.axis === "vertical"
    const link = (
      rel: "prev" | "next",
      direction: Direction,
      to: { readonly label: string; readonly title: string; readonly href: string }
    ) =>
      h.a
        .class(control.control, styles["pager-link"], rel === "next" && styles["pager-next"])
        .attr("href", to.href)
        .attr("rel", rel)
        .children(
          h.span.class(text["role-label"]).children(to.label),
          h.span.class(styles["pager-title"]).children(arrowOf(h, direction), " ", to.title)
        )
    return node(
      h.nav
        .class(styles.pager)
        .attr("aria-label", options.label)
        .children(
          options.previous !== undefined && link("prev", vertical ? "up" : "left", options.previous),
          options.next !== undefined && link("next", vertical ? "down" : "right", options.next)
        )
    )
  }
})

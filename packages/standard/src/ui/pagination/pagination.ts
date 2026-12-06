/**
 * `pagination`: which page of several, by number.
 *
 * @since 0.4.0
 */
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { arrowOf } from "../arrow/arrow.ts"
import control from "../control/control.module.css"
import styles from "./pagination.module.css"

export const pagination = <Msg>(h: Html.H<Msg>) => ({
  /** Which page of several, by number, with the pages next to the current one, and both ends. */
  pagination: (options: {
    readonly label: string
    readonly page: number
    readonly count: number
    readonly onChange: (page: number) => Msg
    readonly previous: string
    readonly next: string
  }): Node<"block", Msg> => {
    const { count, page } = options
    const shown = Array.from({ length: count }, (_, index) => index + 1).filter(
      (n) => n === 1 || n === count || Math.abs(n - page) <= 1
    )
    const button = (to: number, content: View.Input<Msg>, label?: string) =>
      h.button
        .class(control.control, styles["page-item"])
        .attr("type", "button")
        .attr("aria-label", label)
        .attr("aria-current", label === undefined && to === page ? "page" : undefined)
        .disabled(to < 1 || to > count)
        .on("click", options.onChange(to))
        .children(content)
    return node(
      h.nav.attr("aria-label", options.label).children(
        h.ol.class(styles.pagination).children(
          h.li.children(button(page - 1, arrowOf(h, "left"), options.previous)),
          shown.flatMap((n, index) => [
            // A run of pages left out is said once, between the pages on either side of it.
            ...(index > 0 && n - (shown[index - 1] ?? n) > 1
              ? [h.li.class(styles.gap).attr("aria-hidden", "true").children("…")]
              : []),
            h.li.children(button(n, String(n)))
          ]),
          h.li.children(button(page + 1, arrowOf(h, "right"), options.next))
        )
      )
    )
  }
})

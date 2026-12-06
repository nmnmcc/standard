/**
 * `trail`: the way here from the top.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./trail.module.css"

export const trail = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Where one came from: the way here from the top, each step a link back,
   * the last one the page being read.
   */
  trail: (options: {
    readonly label: string
    readonly steps: ReadonlyArray<{ readonly label: string; readonly href: string }>
    readonly here: string
  }): Node<"block", Msg> =>
    node(
      h.nav.attr("aria-label", options.label).children(
        h.ol.class(styles.trail).children(
          options.steps.map((step) => h.li.children(h.a.attr("href", step.href).children(step.label))),
          h.li.children(h.span.attr("aria-current", "page").children(options.here))
        )
      )
    )
})

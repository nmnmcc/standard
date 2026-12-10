/**
 * `trail`: the way here from the top.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import text from "../../standard/text/text.module.css"
import { arrowOf } from "../arrow/arrow.ts"
import styles from "./trail.module.css"

export const trail = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Where you came from: the way here from the top, each step a link back,
   * the last one the page you are on.
   */
  trail: (options: {
    readonly label: string
    readonly steps: ReadonlyArray<{ readonly label: string; readonly href: string }>
    readonly here: string
  }): Node<"block", Msg> =>
    node(
      h.nav.attr("aria-label", options.label).children(
        h.ol.class(styles.trail, text["role-caption"]).children(
          options.steps.map((step, index) =>
            h.li.children(index > 0 && arrowOf(h, "right"), h.a.attr("href", step.href).children(step.label))
          ),
          h.li.children(
            options.steps.length > 0 && arrowOf(h, "right"),
            h.span.attr("aria-current", "page").children(options.here)
          )
        )
      )
    )
})

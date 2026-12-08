/**
 * `radial`: how far along one thing is, as a ring.
 *
 * @since 0.6.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import text from "../../standard/text/text.module.css"
import { line } from "../control/control.ts"
import styles from "./radial.module.css"

export const radial = <Msg>(h: Html.H<Msg>) => ({
  /**
   * How far along one thing is, from 0 to 1: a `progress` bent into a
   * ring, for a value that is read at a glance beside others, such as how
   * much of a deposit is saved. It has one value and no more: rings inside
   * rings cannot be read against one another. The ring starts at twelve
   * o'clock and goes clockwise, and the value is written beside it, in
   * words a screen reader reads too (`text`; with none, the per cent).
   * With a colour, the part that is done is in it.
   */
  radial: (options: {
    readonly label: string
    readonly value: number
    readonly text?: string
    readonly colour?: Colour
  }): Node<"block", Msg> => {
    const value = Math.min(1, Math.max(0, options.value))
    const said = options.text ?? `${Math.round(value * 100)}%`
    return node(
      h.div
        .class(styles.radial, line(options.colour))
        .attr("role", "progressbar")
        .attr("aria-label", options.label)
        .attr("aria-valuemin", "0")
        .attr("aria-valuemax", "100")
        .attr("aria-valuenow", String(Math.round(value * 100)))
        .attr("aria-valuetext", said)
        .children(
          h.svg
            .class(styles["radial-ring"])
            .attrs({ viewBox: "0 0 100 100", "aria-hidden": "true" })
            .children(
              // The ring is eight units across, drawn on a square of 100: one unit of the page is 12.5 of the square, and the ring is one unit thick, as a progress bar is.
              h.circle.class(styles["radial-track"]).attrs({ cx: "50", cy: "50", r: "43.75", "stroke-width": "12.5" }),
              h.circle.class(styles["radial-done"]).attrs({
                cx: "50",
                cy: "50",
                r: "43.75",
                "stroke-width": "12.5",
                pathLength: "100",
                transform: "rotate(-90 50 50)",
                "stroke-dasharray": `${Math.round(value * 1000) / 10} 100`
              })
            ),
          h.span
            .class(styles["radial-text"])
            .attr("aria-hidden", "true")
            .children(
              h.span.class(text["role-heading"], styles["radial-value"]).children(said),
              h.span.class(text["role-caption"]).children(options.label)
            )
        )
    )
  }
})

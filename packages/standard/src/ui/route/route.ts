/**
 * `route`: the steps of something with an order, and the one it has reached.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import { line } from "../control/control.ts"
import styles from "./route.module.css"

export const route = <Msg>(h: Html.H<Msg>) => ({
  /**
   * The steps of something with an order, and the one it has reached: the
   * steps of a task, the stages of an order, the events of a day.
   * With `onSelect` each step can be pressed.
   */
  route: (options: {
    readonly label: string
    readonly stops: ReadonlyArray<{ readonly name: string; readonly note?: string }>
    readonly at?: number
    readonly onSelect?: (index: number) => Msg
    readonly colour?: Colour
    readonly axis?: "vertical" | "horizontal"
  }): Node<"block", Msg> => {
    const { at, onSelect } = options
    return node(
      h.ol
        .class(styles.route, line(options.colour), options.axis === "horizontal" && styles["axis-horizontal"])
        .attr("aria-label", options.label)
        .children(
          options.stops.map((stop, index) => {
            const body = [
              h.span.children(stop.name),
              stop.note !== undefined && h.span.class(styles["stop-note"], text["role-caption"]).children(stop.note)
            ]
            return h.li
              .class(
                styles.stop,
                at !== undefined && index < at && styles["state-passed"],
                index === at && styles["state-current"]
              )
              .attr("aria-current", index === at ? "step" : undefined)
              .children(
                onSelect === undefined
                  ? h.div.class(styles["stop-body"]).children(body)
                  : h.button
                      .class(control.control, styles["stop-body"])
                      .attr("type", "button")
                      .on("click", onSelect(index))
                      .children(body)
              )
          })
        )
    )
  }
})

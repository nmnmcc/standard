/**
 * `slider`: a number picked along a track.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import styles from "./slider.module.css"

export const slider = <Msg>(h: Html.H<Msg>) => ({
  /** A number picked along a track, by dragging, by the arrow keys, or by a press on the track. */
  slider: (options: {
    readonly name: string
    readonly label: string
    readonly value: number
    readonly min: number
    readonly max: number
    readonly step?: number
    readonly onInput: (value: number) => Msg
    /** The value as it is shown beside the label. */
    readonly shown?: string
    readonly disabled?: boolean
  }): Node<"block", Msg> => {
    const id = h.id(`s-ui-${options.name}`)
    return node(
      h.div.class(control.field).children(
        h.div
          .class(styles["slider-head"])
          .children(
            h.label.class(text["role-label"]).attr("for", id).children(options.label),
            h.span.children(options.shown ?? String(options.value))
          ),
        h.input
          .class(styles.slider)
          .attr("id", id)
          .attr("name", options.name)
          .attr("type", "range")
          .attr("min", String(options.min))
          .attr("max", String(options.max))
          .attr("step", String(options.step ?? 1))
          .disabled(options.disabled === true)
          .value(String(options.value))
          .on("input", ({ value }) => options.onInput(Number(value)))
      )
    )
  }
})

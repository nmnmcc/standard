/**
 * `progress`: how far along something is.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import { line } from "../control/control.ts"
import control from "../control/control.module.css"
import styles from "./progress.module.css"

export const progress = <Msg>(h: Html.H<Msg>) => ({
  /** How far along something is, from 0 to 1. With no value, it is not yet known how far. With a colour, the part that is done is in it. */
  progress: (options: {
    readonly label: string
    readonly value?: number
    readonly colour?: Colour
  }): Node<"block", Msg> =>
    node(
      h.progress
        .class(styles.progress, line(options.colour), options.value === undefined && control.running)
        .attr("aria-label", options.label)
        .attr("max", "1")
        .attr("value", options.value === undefined ? undefined : String(Math.min(1, Math.max(0, options.value))))
    )
})

/**
 * `progress`: how far along something is.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./progress.module.css"

export const progress = <Msg>(h: Html.H<Msg>) => ({
  /** How far along something is, from 0 to 1. With no value, it is not yet known how far. */
  progress: (options: { readonly label: string; readonly value?: number }): Node<"block", Msg> =>
    node(
      h.progress
        .class(styles.progress)
        .attr("aria-label", options.label)
        .attr("max", "1")
        .attr("value", options.value === undefined ? undefined : String(Math.min(1, Math.max(0, options.value))))
    )
})

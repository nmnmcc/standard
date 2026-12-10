/**
 * `skeleton`: where content will be, while it loads.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import control from "../control/control.module.css"
import styles from "./skeleton.module.css"

export const skeleton = <Msg>(h: Html.H<Msg>) => ({
  /** Where content will be, while it loads. */
  skeleton: (options: { readonly label: string; readonly lines?: 1 | 2 | 3 | 4 }): Node<"block", Msg> =>
    node(
      h.div
        .class(styles.skeleton)
        .attr("role", "status")
        .attr("aria-label", options.label)
        .children(Array.from({ length: options.lines ?? 3 }, () => h.span.class(control.running)))
    )
})

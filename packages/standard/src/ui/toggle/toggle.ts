/**
 * `toggle`: something that is on or off.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import control from "../control/control.module.css"
import styles from "./toggle.module.css"

export const toggle = <Msg>(h: Html.H<Msg>) => ({
  /** Something that is on or off, and takes effect at once. */
  toggle: (options: {
    readonly label: string
    readonly on: boolean
    readonly onChange: (on: boolean) => Msg
    readonly disabled?: boolean
  }): Node<"block", Msg> =>
    node(
      h.button
        .class(control.control, styles.toggle)
        .attr("type", "button")
        .attr("role", "switch")
        .attr("aria-checked", options.on ? "true" : "false")
        .disabled(options.disabled === true)
        .on("click", options.onChange(!options.on))
        .children(h.span.class(styles.track).attr("aria-hidden", "true"), h.span.children(options.label))
    )
})

/**
 * `check`: something that is agreed to or not.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import control from "../control/control.module.css"
import styles from "./check.module.css"

export const check = <Msg>(h: Html.H<Msg>) => ({
  /** Something that is agreed to or not, as part of a form. */
  check: (options: {
    readonly name: string
    readonly label: string
    readonly checked: boolean
    readonly onChange: (checked: boolean) => Msg
    readonly disabled?: boolean
  }): Node<"block", Msg> =>
    node(
      h.label.class(control.control, styles.check).children(
        h.input
          .class(control.native)
          .attr("type", "checkbox")
          .attr("name", options.name)
          .checked(options.checked)
          .disabled(options.disabled === true)
          .on("change", options.onChange(!options.checked)),
        h.span.class(styles.box).attr("aria-hidden", "true"),
        h.span.children(options.label)
      )
    )
})

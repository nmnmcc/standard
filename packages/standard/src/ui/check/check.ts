/**
 * `check`: something you agree to or not.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import control from "../control/control.module.css"
import styles from "./check.module.css"

export const check = <Msg>(h: Html.H<Msg>) => ({
  /** Something you agree to or not, as part of a form. */
  check: (options: {
    readonly name: string
    readonly label: string
    readonly checked: boolean
    readonly onChange: (checked: boolean) => Msg
    /** What is wrong with it as it stands, such as a consent that has to be given. */
    readonly error?: string | null
    readonly disabled?: boolean
  }): Node<"block", Msg> => {
    const error =
      options.error === undefined || options.error === null || options.error === "" ? undefined : options.error
    const id = h.id(`s-ui-check-${options.name}-error`)
    const check = h.label.class(control.control, styles.check).children(
      h.input
        .class(control.native)
        .attr("type", "checkbox")
        .attr("name", options.name)
        .attr("aria-invalid", error === undefined ? undefined : "true")
        .attr("aria-describedby", error === undefined ? undefined : id)
        .checked(options.checked)
        .disabled(options.disabled === true)
        .on("change", options.onChange(!options.checked)),
      h.span.class(styles.box).attr("aria-hidden", "true"),
      h.span.children(options.label)
    )
    return node(
      error === undefined
        ? check
        : h.div
            .class(styles["check-field"])
            .children(check, h.p.class(styles["check-error"]).attr("id", id).attr("role", "alert").children(error))
    )
  }
})

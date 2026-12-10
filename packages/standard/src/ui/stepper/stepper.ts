/**
 * `stepper`: a small whole number, set one step at a time.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { iconOf } from "../../standard/icon/icon.ts"
import control from "../control/control.module.css"
import styles from "./stepper.module.css"

export const stepper = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A small number between two buttons: one takes a step off it, the other
   * adds one. For how many of a thing. A number picked from a wide range
   * is a `slider`'s.
   */
  stepper: (options: {
    /** What is counted. It is not shown: the number stands beside the thing it counts. */
    readonly label: string
    readonly value: number
    /** The least it can be. 0 by default. */
    readonly min?: number
    /** The most it can be. No limit by default. */
    readonly max?: number
    readonly step?: number
    readonly onChange: (value: number) => Msg
    /** The names of the two buttons, such as “One less” and “One more”. */
    readonly less: string
    readonly more: string
    /** The value as it is shown between the buttons. */
    readonly shown?: string
    readonly disabled?: boolean
  }): Node<"block", Msg> => {
    const step = options.step ?? 1
    const min = options.min ?? 0
    const max = options.max ?? Infinity
    const button = (to: number, icon: "remove" | "add", label: string) =>
      h.button
        .class(control.control, styles.step)
        .attr("type", "button")
        .attr("aria-label", label)
        .disabled(options.disabled === true || to < min || to > max)
        .on("click", options.onChange(to))
        .children(iconOf(h, icon, undefined, "alone"))
    return node(
      h.div
        .class(styles.stepper)
        .attr("role", "group")
        .attr("aria-label", options.label)
        .children(
          button(options.value - step, "remove", options.less),
          // Said when it changes: the press that changed it was on a button that says nothing new.
          h.output
            .class(styles["stepper-value"])
            .attr("aria-live", "polite")
            .children(options.shown ?? String(options.value)),
          button(options.value + step, "add", options.more)
        )
    )
  }
})

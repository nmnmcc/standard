/**
 * `button`: the simplest thing to press.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { type Icon, leading } from "../icon/icon.ts"
import styles from "./button.module.css"

/** The classes of a button, for an element that looks like one and does something else, such as opening a menu. */
export const look = (kind: "primary" | "secondary"): string =>
  kind === "secondary" ? `${styles.button} ${styles["kind-secondary"]}` : styles.button

export const button = <Msg>(h: Html.H<Msg>) => ({
  /** A button. With an `icon`, a pictogram before its label, never in place of it. */
  button: (
    options: {
      readonly onClick?: Msg
      readonly kind?: "primary" | "secondary"
      readonly type?: "button" | "submit"
      readonly disabled?: boolean
      readonly icon?: Icon
    },
    label: string
  ): Node<"block", Msg> => {
    const button = h.button
      .class(styles.button, options.kind === "secondary" && styles["kind-secondary"])
      .attr("type", options.type ?? "button")
      .disabled(options.disabled === true)
    return node(
      (options.onClick === undefined ? button : button.on("click", options.onClick)).children(
        leading(h, options.icon),
        label
      )
    )
  }
})

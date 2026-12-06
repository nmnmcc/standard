/**
 * `menu`: a few things to do, behind one button.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import control from "../control/control.module.css"
import { type Icon, leading } from "../../standard/icon/icon.ts"
import styles from "./menu.module.css"
import { anchored } from "../popover/popover.ts"

export const menu = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A few things to do, behind one button. It opens against the button,
   * closes on Escape, on a press anywhere else and on a choice, and gives
   * the focus back.
   */
  menu: (options: {
    readonly name: string
    readonly label: string
    readonly items: ReadonlyArray<{
      readonly label: string
      readonly onPress: Msg
      readonly icon?: Icon
      readonly disabled?: boolean
    }>
  }): Node<"block", Msg> => {
    const id = h.id(`s-ui-popover-${options.name}`)
    return node(
      anchored(
        h,
        { name: options.name, label: options.label, role: "menu" },
        options.items.map((item) =>
          h.button
            .class(control.control, styles["menu-item"])
            .attr("type", "button")
            .attr("role", "menuitem")
            .attr("popovertarget", id)
            .attr("popovertargetaction", "hide")
            .disabled(item.disabled === true)
            .on("click", item.onPress)
            .children(leading(h, item.icon), item.label)
        )
      ).content
    )
  }
})

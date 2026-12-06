/**
 * `dialog`: a question that needs an answer before anything else.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, type Kind, node, type Node } from "../../Node.ts"
import { type Icon, leading } from "../../standard/icon/icon.ts"
import control from "../control/control.module.css"
import { modal } from "../modal/modal.ts"
import styles from "./dialog.module.css"

export const dialog = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A question that needs an answer before anything else. With `alert` a
   * press outside it doesn't dismiss it: only Escape and its buttons do.
   *
   * With `actions` the answers are two large buttons across its bottom, edge
   * to edge and touching: the one that goes on, at the end, a block of the
   * colour the dialog's text is in; and before it the one that doesn't.
   * With only one, it keeps its half, at the end.
   */
  dialog: <R = never>(
    options: {
      readonly open: boolean
      readonly title: string
      readonly close: { readonly label: string; readonly onPress: Msg }
      readonly alert?: boolean
      readonly actions?: {
        /** What goes on: at the end, and the heavier of the two. */
        readonly primary: { readonly label: string; readonly onPress: Msg; readonly icon?: Icon; readonly disabled?: boolean }
        /** What doesn't: before it. */
        readonly secondary?: { readonly label: string; readonly onPress: Msg; readonly icon?: Icon; readonly disabled?: boolean }
      }
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const { actions } = options
    return node(
      modal(
        h,
        "dialog",
        [styles.dialog],
        options,
        children,
        actions !== undefined && h.div.class(styles["dialog-actions"]).children(
          actions.secondary !== undefined && h.button
            .class(control.control, styles["dialog-action"])
            .attr("type", "button")
            .disabled(actions.secondary.disabled === true)
            .on("click", actions.secondary.onPress)
            .children(leading(h, actions.secondary.icon), actions.secondary.label),
          h.button
            .class(control.control, styles["dialog-action"], styles["dialog-primary"])
            .attr("type", "button")
            .disabled(actions.primary.disabled === true)
            .on("click", actions.primary.onPress)
            .children(leading(h, actions.primary.icon), actions.primary.label)
        )
      )
    )
  }
})

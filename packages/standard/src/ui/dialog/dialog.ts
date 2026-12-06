/**
 * `dialog`: a question that needs an answer before anything else.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, type Kind, node, type Node } from "../../Node.ts"
import { type Actions, actions } from "../control/control.ts"
import { modal } from "../modal/modal.ts"
import styles from "./dialog.module.css"

export const dialog = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A question that needs an answer before anything else. With `alert` a
   * press outside it doesn't dismiss it: only Escape and its buttons do.
   *
   * With `actions` the answers are large buttons across its bottom, edge to
   * edge and touching: the one that goes on, `primary` and last, a block of
   * the colour the dialog's text is in; and before it the one that doesn't.
   * There are two at most, and one alone fills the bottom.
   */
  dialog: <R = never>(
    options: {
      readonly open: boolean
      readonly title: string
      readonly close: { readonly label: string; readonly onPress: Msg }
      readonly alert?: boolean
      readonly actions?: Actions<Msg>
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const list = options.actions ?? []
    return node(
      modal(
        h,
        "dialog",
        [styles.dialog],
        options,
        children,
        list.length > 0 && actions(h, styles["dialog-actions"], list)
      )
    )
  }
})

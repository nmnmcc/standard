/**
 * `dialog`: a task, some detail, or a question, at the side of the window.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, type Kind, node, type Node } from "../../Node.ts"
import { type Actions, actions } from "../control/control.ts"
import { tone } from "../../standard/tokens/classes.ts"
import { modal } from "../modal/modal.ts"
import styles from "./dialog.module.css"

export const dialog = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A task, some detail, or a question, at the side of the window, in
   * front of the page, from the top of the window to its bottom: it is
   * over a bar along the top, but never over the navigator's tabs or its
   * column at the side. It moves in from the edge of the window and out
   * the same way; the page stays where it is, under a veil of half its
   * own ground, so it is paler in the light scheme and darker in the dark
   * scheme, and the dialog is what stands out. It is at the end of the
   * page, or with `side: "start"` at its start. On a narrow screen it
   * fills the window from its top down to the navigator's tabs, and its
   * button is at its top, beside its title, as on a wide one.
   *
   * It keeps the focus inside, gives it back when it closes, and asks to
   * close on Escape, on a press outside it, and by its button. The Model
   * decides: it is open while `open` is true. With `alert` it is a
   * question that needs an answer before anything else: a press outside
   * it doesn't dismiss it, only Escape and its buttons do.
   *
   * With `actions`, what ends the task or answers the question is across
   * its bottom, edge to edge and touching, and in view whatever it is
   * scrolled to: the one that goes on, `primary` and last, and before it
   * the one that doesn't. There are two at most, and one alone fills the
   * bottom.
   */
  dialog: <R = never>(
    options: {
      readonly open: boolean
      readonly title: string
      readonly close: { readonly label: string; readonly onPress: Msg }
      readonly side?: "start" | "end"
      readonly alert?: boolean
      readonly actions?: Actions<Msg>
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const list = options.actions ?? []
    return node(
      modal(
        h,
        [styles.dialog, tone("paper"), options.side === "start" && styles["side-start"]],
        options,
        children,
        list.length > 0 && actions(h, styles["dialog-actions"], list)
      )
    )
  }
})

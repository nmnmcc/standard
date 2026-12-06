/**
 * `sheet`: a task or some detail, at the side of the window.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, type Kind, node, type Node } from "../../Node.ts"
import { type Actions, actions } from "../control/control.ts"
import { modal } from "../modal/modal.ts"
import styles from "./sheet.module.css"

export const sheet = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A task, some detail, or the app's navigation, at the side of the
   * window. It comes in front of the page, and the page turns away from
   * it on the navigator, as a door turns on its post, and back again when
   * it closes. A page with no navigator slides out by exactly as much as
   * the sheet slides in. It is at the end of the page, or with
   * `side: "start"` at its start. On a narrow screen it comes down out of
   * the navigator's top bar and
   * fills the window down to its tabs, and its button is across the
   * bottom, always in view. It keeps the focus inside, gives it back when it
   * closes, and asks to close on Escape, on a press outside it, and by its
   * button. The Model decides: it is open while `open` is true. With
   * `actions`, what ends the task is across its bottom, edge to edge, as the
   * answers of a `dialog` are, and in view whatever it is scrolled to.
   */
  sheet: <R = never>(
    options: {
      readonly open: boolean
      readonly title: string
      readonly close: { readonly label: string; readonly onPress: Msg }
      readonly side?: "start" | "end"
      readonly actions?: Actions<Msg>
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      modal(
        h,
        "sheet",
        [styles.sheet, options.side === "start" && styles["side-start"]],
        options,
        children,
        (options.actions ?? []).length > 0 && actions(h, styles["sheet-actions"], options.actions ?? [])
      )
    )
})

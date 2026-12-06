/**
 * `sheet`: the place next to the page.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, type Kind, node, type Node } from "../../Node.ts"
import { modal } from "../modal/modal.ts"
import styles from "./sheet.module.css"

export const sheet = <Msg>(h: Html.H<Msg>) => ({
  /**
   * The place next to the page: a task, some detail, or the app's
   * navigation. It isn't a layer over the page. The window moves over to
   * it, so the page slides away by exactly as much as the sheet slides in,
   * and back again on closing; nothing is dimmed. It lies at the end of
   * the page, or with `side: "start"` at its beginning, and below it on a
   * narrow screen. It keeps the focus inside, hands it back on closing,
   * and asks to close on Escape, on a press beside it, and by its own
   * button. The Model decides: it is open while `open` is true.
   */
  sheet: <R = never>(
    options: {
      readonly open: boolean
      readonly title: string
      readonly close: { readonly label: string; readonly onPress: Msg }
      readonly side?: "start" | "end"
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => node(modal(h, "sheet", [styles.sheet, options.side === "start" && styles["side-start"]], options, children))
})

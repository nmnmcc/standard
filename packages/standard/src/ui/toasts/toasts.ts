/**
 * `toasts`: what just happened, said at the bottom of the window.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, node, type Node } from "../../Node.ts"
import styles from "./toasts.module.css"

export const toasts = <Msg>(h: Html.H<Msg>) => ({
  /**
   * What just happened, said at the bottom of the window. Its children
   * are `s.notice`s the Model holds. Make it the last child of the page.
   */
  toasts: <R = never>(
    options: { readonly label: string },
    ...children: ReadonlyArray<Child<"block", Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.div
        .class(styles.toasts)
        .attr("role", "region")
        .attr("aria-label", options.label)
        .children(h.div.class(styles["toasts-list"]).children(inner(children)))
    )
})

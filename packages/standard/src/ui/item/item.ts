/**
 * `item`: one thing in a list, and what can be done to it.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { type Actions, actions } from "../control/control.ts"
import styles from "./item.module.css"

export const item = <Msg>(h: Html.H<Msg>) => ({
  /**
   * One thing in a ruled `list`, and what can be done to it. The actions are
   * large buttons at the end of its row, as high as the row and out to its
   * edge, as the answers of a `dialog` are across its bottom; where the page
   * is narrow they are across the row's foot. They are part of the row's
   * block, so there is no doubt which thing they act on.
   */
  item: <R = never>(
    options: { readonly actions?: Actions<Msg> },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const list = options.actions ?? []
    return node(
      h.div
        .class(styles.item)
        .children(
          h.div.class(styles["item-body"]).children(inner(children)),
          list.length > 0 && actions(h, styles["item-actions"], list)
        )
    )
  }
})

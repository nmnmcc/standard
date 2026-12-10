/**
 * `notice`: something a person should know before going on.
 *
 * @since 0.4.0
 */
import { Schema } from "effect"
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { type Icon, leading } from "../../standard/icon/icon.ts"
import { accent, tone } from "../../standard/tokens/classes.ts"
import { type Actions, actions } from "../control/control.ts"
import styles from "./notice.module.css"

/** How urgent a notice is. */
export const Level = Schema.Literals(["info", "caution"])
export type Level = typeof Level.Type

export const notice = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Something a person should know before going on. Its pictogram says
   * how urgent it is, together with the words: `info`, or `warning` for a
   * caution, unless another is given. With `dismiss` it can be dismissed:
   * the button is at its end, as high as the notice. With `actions`, what
   * can be done about it is across its foot, edge to edge, as the answers
   * of a `dialog` are. One of a list that changes, as a toast is, has a
   * `key`: what tells it from the others, such as its id. Then the one
   * that is taken away is the one that goes, and not the last of the list
   * with the others written over.
   */
  notice: <R = never>(
    options: {
      readonly title: string
      /** What tells it from the others of a list that changes: an id. */
      readonly key?: string | number
      readonly level?: Level
      readonly icon?: Icon
      readonly dismiss?: { readonly label: string; readonly onPress: Msg }
      readonly actions?: Actions<Msg>
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      (options.key === undefined ? h.div : h.div.key(String(options.key)))
        .class(
          styles.notice,
          styles[`level-${options.level ?? "info"}`],
          // A caution is the yellow and black of a warning sign, whatever the page's accent: the yellow, as a block.
          ...(options.level === "caution" ? [accent("yellow"), tone("accent")] : [tone("paper")])
        )
        .attr("role", options.level === "caution" ? "alert" : "status")
        .children(
          h.div
            .class(styles["notice-body"])
            .children(
              h.p
                .class(styles["notice-title"])
                .children(
                  leading(h, options.icon ?? (options.level === "caution" ? "warning" : "info")),
                  options.title
                ),
              inner(children)
            ),
          options.dismiss !== undefined &&
            actions(h, styles["notice-dismiss"], [{ icon: "close", ...options.dismiss }]),
          (options.actions ?? []).length > 0 && actions(h, styles["notice-actions"], options.actions ?? [])
        )
    )
})

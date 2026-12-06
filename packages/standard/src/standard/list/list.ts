/**
 * `list`: items one under the other.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import styles from "./list.module.css"

export const list = <Msg>(h: Html.H<Msg>) => ({
  /** A list. Each child is an item, and a hole is no item. */
  list: <R = never>(
    options: { readonly marker?: "dash" | "number" | "none"; readonly ruled?: boolean },
    ...items: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h[options.marker === "number" ? "ol" : "ul"]
        .class(
          styles.list,
          options.marker === "number" && styles["marker-number"],
          options.marker === "none" && styles["marker-none"],
          options.ruled === true && styles.ruled
        )
        .children(
          inner(items).flatMap((item) => item === false || item === null || item === undefined ? [] : [h.li.children(item)])
        )
    )
})

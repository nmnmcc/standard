/**
 * `list`: items one under the other.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import text from "../text/text.module.css"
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
          inner(items).flatMap((item) =>
            item === false || item === null || item === undefined ? [] : [h.li.children(item)]
          )
        )
    ),

  /**
   * Facts about one thing: each a name and what it is, such as the number of
   * an account or the date of a payment. The names are set small above their
   * values, or beside them with `beside`.
   */
  facts: <R = never>(
    options: { readonly beside?: boolean },
    ...items: ReadonlyArray<
      { readonly name: string; readonly value: Child<"inline", Msg, R> } | false | null | undefined
    >
  ): Node<"block", Msg, R> =>
    node(
      h.dl
        .class(styles.facts, options.beside === true && styles.beside)
        .children(
          items.flatMap((item) =>
            item === false || item === null || item === undefined
              ? []
              : [h.div.children(h.dt.class(text["role-label"]).children(item.name), h.dd.children(inner([item.value])))]
          )
        )
    )
})

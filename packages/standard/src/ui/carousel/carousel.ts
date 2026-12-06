/**
 * `carousel`: several things of a kind, one after another.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, node, type Node } from "../../Node.ts"
import styles from "./carousel.module.css"

export const carousel = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Several things of a kind, one after another: swiped under a finger,
   * scrolled by the arrow keys or a wheel, and stopping on each one.
   */
  carousel: <R = never>(
    options: { readonly label: string },
    ...items: ReadonlyArray<Child<"block", Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.ul
        .class(styles.carousel)
        .attr("aria-label", options.label)
        .attr("tabindex", "0")
        .children(
          inner(items).flatMap((item) =>
            item === false || item === null || item === undefined ? [] : [h.li.children(item)]
          )
        )
    )
})

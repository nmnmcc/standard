/**
 * `disclosure`: more, on request.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { arrowOf } from "../arrow/arrow.ts"
import control from "../control/control.module.css"
import styles from "./disclosure.module.css"

export const disclosure = <Msg>(h: Html.H<Msg>) => ({
  /**
   * More, on request: a heading that opens what is under it. Disclosures
   * with the same `name` are an accordion, where opening one closes the
   * others.
   */
  disclosure: <R = never>(
    options: { readonly title: string; readonly name?: string; readonly open?: boolean },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.details
        .class(styles.disclosure)
        .attr("name", options.name)
        .attr("open", options.open === true ? "" : undefined)
        .children(
          h.summary.class(control.control, styles.summary).children(h.span.children(options.title), arrowOf(h, "down")),
          h.div.class(styles["disclosure-body"]).children(inner(children))
        )
    )
})

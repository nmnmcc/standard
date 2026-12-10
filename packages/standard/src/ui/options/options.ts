/**
 * `options`: which of several values, as a list down the page.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import { type Counted, radios } from "../control/control.ts"
import styles from "./options.module.css"

export const options = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Which of several values, as a list down the page. The arrow keys move
   * between them. An item may give a `count` at the end of its row.
   */
  options: <A extends string>(options: {
    readonly name: string
    readonly label: string
    readonly value: A
    readonly onChange: (value: A) => Msg
    readonly items: ReadonlyArray<Counted<A>>
  }): Node<"block", Msg> => {
    const id = h.id(`s-ui-${options.name}-label`)
    return node(
      h.div
        .class(control.field)
        .children(
          h.p.class(text["role-label"]).attr("id", id).children(options.label),
          radios(h, { group: styles.options, item: styles.option, count: styles["option-count"] }, options).attr(
            "aria-labelledby",
            id
          )
        )
    )
  }
})

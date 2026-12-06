/**
 * `options`: which of several values, as a list down the page.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import control from "../control/control.module.css"
import { type Item, radios } from "../control/control.ts"
import styles from "./options.module.css"

export const options = <Msg>(h: Html.H<Msg>) => ({
  /** Which of several values, as a list down the page. The arrow keys move between them. */
  options: <A extends string>(options: {
    readonly name: string
    readonly label: string
    readonly value: A
    readonly onChange: (value: A) => Msg
    readonly items: ReadonlyArray<Item<A>>
  }): Node<"block", Msg> => {
    const id = h.id(`s-ui-${options.name}-label`)
    return node(
      h.div
        .class(control.field)
        .children(
          h.p.class(control.legend).attr("id", id).children(options.label),
          radios(h, { group: styles.options, item: styles.option }, options).attr("aria-labelledby", id)
        )
    )
  }
})

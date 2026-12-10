/**
 * `choice`: which of a few values a setting has.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import { type Item, radios } from "../control/control.ts"
import styles from "./choice.module.css"

export const choice = <Msg>(h: Html.H<Msg>) => ({
  /** Which of a few values a setting has, under a label. The arrow keys move between them. */
  choice: <A extends string>(options: {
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
          h.p.class(text["role-label"]).attr("id", id).children(options.label),
          radios(h, { group: styles.choice, item: styles.segment }, options).attr("aria-labelledby", id)
        )
    )
  }
})

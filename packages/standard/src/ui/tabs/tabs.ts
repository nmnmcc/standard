/**
 * `tabs`: which of several views is shown.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { type Item, radios } from "../control/control.ts"
import styles from "./tabs.module.css"

export const tabs = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Which of several views is shown. The arrow keys move between them, and
   * the row scrolls under a finger when it doesn't fit.
   */
  tabs: <A extends string>(options: {
    readonly name: string
    readonly label: string
    readonly value: A
    readonly onChange: (value: A) => Msg
    readonly items: ReadonlyArray<Item<A>>
  }): Node<"block", Msg> =>
    node(radios(h, { group: styles.tabs, item: styles.tab }, options).attr("aria-label", options.label))
})

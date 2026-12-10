/**
 * `tabs`: which of several views is shown.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { type Icon, leading } from "../../standard/icon/icon.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import { type Item, radios, swept } from "../control/control.ts"
import styles from "./tabs.module.css"

/** A tab that is a link: a page of its own, under the same place of the navigator. */
export interface Place {
  readonly label: string
  readonly href: string
  /** A pictogram before the label. */
  readonly icon?: Icon
  /** True for the page you are on. */
  readonly current?: boolean
}

export const tabs = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Which of several views is shown. The arrow keys move between them, and
   * the row scrolls under a finger when it doesn't fit. One block marks
   * the view shown, and goes from the one you left to the one you chose.
   *
   * With `value` and `onChange` the views are of one page, and the Model
   * keeps which is shown. With an `href` on every item, each view is a
   * page of its own, and the tabs are links: this is how the pages under
   * one place of the `navigator` are reached. Put them at the top of each
   * of those pages.
   */
  tabs: <A extends string>(
    options:
      | {
          readonly name: string
          readonly label: string
          readonly value: A
          readonly onChange: (value: A) => Msg
          readonly items: ReadonlyArray<Item<A>>
        }
      | {
          readonly label: string
          readonly items: ReadonlyArray<Place>
          readonly name?: never
          readonly value?: never
          readonly onChange?: never
        }
  ): Node<"block", Msg> =>
    options.name === undefined
      ? node(
          h.nav
            .class(styles.tabs)
            .attr("aria-label", options.label)
            .children(
              swept(
                h,
                styles["tab-row"],
                options.items.find((item) => item.current === true)?.href ?? "",
                options.items.map((item) =>
                  h.a
                    .class(control.control, styles.tab, text["role-heading"])
                    .attr("href", item.href)
                    .attr("aria-current", item.current === true ? "page" : undefined)
                    .children(h.span.children(leading(h, item.icon), item.label))
                ),
                options.items.map((item) =>
                  h.div
                    .class(control.control, styles.tab, text["role-heading"])
                    .children(h.span.children(leading(h, item.icon), item.label))
                )
              )
            )
        )
      : node(
          radios(
            h,
            { group: styles.tabs, item: `${styles.tab} ${text["role-heading"]}`, row: styles["tab-row"] },
            options
          ).attr("aria-label", options.label)
        )
})

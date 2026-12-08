/**
 * `pagination`: which page of several, by number.
 *
 * @since 0.4.0
 */
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { arrowOf } from "../arrow/arrow.ts"
import control from "../control/control.module.css"
import styles from "./pagination.module.css"

/**
 * Where a page number goes: a message to the Model, or an address. One or
 * the other, never both.
 */
export type Goes<Msg> =
  | {
      /** What pressing a page sends. The page is a button. */
      readonly onChange: (page: number) => Msg
      readonly href?: never
    }
  | {
      /**
       * The address of a page. Every page is a link: a page of results has
       * an address of its own, it works with no script, and the back button
       * and the place the window was scrolled to are the browser's.
       */
      readonly href: (page: number) => string
      readonly onChange?: never
    }

export const pagination = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Which page of several, by number, with the pages next to the current
   * one, and both ends. With `href`, every page is a link.
   */
  pagination: (
    options: {
      readonly label: string
      readonly page: number
      readonly count: number
      readonly previous: string
      readonly next: string
    } & Goes<Msg>
  ): Node<"block", Msg> => {
    const { count, page } = options
    const shown = Array.from({ length: count }, (_, index) => index + 1).filter(
      (n) => n === 1 || n === count || Math.abs(n - page) <= 1
    )
    const button = (to: number, content: View.Input<Msg>, label?: string) => {
      const current = label === undefined && to === page ? "page" : undefined
      const nowhere = to < 1 || to > count
      // A page with an address is a link. An arrow with nowhere to go is a button that can't be pressed, either way.
      if (options.href !== undefined && !nowhere)
        return h.a
          .class(control.control, styles["page-item"])
          .attr("href", options.href(to))
          .attr("aria-label", label)
          .attr("aria-current", current)
          .children(content)
      const item = h.button
        .class(control.control, styles["page-item"])
        .attr("type", "button")
        .attr("aria-label", label)
        .attr("aria-current", current)
        .disabled(nowhere)
      return (options.onChange === undefined ? item : item.on("click", options.onChange(to))).children(content)
    }
    // In a narrow place there is no room for the pages next to the current one: the first, the current and the last are left, in one row.
    const kept = (n: number) => n === 1 || n === count || n === page
    /** If a run of pages is left out just before the page at an index of those shown. */
    const gapBefore = (index: number) => {
      const [before, n] = [shown[index - 1], shown[index]]
      return before !== undefined && n !== undefined && n - before > 1
    }
    const gap = (narrow: boolean) =>
      h.li
        .class(styles.gap, narrow && styles["gap-narrow"])
        .attr("aria-hidden", "true")
        .children("…")
    return node(
      h.nav
        .class(styles["page-frame"])
        .attr("aria-label", options.label)
        .children(
          h.ol.class(styles.pagination).children(
            h.li.children(button(page - 1, arrowOf(h, "left"), options.previous)),
            shown.flatMap((n, index) => {
              const before = shown[index - 1]
              // A run of pages left out is said once, between the pages on either side of it.
              const left = before !== undefined && n - before > 1
              // Where only a page next to the current one is left out of a narrow row, that is said there too, once.
              const narrow = !left && before !== undefined && kept(n) && !kept(before) && !gapBefore(index - 1)
              return [
                ...(left ? [gap(false)] : []),
                ...(narrow ? [gap(true)] : []),
                h.li.class(!kept(n) && styles["page-near"]).children(button(n, String(n)))
              ]
            }),
            h.li.children(button(page + 1, arrowOf(h, "right"), options.next))
          )
        )
    )
  }
})

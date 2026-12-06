/**
 * `flap`: a readout that rolls to a new value.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./flap.module.css"

/** The glyphs on the reel of a split-flap cell, in the order it rolls through them, each with its class. */
const reel = [
  ["\u00a0", styles["g-0"]],
  ["0", styles["g-1"]],
  ["1", styles["g-2"]],
  ["2", styles["g-3"]],
  ["3", styles["g-4"]],
  ["4", styles["g-5"]],
  ["5", styles["g-6"]],
  ["6", styles["g-7"]],
  ["7", styles["g-8"]],
  ["8", styles["g-9"]],
  ["9", styles["g-10"]],
  ["A", styles["g-11"]],
  ["B", styles["g-12"]],
  ["C", styles["g-13"]],
  ["D", styles["g-14"]],
  ["E", styles["g-15"]],
  ["F", styles["g-16"]],
  ["G", styles["g-17"]],
  ["H", styles["g-18"]],
  ["I", styles["g-19"]],
  ["J", styles["g-20"]],
  ["K", styles["g-21"]],
  ["L", styles["g-22"]],
  ["M", styles["g-23"]],
  ["N", styles["g-24"]],
  ["O", styles["g-25"]],
  ["P", styles["g-26"]],
  ["Q", styles["g-27"]],
  ["R", styles["g-28"]],
  ["S", styles["g-29"]],
  ["T", styles["g-30"]],
  ["U", styles["g-31"]],
  ["V", styles["g-32"]],
  ["W", styles["g-33"]],
  ["X", styles["g-34"]],
  ["Y", styles["g-35"]],
  ["Z", styles["g-36"]],
  ["/", styles["g-37"]],
  [":", styles["g-38"]],
  ["-", styles["g-39"]],
  [".", styles["g-40"]]
] as const

export const flap = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A readout of the kind a split-flap board gives: numbers and capital
   * letters that roll to a new value through every glyph between. For a
   * value that changes while it is watched, such as minutes, a count, or
   * where the window is. Keep the text the same length, so each cell keeps
   * its place. Anything not on the reel shows as a blank.
   */
  flap: (text: string): Node<"inline", Msg> =>
    node(
      h.span
        .class(styles.flap)
        .attr("role", "img")
        .attr("aria-label", text)
        .children(
          [...text.toUpperCase().replaceAll(" ", "\u00a0")].map((glyph) =>
            h.span
              .class(styles["flap-cell"], reel.find(([on]) => on === glyph)?.[1] ?? reel[0][1])
              .attr("aria-hidden", "true")
              .children(h.span.class(styles["flap-reel"]).children(reel.map(([on]) => h.span.children(on))))
          )
        )
    )
})

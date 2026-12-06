/**
 * `arrow`: the arrow of a direction sign.
 *
 * @since 0.4.0
 */
import { Schema } from "effect"
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./arrow.module.css"

/** The direction an arrow points in. */
export const Direction = Schema.Literals([
  "up",
  "up-right",
  "right",
  "down-right",
  "down",
  "down-left",
  "left",
  "up-left"
])
export type Direction = typeof Direction.Type

/** The arrow itself, for a component that has one in it. A screen reader reads it only when it has a label. */
export const arrowOf = <Msg>(h: Html.H<Msg>, direction: Direction, label?: string) =>
  h.span
    .class(styles.arrow, styles[`dir-${direction}`])
    .attr("role", label === undefined ? undefined : "img")
    .attr("aria-label", label)
    .attr("aria-hidden", label === undefined ? "true" : undefined)

export const arrow = <Msg>(h: Html.H<Msg>) => ({
  /** The arrow of a direction sign. A screen reader reads it only when it has a label. */
  arrow: (direction: Direction, label?: string): Node<"inline", Msg> => node(arrowOf(h, direction, label))
})

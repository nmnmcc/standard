/**
 * `radar`: one to three things, measured on the same few scales.
 *
 * @since 0.6.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import {
  around,
  colourOf,
  MoveTheShape,
  numbers,
  plain,
  type Points,
  scaleOf,
  type Series,
  seriesClass,
  short,
  type UpToThree
} from "../plot/plot.ts"
import styles from "./radar.module.css"

/** A point at a distance from the middle, on the axis of an index of so many, in the square of 100 by 100 the chart is drawn on. */
const pointAt = (index: number, count: number, distance: number): string => {
  const turn = (index / count) * 2 * Math.PI
  return `${short(50 + 50 * distance * Math.sin(turn))} ${short(50 - 50 * distance * Math.cos(turn))}`
}

/** A closed shape through a point on each axis. */
const shapeOf = (distances: ReadonlyArray<number>): string =>
  `${distances.map((distance, index) => `${index === 0 ? "M" : "L"}${pointAt(index, distances.length, distance)}`).join(" ")} Z`

export const radar = <Msg>(h: Html.H<Msg>) => ({
  /**
   * One to three things measured on the same few scales, such as homes on
   * light, space, quiet and price: an axis for each scale, out from the
   * middle, and for each thing a line through its value on every axis.
   *
   * The shape a radar draws hangs on the order of its axes: put them in
   * another order and the same values make another shape. So the order is
   * the caller's, given in `axes`, and nothing here changes it. There are
   * three series at most, and the type refuses a fourth: more lines than
   * that cross until none can be followed. The lines are not filled: flat
   * colours cannot be laid over one another. The name of each thing is
   * beside the line where it is furthest out, and the name of each axis
   * is beside its end.
   *
   * The numbers are under the chart as a table, behind a heading
   * (`numbers`) that opens it; with a radar, they are the surest way to
   * read it.
   */
  radar: (options: {
    readonly label: string
    readonly axes: Points
    readonly series: UpToThree<Series>
    readonly numbers: string
    readonly format?: (value: number) => string
    /** The value at the end of every axis. With none, a round number at least as large as the largest value. */
    readonly max?: number
  }): Node<"block", Msg> => {
    const series: ReadonlyArray<Series> = options.series
    const format = options.format ?? plain
    const count = Math.max(1, options.axes.names.length)
    const scale = scaleOf(options.max === undefined ? series.flatMap((one) => one.values) : [options.max], true)
    const max = options.max ?? scale.high
    const distance = (value: number) => (max === 0 ? 0 : Math.min(1, Math.max(0, value / max)))
    const colours = series.map((one, index) => colourOf(one.colour, index, series.length))
    const rings = scale.ticks.filter((tick) => tick > 0 && tick <= max)
    const value = (values: ReadonlyArray<number>, index: number) => {
      const v = values[index]
      return v === undefined ? "" : format(v)
    }
    return node(
      h.figure
        .class(styles.radar)
        .attr("aria-label", options.label)
        .children(
          h.div.class(styles["radar-chart"]).children(
            around(
              h,
              options.axes.names.map((name, index) => ({
                turn: index / count,
                classes: [],
                content: name
              }))
            ),
            h.svg
              .class(styles["radar-shape"])
              .attrs({ viewBox: "0 0 100 100", "aria-hidden": "true" })
              .children(
                // A rule round the middle at each value of the scale, and one out along each axis.
                rings.map((tick) =>
                  h.path.class(styles["radar-rule"]).attrs({
                    d: shapeOf(options.axes.names.map(() => distance(tick))),
                    "vector-effect": "non-scaling-stroke"
                  })
                ),
                options.axes.names.map((_, index) =>
                  h.path.class(styles["radar-rule"]).attrs({
                    d: `M50 50 L${pointAt(index, count, 1)}`,
                    "vector-effect": "non-scaling-stroke"
                  })
                ),
                series.map((one, index) => {
                  const d = shapeOf(options.axes.names.map((__, axis) => distance(one.values[axis] ?? 0)))
                  return h.path
                    .class(styles["radar-line"], ...seriesClass(colours[index]))
                    .attrs({ d, "vector-effect": "non-scaling-stroke" })
                    .onMount(MoveTheShape({ d }))
                })
              ),
            // The name of each thing, where its line is furthest out. It is set on the size of the chart, not drawn on its square, so its type keeps its size.
            h.svg
              .class(styles["radar-names"])
              .attr("aria-hidden", "true")
              .children(
                series.map((one, index) => {
                  const furthest = one.values.reduce(
                    (best, v, axis) => (v > (one.values[best] ?? -Infinity) ? axis : best),
                    0
                  )
                  const [x = "50", y = "50"] = pointAt(furthest, count, distance(one.values[furthest] ?? 0)).split(" ")
                  // It reads in towards the middle, so it is never over the names of the axes outside.
                  return h.svgText
                    .class(
                      styles["radar-name"],
                      Number(x) > 50.5 && styles["radar-name-end"],
                      ...seriesClass(colours[index])
                    )
                    .attrs({ x: `${x}%`, y: `${y}%` })
                    .children(one.name)
                })
              )
          ),
          numbers(
            h,
            options.numbers,
            [{ title: options.axes.title }, ...series.map((one) => ({ title: one.name, numeric: true }))],
            options.axes.names.map((name, axis) => [name, ...series.map((one) => value(one.values, axis))])
          )
        )
    )
  }
})

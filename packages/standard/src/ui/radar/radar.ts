/**
 * `radar`: one to three things, measured on the same few scales.
 *
 * @since 0.5.3
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import {
  colourOf,
  keys,
  MoveTheShape,
  numbers,
  plain,
  type Points,
  scaleOf,
  type Series,
  seriesClass,
  short,
  type UpToThree,
  widthOf
} from "../plot/plot.ts"
import plot from "../plot/plot.module.css"
import text from "../../standard/text/text.module.css"
import styles from "./radar.module.css"

/** A point at a distance from the middle, on the axis of an index of so many, in the square of 100 by 100 the chart is drawn on. */
const pointAt = (index: number, count: number, distance: number): string => {
  const turn = (index / count) * 2 * Math.PI
  return `${short(50 + 50 * distance * Math.sin(turn))} ${short(50 - 50 * distance * Math.cos(turn))}`
}

type Side = "top" | "end" | "bottom" | "start"

/** Which side of the chart an axis is on: the name of the one straight up or straight down is set on the middle, and the others start or end at their axis. */
const sideOf = (index: number, count: number): Side => {
  const turn = index / count
  return turn === 0 ? "top" : turn === 0.5 ? "bottom" : turn < 0.5 ? "end" : "start"
}

/** How wide the room for the names at a side of the chart may be, in rem. */
const steps = [0, 3, 4, 5, 6, 8] as const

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
   * colours cannot be laid over one another. The name of each axis is
   * just past its end, so name an axis in one short word. The things are
   * listed beside the chart, each with a square of the colour of its line.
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
    // The rules round the middle. The last is at the end of the axes, so the chart has an edge. A small whole `max` has a rule at each whole number; any other is cut into four.
    const cuts = Number.isInteger(max) && max >= 2 && max <= 6 ? max : 4
    const rings =
      options.max === undefined
        ? scale.ticks.filter((tick) => tick > 0 && tick <= max)
        : Array.from({ length: cuts }, (_, index) => (max * (index + 1)) / cuts)
    const value = (values: ReadonlyArray<number>, index: number) => {
      const v = values[index]
      return v === undefined ? "" : format(v)
    }
    const names = (side: Side) => options.axes.names.filter((_, index) => sideOf(index, count) === side)
    return node(
      h.figure
        .class(styles.radar)
        .attr("aria-label", options.label)
        .children(
          h.div.class(styles["radar-frame"]).children(
            h.div
              .class(
                styles["radar-chart"],
                styles[`radar-start-${widthOf(names("start"), steps) ?? 8}`],
                styles[`radar-end-${widthOf(names("end"), steps) ?? 8}`],
                names("bottom").length > 0 && styles["radar-foot"]
              )
              .children(
                h.svg
                  .class(styles["radar-shape"])
                  .attrs({ viewBox: "0 0 100 100", "aria-hidden": "true" })
                  .children(
                    // A rule round the middle at each value of the scale, and one out along each axis.
                    rings.map((tick) =>
                      h.path.class(plot["plot-rule"]).attrs({
                        d: shapeOf(options.axes.names.map(() => distance(tick))),
                        "vector-effect": "non-scaling-stroke"
                      })
                    ),
                    options.axes.names.map((_, index) =>
                      h.path.class(plot["plot-rule"]).attrs({
                        d: `M50 50 L${pointAt(index, count, 1)}`,
                        "vector-effect": "non-scaling-stroke"
                      })
                    ),
                    series.map((one, index) => {
                      const d = shapeOf(options.axes.names.map((__, axis) => distance(one.values[axis] ?? 0)))
                      return h.path
                        .class(plot["plot-line"], ...seriesClass(colours[index]))
                        .attrs({ d, "vector-effect": "non-scaling-stroke" })
                        .onMount(MoveTheShape({ d }))
                    })
                  ),
                // The name of each axis, just past its end. It is set on the size of the chart, not drawn on its square, so its type keeps its size.
                h.svg
                  .class(styles["radar-names"])
                  .attr("aria-hidden", "true")
                  .children(
                    options.axes.names.map((name, index) => {
                      const [x = "50", y = "50"] = pointAt(index, count, 1).split(" ")
                      return h.svgText
                        .class(styles["radar-name"], text["role-caption"], styles[`radar-name-${sideOf(index, count)}`])
                        .attrs({ x: `${x}%`, y: `${y}%` })
                        .children(name)
                    })
                  )
              ),
            // Beside the chart, the things measured: a square of the colour each line is drawn in, and its name.
            keys(
              h,
              series.map((one, index) => ({ name: one.name, colour: colours[index] })),
              true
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

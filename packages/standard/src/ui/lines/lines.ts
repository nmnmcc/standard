/**
 * `lines`: how values go from point to point, such as a price month by month.
 *
 * @since 0.6.0
 */
import type { Html } from "effect/ui/html"
import type { Node } from "../../Node.ts"
import {
  colourOf,
  frame,
  heightOf,
  MoveTheShape,
  percent,
  plain,
  type Points,
  scaleOf,
  type Series,
  seriesClass,
  short,
  type UpToEight
} from "../plot/plot.ts"
import plot from "../plot/plot.module.css"
import styles from "./lines.module.css"

export const lines = <Msg>(h: Html.H<Msg>) => ({
  /**
   * How values go from point to point: a line for each series, with its
   * name at its end. With `fill`, each series is an area of flat colour on
   * the one before it, so the top of the last is the sum of all: flat
   * colours cannot be laid over one another, so areas are only stacked.
   *
   * With `onSelect`, a press on the chart, or the arrow keys, chooses a
   * point, and the readout over the chart says the value of every series
   * there on split flaps; `at` is the point chosen, and the Model keeps
   * it. With `compact`, it is a line and nothing else, to be read at a
   * glance beside a number: one series, no axis, no names.
   *
   * The numbers are under the chart as a table, behind a heading
   * (`numbers`) that opens it.
   */
  lines: (
    options: {
      readonly label: string
      readonly points: Points
      readonly numbers: string
      readonly format?: (value: number) => string
      readonly fill?: boolean
      readonly at?: number
      readonly onSelect?: (index: number) => Msg
    } & (
      | { readonly series: UpToEight<Series>; readonly compact?: false }
      | { readonly series: readonly [Series]; readonly compact: true }
    )
  ): Node<"block", Msg> => {
    const series: ReadonlyArray<Series> = options.series
    const count = options.points.names.length
    const fill = options.fill === true
    const colours = series.map((one, index) => colourOf(one.colour, index, series.length))
    // Stacked, each area lies from the sum of those before it to that sum with its own value added.
    const bottoms = series.map((_, index) =>
      options.points.names.map((__, point) =>
        fill ? series.slice(0, index).reduce((sum, one) => sum + (one.values[point] ?? 0), 0) : 0
      )
    )
    const tops = series.map((one, index) =>
      options.points.names.map((_, point) => (bottoms[index]?.[point] ?? 0) + (one.values[point] ?? 0))
    )
    const scale = scaleOf(tops.flat(), fill)
    const x = (point: number) => (point / count) * 100
    const y = (value: number) => heightOf(scale, value)
    const last = count - 1
    const shown = options.onSelect === undefined ? undefined : Math.min(last, Math.max(0, options.at ?? last))
    const pathOf = (values: ReadonlyArray<number>) =>
      values.map((value, point) => `${point === 0 ? "M" : "L"}${short(x(point))} ${short(y(value))}`).join(" ")
    const areaOf = (top: ReadonlyArray<number>, bottom: ReadonlyArray<number>) =>
      `${pathOf(top)} ${[...bottom]
        .map((value, point) => `L${short(x(point))} ${short(y(value))}`)
        .reverse()
        .join(" ")} Z`
    const marks = h.svg
      .class(styles["lines-marks"])
      .attr("aria-hidden", "true")
      .children(
        // The lines are drawn on a square of 100 by 100 that is pulled to the size of the chart; their width is not pulled with it.
        h.svg
          .attrs({ width: "100%", height: "100%", viewBox: "0 0 100 100", preserveAspectRatio: "none" })
          .class(styles["lines-shape"])
          .children(
            series.map((_, index) => {
              const d = fill ? areaOf(tops[index] ?? [], bottoms[index] ?? []) : pathOf(tops[index] ?? [])
              return h.path
                .class(fill ? styles["lines-area"] : plot["plot-line"], ...seriesClass(colours[index]))
                .attrs({ d, "vector-effect": "non-scaling-stroke" })
                .onMount(MoveTheShape({ d }))
            })
          ),
        // At the point chosen, a stop on each line, as on a `route`.
        shown !== undefined &&
          series.map((_, index) =>
            h.circle.class(styles["lines-stop"]).attrs({
              cx: percent(x(shown)),
              cy: percent(y(tops[index]?.[shown] ?? 0))
            })
          )
      )
    return frame(h, {
      label: options.label,
      kind: styles.lines,
      compact: options.compact === true,
      scale,
      format: options.format ?? plain,
      points: options.points,
      series,
      colours,
      ends: series.map((_, index) => {
        const top = tops[index]?.[last] ?? 0
        const bottom = bottoms[index]?.[last] ?? 0
        return y(fill ? (top + bottom) / 2 : top)
      }),
      marks,
      at: shown,
      onSelect: options.onSelect,
      numbers: options.numbers
    })
  }
})

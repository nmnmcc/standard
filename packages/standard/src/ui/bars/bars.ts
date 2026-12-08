/**
 * `bars`: how large a value is at each point, such as the sales of each month.
 *
 * @since 0.6.0
 */
import type { Html } from "effect/ui/html"
import type { Node } from "../../Node.ts"
import {
  colourOf,
  frame,
  heightOf,
  percent,
  plain,
  type Points,
  scaleOf,
  type Series,
  seriesClass,
  type UpToEight
} from "../plot/plot.ts"
import styles from "./bars.module.css"

/** How much of the width of a point its bars take. The rest is the gap before the next point. */
const share = 0.75

export const bars = <Msg>(h: Html.H<Msg>) => ({
  /**
   * How large a value is at each point: a bar for each series, side by
   * side, from 0. A bar is a block of flat colour with square ends. With
   * more than one series, their names are beside the last bars.
   *
   * With `onSelect`, a press on the chart, or the arrow keys, chooses a
   * point, and the readout over the chart says the value of every series
   * there on split flaps; `at` is the point chosen, and the Model keeps
   * it. With `compact`, it is the bars and nothing else, to be read at a
   * glance beside a number: one series, no axis, no names.
   *
   * The numbers are under the chart as a table, behind a heading
   * (`numbers`) that opens it.
   */
  bars: (
    options: {
      readonly label: string
      readonly points: Points
      readonly numbers: string
      readonly format?: (value: number) => string
      readonly at?: number
      readonly onSelect?: (index: number) => Msg
    } & (
      | { readonly series: UpToEight<Series>; readonly compact?: false }
      | { readonly series: readonly [Series]; readonly compact: true }
    )
  ): Node<"block", Msg> => {
    const series: ReadonlyArray<Series> = options.series
    const count = options.points.names.length
    const colours = series.map((one, index) => colourOf(one.colour, index, series.length))
    const scale = scaleOf(
      series.flatMap((one) => one.values),
      true
    )
    const zero = heightOf(scale, 0)
    const width = share / Math.max(1, series.length)
    const last = count - 1
    const shown = options.onSelect === undefined ? undefined : Math.min(last, Math.max(0, options.at ?? last))
    const marks = h.svg
      .class(styles["bars-marks"])
      .attr("aria-hidden", "true")
      .children(
        series.map((one, index) =>
          h.g.class(...seriesClass(colours[index])).children(
            one.values.map((value, point) => {
              const top = heightOf(scale, value)
              return h.rect.class(styles.bar).attrs({
                x: percent(((point + index * width) / count) * 100),
                y: percent(Math.min(top, zero)),
                width: percent((width / count) * 100),
                height: percent(Math.abs(zero - top))
              })
            })
          )
        )
      )
    return frame(h, {
      label: options.label,
      kind: styles.bars,
      compact: options.compact === true,
      scale,
      format: options.format ?? plain,
      points: options.points,
      series,
      colours,
      ends: series.map((one) => heightOf(scale, Math.max(0, one.values[last] ?? 0))),
      marks,
      at: shown,
      onSelect: options.onSelect,
      numbers: options.numbers
    })
  }
})

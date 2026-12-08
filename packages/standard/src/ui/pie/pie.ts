/**
 * `pie`: how a whole is shared out, in five parts at most.
 *
 * @since 0.5.3
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import { colourOf, keys, numbers, plain, seriesClass, short, type UpToFive } from "../plot/plot.ts"
import styles from "./pie.module.css"

/** A part of the whole, with its name. */
export interface Part {
  readonly name: string
  readonly value: number
  readonly colour?: Colour
}

export const pie = <Msg>(h: Html.H<Msg>) => ({
  /**
   * How a whole is shared out: a circle, cut into parts. A circle is the
   * one curve the language has, as the roundel of a `bullet` is, and here
   * it is a whole one, with no hole in it. There are five parts at most,
   * and the type refuses a sixth: more than five can no longer be told
   * apart by size, and a `bars` says it better. The largest part comes
   * first, from twelve o'clock, and the others follow it clockwise, each
   * smaller than the one before. A rule of the ground is between each
   * part and the next. The parts are listed beside the circle in the same
   * order, each with a square of its colour, its name and its value: the
   * list is flush left, and no name is set on the circle, where a small
   * part has no room for one.
   *
   * The numbers are under the chart as a table, behind a heading
   * (`numbers`) that opens it; `title` says what the parts are, and is the
   * head of the table's first column.
   */
  pie: (options: {
    readonly label: string
    readonly title: string
    readonly parts: UpToFive<Part>
    readonly numbers: string
    readonly format?: (value: number) => string
  }): Node<"block", Msg> => {
    const given: ReadonlyArray<Part> = options.parts
    const format = options.format ?? plain
    // The largest first: a part that is put after a larger one is never taken for it.
    const parts = given
      .map((part, index) => ({ part, colour: colourOf(part.colour, index, given.length) }))
      .sort((a, b) => b.part.value - a.part.value)
    const whole = parts.reduce((sum, { part }) => sum + Math.max(0, part.value), 0) || 1
    const starts = parts.map((_, index) =>
      parts.slice(0, index).reduce((sum, { part }) => sum + Math.max(0, part.value) / whole, 0)
    )
    const share = (value: number) => (Math.max(0, value) / whole) * 100
    return node(
      h.figure
        .class(styles.pie)
        .attr("aria-label", options.label)
        .children(
          h.div.class(styles["pie-chart"]).children(
            h.svg
              .class(styles["pie-shape"])
              .attrs({ viewBox: "0 0 100 100", "aria-hidden": "true" })
              .children(
                // A circle drawn with a line as wide as its radius is a whole disc; a part is a stretch of that line. They start at twelve o'clock.
                h.g.attr("transform", "rotate(-90 50 50)").children(
                  parts.map(({ part, colour }, index) =>
                    h.circle.class(styles["pie-part"], ...seriesClass(colour)).attrs({
                      cx: "50",
                      cy: "50",
                      r: "25",
                      "stroke-width": "50",
                      pathLength: "100",
                      "stroke-dasharray": `${short(share(part.value))} 100`,
                      "stroke-dashoffset": short(-(starts[index] ?? 0) * 100)
                    })
                  ),
                  parts.length > 1 &&
                    starts.map((start) =>
                      h.line.class(styles["pie-rule"]).attrs({
                        x1: "50",
                        y1: "50",
                        x2: short(50 + 50 * Math.cos(start * 2 * Math.PI)),
                        y2: short(50 + 50 * Math.sin(start * 2 * Math.PI)),
                        "vector-effect": "non-scaling-stroke"
                      })
                    )
                )
              ),
            // Beside the circle, the parts in the order they have round it: the largest first.
            keys(
              h,
              parts.map(({ part, colour }) => ({ name: part.name, colour, value: format(part.value) })),
              false
            )
          ),
          numbers(
            h,
            options.numbers,
            [{ title: options.title }, { title: options.label, numeric: true }],
            parts.map(({ part }) => [part.name, format(part.value)])
          )
        )
    )
  }
})

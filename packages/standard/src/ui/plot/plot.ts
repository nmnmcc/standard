/**
 * What the charts share: the numbers as a table, the scale of a value
 * axis, the names set on the data, and the readout that says the values at
 * one point. As `modal` is the part a `dialog` is made of, this
 * is the part that `lines`, `bars`, `pie`, `radial` and `radar` share.
 *
 * A chart is made on the server and drawn with no script: it is SVG, and
 * only SVG. What is written in it (the values on an axis, the names of the
 * series) is set at the size of the type scale, whatever the size of the
 * chart: a chart is scaled, its type is not.
 *
 * @since 0.5.3
 */
import { Effect, Schema, Stream } from "effect"
import { Component, Mount, type View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { content, node, type Node } from "../../Node.ts"
import { table } from "../../standard/table/table.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import { line } from "../control/control.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import { disclosure } from "../disclosure/disclosure.ts"
import { flap } from "../flap/flap.ts"
import styles from "./plot.module.css"

/** One to eight of a thing. A chart tells eight series apart at most: the palette has eight colours, and the type refuses a ninth. */
export type UpToEight<T> =
  | readonly [T]
  | readonly [T, T]
  | readonly [T, T, T]
  | readonly [T, T, T, T]
  | readonly [T, T, T, T, T]
  | readonly [T, T, T, T, T, T]
  | readonly [T, T, T, T, T, T, T]
  | readonly [T, T, T, T, T, T, T, T]

/** One to five of a thing: the parts of a `pie`. */
export type UpToFive<T> =
  readonly [T] | readonly [T, T] | readonly [T, T, T] | readonly [T, T, T, T] | readonly [T, T, T, T, T]

/** One to three of a thing: the series of a `radar`. */
export type UpToThree<T> = readonly [T] | readonly [T, T] | readonly [T, T, T]

/** A series of values, one for each point, with its name. With no colour, it is in the accent when it is alone, and in the next colour of the palette when it is not. */
export interface Series {
  readonly name: string
  readonly values: ReadonlyArray<number>
  readonly colour?: Colour
}

/** The names of the points, in order, and what they are, such as months. The table of the numbers has it as the head of its first column. */
export interface Points {
  readonly title: string
  readonly names: ReadonlyArray<string>
}

/**
 * The colours a chart takes, in order, for series that are not given one.
 * Each is far from the one before it, so two series next to each other are
 * never two reds.
 */
const order: ReadonlyArray<Colour> = ["blue", "orange", "green", "purple", "red", "teal", "yellow", "grey"]

/** The colour of the series at an index, of so many. Alone and with no colour of its own, a series is in the accent. */
export const colourOf = (given: Colour | undefined, index: number, count: number): Colour | undefined =>
  given ?? (count === 1 ? undefined : order[index % order.length])

/** The class of a series: its colour, as a line's, and what it is written in. */
export const seriesClass = (colour: Colour | undefined): ReadonlyArray<string | undefined> => [
  styles["plot-series"],
  line(colour)
]

/** A number, to three places at most: what a mark is drawn at needs no more. */
export const short = (value: number): string => String(Math.round(value * 1000) / 1000)

/** A number as a length in per cent, short. */
export const percent = (value: number): string => `${short(value)}%`

/** A value as text, when the chart is not told how to write one. */
export const plain = (value: number): string => String(Math.round(value * 100) / 100)

/** A value axis: from where to where, and the values the rules are drawn at. */
export interface Scale {
  readonly low: number
  readonly high: number
  readonly ticks: ReadonlyArray<number>
}

/**
 * A scale for values from `low` to `high`, with about four steps between
 * its rules, each step 1, 2, 2.5 or 5 times a power of ten. With `zero`,
 * it takes in 0: a bar and an area start there, and a bar that does not
 * would say a thing is smaller or larger than it is.
 */
export const scaleOf = (values: ReadonlyArray<number>, zero: boolean): Scale => {
  const all = zero ? [0, ...values] : values
  const min = all.length === 0 ? 0 : Math.min(...all)
  const max = all.length === 0 ? 1 : Math.max(...all)
  const span = max - min || Math.abs(max) || 1
  const raw = span / 4
  const power = 10 ** Math.floor(Math.log10(raw))
  const times = raw / power
  const step = (times <= 1 ? 1 : times <= 2 ? 2 : times <= 2.5 ? 2.5 : times <= 5 ? 5 : 10) * power
  const low = Math.floor(min / step) * step
  const high = Math.max(Math.ceil(max / step) * step, low + step)
  const ticks: Array<number> = []
  for (let k = 0; low + k * step <= high + step / 1000; k++) ticks.push(Number((low + k * step).toPrecision(12)))
  return { low, high, ticks }
}

/** How far up the chart a value is, in per cent of its height, from the top: what SVG counts from. */
export const heightOf = (scale: Scale, value: number): number =>
  100 - ((value - scale.low) / (scale.high - scale.low)) * 100

/**
 * Where the names of the series go, down the side of the chart, in per
 * cent of its height. Each is set at the height of its data, and where two
 * would be on top of each other they are moved apart, by as little as
 * there is to move, so no name is on another. `gap` is the height of a
 * line of the names, in per cent.
 */
export const spread = (wanted: ReadonlyArray<number>, gap: number): ReadonlyArray<number> => {
  const sorted = wanted.map((at, index) => ({ at, index })).sort((a, b) => a.at - b.at)
  const placed: Array<{ at: number; index: number }> = []
  for (const one of sorted) {
    const before = placed.at(-1)
    placed.push({ at: before === undefined ? one.at : Math.max(one.at, before.at + gap), index: one.index })
  }
  // If the last is pushed past the foot, all of them come up as far as it went over.
  const over = Math.max(0, (placed.at(-1)?.at ?? 0) - 100)
  const out = new Array<number>(wanted.length).fill(0)
  for (const one of placed) out[one.index] = one.at - over
  return out
}

/**
 * The numbers of a chart as a table, under a heading that opens it. A
 * screen reader reads the table; a keyboard opens it like any other
 * disclosure. The chart itself is a picture of the same numbers.
 */
export const numbers = <Msg>(
  h: Html.H<Msg>,
  title: string,
  columns: ReadonlyArray<{ readonly title: string; readonly numeric?: boolean }>,
  rows: ReadonlyArray<ReadonlyArray<string>>
): View.Content<Msg> => content(disclosure(h).disclosure({ title }, table(h).table({ columns, rows })))

/** One reading in the readout: the colour of its series, its name, and its value on split flaps. */
const reading = <Msg>(h: Html.H<Msg>, name: string, colour: Colour | undefined, value: string) =>
  h.span
    .class(styles["plot-reading"], ...seriesClass(colour))
    .children(
      h.span.class(styles["plot-key"]).attr("aria-hidden", "true"),
      h.span.children(name),
      content(flap(h).flap(value))
    )

/**
 * The readout: what the values are at the point that was chosen, over the
 * chart, on split flaps. It is not a tooltip: it is in one place, it is the
 * same for a finger, a mouse and a keyboard, and nothing is shown only to
 * a pointer that rests. The values of all points are written to the same
 * length, so a cell of the board keeps its place from point to point and
 * only the figures that change fall.
 */
export const readout = <Msg>(
  h: Html.H<Msg>,
  at: string,
  readings: ReadonlyArray<{ readonly name: string; readonly colour: Colour | undefined; readonly value: string }>
): View.Content<Msg> =>
  h.div
    .class(styles["plot-readout"])
    .attr("aria-live", "polite")
    .children(
      h.span.class(text["role-label"], styles["plot-at"]).children(at),
      readings.map((one) => reading(h, one.name, one.colour, one.value))
    )

/** A time of the stylesheet, such as `140ms` or `0s`, in milliseconds. */
const millisecondsOf = (time: string): number => {
  const amount = Number.parseFloat(time)
  if (Number.isNaN(amount)) return 0
  return time.trim().endsWith("ms") ? amount : amount * 1000
}

/** The numbers in the shape of a path, and what is between them. */
const partsOf = (d: string) => ({
  numbers: [...d.matchAll(/-?[\d.]+(?:e-?\d+)?/g)].map(([n]) => Number(n)),
  letters: d.replace(/-?[\d.]+(?:e-?\d+)?/g, "#")
})

/**
 * Moves the shape of a line, an area or a radar from where it was to where
 * it now is, in a browser that cannot do it from the stylesheet. Where the
 * stylesheet can (its `d` property moves, as a bar's height does), this does
 * nothing. Elsewhere (Safari has no `d` in its stylesheets) it moves each
 * point of the shape to its new place itself, in the time and on the curve
 * a thing on the page takes, `--s-move` and `--s-ease`. That time is none
 * for anyone who asks for reduced motion, and then the shape changes at
 * once. It keeps time by an animation of the browser's that changes
 * nothing that is seen, so holding Shift down slows it as it slows every
 * other movement.
 *
 * A shape is moved only to one with the same points, which is what a chart
 * gives when its values change. Another shape is put in place at once.
 */
export const MoveTheShape = Mount.make(
  "MoveTheShape",
  { args: { d: Schema.String } },
  (path: Element, _args, changes) => {
    const moves = typeof CSS !== "undefined" && CSS.supports("d", "path('M0 0')")
    let shown: string | undefined
    let clock: Animation | undefined
    let frame: number | undefined
    const stop = () => {
      clock?.cancel()
      clock = undefined
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
    }
    const go = (to: string) => {
      const from = shown
      shown = to
      if (moves || from === undefined || from === to || typeof path.animate !== "function") return
      const start = partsOf(from)
      const end = partsOf(to)
      if (start.letters !== end.letters || start.numbers.length !== end.numbers.length) return
      const style = getComputedStyle(path)
      const time = millisecondsOf(style.getPropertyValue("--s-move"))
      if (!(time > 0)) return
      stop()
      // No keyframes: it changes nothing, and only keeps the time.
      const timer = path.animate([], {
        duration: time,
        easing: style.getPropertyValue("--s-ease").trim() || "ease-out"
      })
      clock = timer
      const step = () => {
        const progress = timer.effect?.getComputedTiming().progress ?? null
        if (timer.playState === "finished" || progress === null) {
          path.setAttribute("d", to)
          frame = undefined
          return
        }
        let index = 0
        path.setAttribute(
          "d",
          end.letters.replace(/#/g, () => {
            const a = start.numbers[index] ?? 0
            const b = end.numbers[index] ?? 0
            index += 1
            return String(Math.round((a + (b - a) * progress) * 1000) / 1000)
          })
        )
        frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }
    return Stream.runForEach(changes, ({ d }) => Effect.sync(() => go(d))).pipe(
      Effect.ensuring(Effect.sync(stop)),
      Effect.as(Component.noop)
    )
  }
)

/** The values of a chart, each as text and all as long as the longest, so a split-flap readout keeps its cells. */
export const evenly = (texts: ReadonlyArray<string>): ((text: string) => string) => {
  const width = Math.max(0, ...texts.map((text) => text.length))
  return (text) => text.padStart(width, " ")
}

/**
 * A press that moves along a chart takes the chosen point with it. A
 * finger or a mouse held down on the chart and moved to the side chooses
 * each point it passes, as a finger moves along a slider: so a column
 * narrower than a finger is never a thing that has to be hit, since the
 * finger only needs to be on the chart. The point it comes to rest on is
 * the one chosen. The press itself chooses the column it lands on, as it
 * does with no script, where each column is a label.
 *
 * Each point is chosen the way the keyboard chooses it: its radio button
 * is checked and says it has changed, so the Model hears one message for
 * each. A press that has moved to another point is not also a click on
 * the first. Where there are no pointer events, the labels take presses as
 * they do with no script.
 */
const FollowThePress = Mount.make("FollowThePress", { args: {} }, (group: HTMLElement) =>
  Stream.callback<void>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        if (typeof PointerEvent !== "function") return () => {}
        let pressed: number | undefined
        let moved = false
        let first: number | undefined
        const radios = () => [...group.querySelectorAll("input")].filter((input) => input.type === "radio")
        const choose = (event: PointerEvent) => {
          const all = radios()
          const box = group.getBoundingClientRect()
          if (all.length === 0 || box.width === 0) return
          const along = (event.clientX - box.left) / box.width
          const at = Math.min(all.length - 1, Math.max(0, Math.floor(along * all.length)))
          const index = getComputedStyle(group).direction === "rtl" ? all.length - 1 - at : at
          if (first === undefined) first = index
          else if (index !== first) moved = true
          const radio = all[index]
          if (radio === undefined || radio.checked) return
          radio.checked = true
          radio.dispatchEvent(new Event("change", { bubbles: true }))
        }
        const down = (event: PointerEvent) => {
          if (!event.isPrimary || event.button !== 0) return
          pressed = event.pointerId
          moved = false
          first = undefined
          choose(event)
        }
        const move = (event: PointerEvent) => {
          if (event.pointerId === pressed) choose(event)
        }
        const up = (event: PointerEvent) => {
          if (event.pointerId === pressed) pressed = undefined
        }
        // The keyboard goes on from the point the press chose, so that point has the focus when the press is over. A browser may give it to the point the press started on, or to none.
        const focus = () => {
          const chosen = radios().find((radio) => radio.checked)
          if (chosen !== undefined && document.activeElement !== chosen) chosen.focus({ preventScroll: true })
        }
        // Moved from one point to another, the press is not a click on the one it started on.
        const click = (event: MouseEvent) => {
          if (!moved) return
          moved = false
          event.preventDefault()
          event.stopPropagation()
          focus()
        }
        group.addEventListener("pointerdown", down, { passive: true })
        group.addEventListener("pointermove", move, { passive: true })
        group.addEventListener("pointerup", up, { passive: true })
        group.addEventListener("pointercancel", up, { passive: true })
        group.addEventListener("click", click, { capture: true })
        group.addEventListener("click", focus)
        return () => {
          group.removeEventListener("click", focus)
          group.removeEventListener("pointerdown", down)
          group.removeEventListener("pointermove", move)
          group.removeEventListener("pointerup", up)
          group.removeEventListener("pointercancel", up)
          group.removeEventListener("click", click, { capture: true })
        }
      }),
      (stop) => Effect.sync(stop)
    )
  ).pipe(Stream.runDrain, Effect.as(Component.noop))
)

/**
 * The points of a chart, as native radio buttons, one column of the chart
 * each: a press anywhere in a column chooses its point, and the arrow keys
 * move from point to point, as they do in `tabs` and `options`. They are
 * under the marks, and take the press the marks let through. The buttons
 * of each chart are a group of their own, named by its label, so two charts
 * on a page each keep their own point.
 */
export const pointsOf = <Msg>(
  h: Html.H<Msg>,
  label: string,
  names: ReadonlyArray<string>,
  at: number,
  onSelect: (index: number) => Msg
): View.Content<Msg> => {
  const name = h.id(`s-ui-plot-${label}`)
  return h.div
    .class(styles["plot-points"])
    .attr("role", "radiogroup")
    .attr("aria-label", label)
    .onMount(FollowThePress({}))
    .children(
      names.map((point, index) =>
        h.label.class(control.control, styles["plot-point"]).children(
          h.input
            .class(control.native)
            .attr("type", "radio")
            .attr("name", name)
            .attr("value", String(index))
            .attr("aria-label", point)
            .checked(index === at)
            .on("change", () => onSelect(index))
        )
      )
    )
}

/** How wide the column of the values of an axis is, by how long the longest is. */
const gutterOf = (texts: ReadonlyArray<string>): string | undefined => {
  const longest = Math.max(0, ...texts.map((text) => text.length))
  return longest <= 4 ? styles["plot-gutter-4"] : longest <= 7 ? styles["plot-gutter-7"] : styles["plot-gutter-10"]
}

/**
 * The frame of a chart with a value axis up its side and its points along
 * its foot, as `lines` and `bars` are drawn: a column of the values on the
 * axis; the chart, with a rule across it at each of them; the names of the
 * series beside its end; and the names of the points under it.
 *
 * A point is at the start of its column, where its name starts: a name is
 * flush left, as all text is, and its point is where it starts.
 */
export const frame = <Msg>(
  h: Html.H<Msg>,
  options: {
    readonly label: string
    readonly kind: string
    readonly compact: boolean
    readonly scale: Scale
    readonly format: (value: number) => string
    readonly points: Points
    readonly series: ReadonlyArray<Series>
    readonly colours: ReadonlyArray<Colour | undefined>
    /** Where each series ends, in per cent of the height: its name goes there. */
    readonly ends: ReadonlyArray<number>
    readonly marks: View.Content<Msg>
    readonly at: number | undefined
    readonly onSelect: ((index: number) => Msg) | undefined
    readonly numbers: string
  }
): Node<"block", Msg> => {
  const { compact, format, points, scale, series } = options
  const count = points.names.length
  const ticks = scale.ticks.map(format)
  const named = series.length > 1 && !compact
  // Every second name along the foot is left out of a narrow chart, and more when there are many.
  const every = Math.max(1, Math.ceil(count / 12))
  const area = h.div.class(styles["plot-area"]).children(
    !compact &&
      h.svg
        .class(styles["plot-rules"])
        .attr("aria-hidden", "true")
        .children(
          scale.ticks.map((tick) => {
            const y = percent(heightOf(scale, tick))
            return h.line.class(styles["plot-rule"]).attrs({ x1: "0", x2: "100%", y1: y, y2: y })
          })
        ),
    !compact &&
      options.onSelect !== undefined &&
      options.at !== undefined &&
      pointsOf(h, options.label, points.names, options.at, options.onSelect),
    options.marks
  )
  const value = (index: number, values: ReadonlyArray<number>) => {
    const v = values[index]
    return v === undefined ? "" : format(v)
  }
  const even = evenly(series.flatMap((one) => one.values.map(format)))
  const at = options.at
  const figure = h.figure
    .class(styles.plot, options.kind, compact && styles["plot-compact"])
    .attr("aria-label", options.label)
    .children(
      options.onSelect !== undefined &&
        at !== undefined &&
        !compact &&
        readout(
          h,
          points.names[at] ?? "",
          series.map((one, index) => ({
            name: one.name,
            colour: options.colours[index],
            value: even(value(at, one.values))
          }))
        ),
      h.div
        .class(
          styles["plot-frame"],
          named && styles["plot-named"],
          named &&
            styles[
              `plot-names-${
                widthOf(
                  series.map((one) => one.name),
                  [4, 6, 8] as const
                ) ?? 8
              }`
            ],
          !compact && gutterOf(ticks)
        )
        .children(
          !compact &&
            h.svg
              .class(styles["plot-axis"])
              .attr("aria-hidden", "true")
              .children(
                scale.ticks.map((tick, index) =>
                  h.svgText
                    .class(styles["plot-value"], text["role-caption"])
                    .attrs({ x: "100%", y: percent(heightOf(scale, tick)) })
                    .children(ticks[index] ?? "")
                )
              ),
          compact
            ? area
                .attr("role", "img")
                .attr(
                  "aria-label",
                  `${options.label}: ${points.names
                    .map((point, index) => `${point} ${series.map((one) => value(index, one.values)).join(" ")}`)
                    .join(", ")}`
                )
            : area,
          named &&
            h.svg
              .class(styles["plot-names"])
              .attr("aria-hidden", "true")
              .children(
                spread(options.ends, 9).map((y, index) =>
                  h.svgText
                    .class(styles["plot-name"], text["role-caption"], ...seriesClass(options.colours[index]))
                    .attrs({ x: "0", y: percent(y) })
                    .children(series[index]?.name ?? "")
                )
              ),
          !compact &&
            h.svg
              .class(styles["plot-foot"])
              .attr("aria-hidden", "true")
              .children(
                points.names.map((point, index) =>
                  h.svgText
                    .class(
                      styles["plot-point-name"],
                      text["role-caption"],
                      index % every !== 0 && styles["plot-many"],
                      index % (2 * every) !== 0 && styles["plot-wide"],
                      index % (4 * every) !== 0 && styles["plot-roomy"]
                    )
                    .attrs({ x: percent((index / count) * 100), y: "50%" })
                    .children(point)
                )
              )
        ),
      !compact &&
        numbers(
          h,
          options.numbers,
          [{ title: points.title }, ...series.map((one) => ({ title: one.name, numeric: true }))],
          points.names.map((point, index) => [point, ...series.map((one) => value(index, one.values))])
        )
    )
  return node(figure)
}

/**
 * How wide a name is when it is set in a chart, in rem, to the next of a
 * few steps: a stylesheet can't measure what is written, and a chart
 * writes no `style`. A letter is taken as half an em and a wide glyph,
 * as of Chinese, as a whole one.
 */
export const widthOf = <Step extends number>(
  texts: ReadonlyArray<string>,
  steps: ReadonlyArray<Step>
): Step | undefined => {
  const longest = Math.max(
    0,
    ...texts.map((text) =>
      [...text].reduce((sum, glyph) => sum + ((glyph.codePointAt(0) ?? 0) > 0x2e7f ? 0.875 : 0.5), 0)
    )
  )
  return steps.find((step) => step >= longest + 0.25) ?? steps.at(-1)
}

/**
 * The things a chart round a middle shows, as a list beside it: a square
 * of the colour of each, its name, and its value if it has one. The list
 * is flush left and reads down, in the order the things have in the
 * chart, so it is read as the chart is. The name says which; the colour
 * only helps. With `ink`, the square is in the colour the thing is drawn
 * in as a line.
 */
export const keys = <Msg>(
  h: Html.H<Msg>,
  items: ReadonlyArray<{ readonly name: string; readonly colour: Colour | undefined; readonly value?: string }>,
  ink: boolean
): View.Content<Msg> =>
  h.ul
    .class(styles["plot-keys"])
    .attr("aria-hidden", "true")
    .children(
      items.map((item) =>
        h.li
          .class(styles["plot-key-row"], ...seriesClass(item.colour))
          .children(
            h.span.class(styles["plot-key"], ink && styles["plot-key-ink"]),
            h.span.class(styles["plot-key-name"]).children(item.name),
            item.value !== undefined && h.span.class(styles["plot-key-value"]).children(item.value)
          )
      )
    )

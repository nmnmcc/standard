/**
 * `flap`: a split-flap readout, as on the departure board of an airport.
 *
 * @since 0.4.0
 */
import { Effect, Schema, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./flap.module.css"

/** The glyphs on the drum of a split-flap cell, in the order its flaps fall, each with its class. */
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
  [".", styles["g-40"]],
  // What a number is written with besides its figures: the thousands, the per cent, money, and a rise.
  [",", styles["g-41"]],
  ["%", styles["g-42"]],
  ["$", styles["g-43"]],
  ["+", styles["g-44"]]
] as const

/** Where on the drum the figures are: from the first of them to the last. */
const figures = { first: 1, last: 10 } as const
const isFigure = (index: number): boolean => index >= figures.first && index <= figures.last

/**
 * The glyph whose flap falls next. A cell that goes from a figure to a
 * figure has a drum of figures only, as the cells for a time or a number
 * have on a real board: after 9 is 0. Any other cell has the whole drum,
 * and after its last glyph is its first.
 */
const after = (from: number, to: number): number =>
  isFigure(from) && isFigure(to) ? (from === figures.last ? figures.first : from + 1) : (from + 1) % reel.length

/** How long one flap takes to fall, in milliseconds: the time a part of a control takes, which is none for anyone who asks for reduced motion. */
const fallOf = (cell: HTMLElement): number => {
  const time = getComputedStyle(cell).getPropertyValue("--s-quick").trim()
  const amount = Number.parseFloat(time)
  if (Number.isNaN(amount)) return 0
  return time.endsWith("ms") ? amount : amount * 1000
}

/**
 * Turns the drum of one cell, as the drum of a split-flap board turns. A
 * drum turns one way only, so the cell gets to a new glyph by way of every
 * glyph after the one it shows, and round past the last to the first: from
 * 7 to 6 is by way of 8, 9 and 0 to 5. For
 * each of them one flap falls: it is hinged on the line across the middle
 * of the cell, it has the top half of the glyph it leaves on its front and
 * the bottom half of the next one on its back, and it falls from over the
 * top half to over the bottom half, faster as it goes. Behind it is the top
 * half of the next glyph, and under it the bottom half of the one it
 * leaves. It is in shade when it is edge on, and in the light when it lies
 * flat. Each cell turns by itself, so the cells of a readout come to rest
 * one after another.
 *
 * What each face shows is said here, on the face, and not by the cell's
 * class: the class changes at once when the value does, and the faces must
 * not. Where this has not run, the class says it.
 */
const TurnTheDrum = Mount.make("TurnTheDrum", { args: { to: Schema.Number } }, (cell: HTMLElement, _args, changes) => {
  const part = (name: string) => cell.querySelector<HTMLElement>(`.${name}`)
  const top = part(styles["flap-top"])
  const bottom = part(styles["flap-bottom"])
  const leaf = part(styles["flap-leaf"])
  const front = part(styles["flap-front"])
  const back = part(styles["flap-back"])
  const say = (face: HTMLElement | null, index: number) =>
    face?.style.setProperty("--s-ui-face", JSON.stringify(reel[index]?.[0] ?? reel[0][0]))
  // In shade edge on, in the light flat: one flat colour at a time, never a gradient.
  const lit = "var(--s-fg)"
  const shaded = "color-mix(in oklch, var(--s-fg) 64%, var(--s-bg))"
  let shown: number | undefined
  let target = 0
  let turning = false

  const rest = (at: number) => {
    turning = false
    for (const face of [top, bottom, front, back]) say(face, at)
    leaf?.style.setProperty("visibility", "hidden")
  }
  const turn = (): void => {
    if (shown === undefined || shown === target) return rest(target)
    const time = fallOf(cell)
    if (leaf === null || !(time > 0)) {
      shown = target
      return rest(target)
    }
    turning = true
    const from = shown
    const next = after(from, target)
    say(top, next)
    say(bottom, from)
    say(front, from)
    say(back, next)
    leaf.style.setProperty("visibility", "visible")
    const timing = { duration: time, easing: "ease-in" }
    front?.animate(
      [{ backgroundColor: lit }, { backgroundColor: shaded, offset: 0.5 }, { backgroundColor: shaded }],
      timing
    )
    back?.animate(
      [{ backgroundColor: shaded }, { backgroundColor: shaded, offset: 0.5 }, { backgroundColor: lit }],
      timing
    )
    const fall = leaf.animate([{ transform: "rotateX(0deg)" }, { transform: "rotateX(-180deg)" }], timing)
    fall.onfinish = () => {
      shown = next
      turn()
    }
    fall.oncancel = () => {
      shown = target
      rest(target)
    }
  }

  return Stream.runForEach(changes, ({ to }) =>
    Effect.sync(() => {
      target = to
      // The first time it shows what it was made with, and nothing falls.
      if (shown === undefined) {
        shown = to
        rest(to)
      } else if (!turning) turn()
    })
  ).pipe(Effect.as(Component.noop))
})

export const flap = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A readout of the kind the departure board of an airport gives: numbers
   * and capital letters, each in a cell of split flaps. A cell gets to a
   * new glyph as a real one does: its flaps fall one after another, through
   * every glyph on the drum after the one it shows, until the right one is
   * up. The drum turns one way only, so from 7 to 6 is nearly all the way
   * round. A cell that goes from a figure to a figure has a drum of the
   * ten figures; any other has every glyph. Each cell turns by itself, and they come to rest one after
   * another. For a value that changes while it is watched, such as minutes,
   * a count, or a gate. Keep the text the same length, so each cell keeps
   * its place. On the drum are the figures, the capital letters, the space,
   * and / : - . , % $ +: enough for a time, a code, a price or a per cent.
   * Anything not on the drum shows as a blank.
   */
  flap: (text: string): Node<"inline", Msg> =>
    node(
      h.span
        .class(styles.flap)
        .attr("role", "img")
        .attr("aria-label", text)
        .children(
          [...text.toUpperCase().replaceAll(" ", "\u00a0")].map((glyph) => {
            const at = Math.max(
              0,
              reel.findIndex(([on]) => on === glyph)
            )
            const face = (name: string) => h.span.class(styles["flap-face"], name)
            return (
              h.span
                .class(styles["flap-cell"], reel[at]?.[1] ?? reel[0][1])
                .attr("aria-hidden", "true")
                .onMount(TurnTheDrum({ to: at }))
                // The two halves that are still, and between them the flap that falls, with its two sides.
                .children(
                  face(styles["flap-top"]),
                  face(styles["flap-bottom"]),
                  h.span.class(styles["flap-leaf"]).children(face(styles["flap-front"]), face(styles["flap-back"]))
                )
            )
          })
        )
    )
})

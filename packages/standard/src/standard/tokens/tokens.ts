/**
 * The tokens: every visual choice a builder takes is one of these.
 *
 * @since 0.4.0
 */
import { Schema } from "effect"

/** How many of the twelve columns something takes, or the column it starts at. */
export const Span = Schema.Literals([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
export type Span = typeof Span.Type

/** A distance, in units of half a baseline (8px at the default size). */
export const Space = Schema.Literals([0, 1, 2, 3, 4, 6, 8, 12, 16, 24])
export type Space = typeof Space.Type

/**
 * The colours. Swiss Style does not limit how much colour is used: it asks
 * that colour be flat and mean something. Any region can pick its own.
 */
export const Colour = Schema.Literals(["red", "orange", "yellow", "green", "teal", "blue", "purple", "grey"])
export type Colour = typeof Colour.Type

/**
 * Whether a page is in the light or the dark scheme. In the light it is
 * ink on paper; in the dark the two swap places, and everything set in
 * them follows. `auto` is the scheme the reader has chosen in their system
 * settings.
 */
export const Scheme = Schema.Literals(["auto", "light", "dark"])
export type Scheme = typeof Scheme.Type

/** The ground a region is set on. Paper is what the page is printed on, and ink what it is printed in. */
export const Tone = Schema.Literals(["paper", "ink", "accent"])
export type Tone = typeof Tone.Type

/** The steps of the type scale. */
export const Role = Schema.Literals(["display", "title", "heading", "lead", "body", "caption", "label"])
export type Role = typeof Role.Type

/** How a run of text differs from the text around it. */
export const Emphasis = Schema.Literals(["strong", "muted", "accent"])
export type Emphasis = typeof Emphasis.Type

/** Where things sit on the cross axis of their layout. Never the centre. */
export const Align = Schema.Literals(["start", "end", "baseline", "stretch"])
export type Align = typeof Align.Type

/** The aspect ratio of an image. */
export const Ratio = Schema.Literals(["1/1", "4/3", "3/2", "16/9", "3/4", "2/3"])
export type Ratio = typeof Ratio.Type

/**
 * The way the window moves over the canvas in a change of view, for
 * `$.viewTransition(travel)` in `update`: `forward` and `back` along the
 * line of reading, `down` and `up` along the page, and one of each for a
 * diagonal. `Standard.travel` works it out from two places.
 */
export const Travel = Schema.Literals(["forward", "back", "down", "up"])
export type Travel = typeof Travel.Type

/**
 * Where a view is on the canvas. An app is one canvas without edges, and the
 * screen is a window onto it: every view has a place, and a change of view is
 * the window moving from one place to another. `x` counts along the line
 * of reading and `y` down the page, in whole steps of whatever the app's
 * map is drawn in, such as its lines and their stops.
 */
export const Place = Schema.Struct({ x: Schema.Number, y: Schema.Number })
export type Place = typeof Place.Type

/**
 * The way from one place to another, for `$.viewTransition(...)`. What is in
 * the window then slides the other way, as what is seen through a window
 * does when the window moves, and whatever has its own view-transition
 * name, such as a navigator, stays where it is. No way at all when the
 * places are the same.
 *
 * **Example** (Moving the window in `update`)
 *
 * ```ts
 * Navigated: ($, { route }) =>
 *   $.evolve({ route }).viewTransition(Standard.travel(placeOf($.model.route), placeOf(route)))
 * ```
 *
 * @since 0.4.0
 */
export const travel = (from: Place, to: Place): ReadonlyArray<Travel> => {
  const along: ReadonlyArray<Travel> = to.x > from.x ? ["forward"] : to.x < from.x ? ["back"] : []
  const down: ReadonlyArray<Travel> = to.y > from.y ? ["down"] : to.y < from.y ? ["up"] : []
  return [...along, ...down]
}

/** The width of page something is shown at: every column side by side, or all of them collapsed into one. */
export const Only = Schema.Literals(["wide", "narrow"])
export type Only = typeof Only.Type

/** The landmark a region is. */
export const Landmark = Schema.Literals(["section", "header", "main", "footer", "nav", "article", "aside"])
export type Landmark = typeof Landmark.Type

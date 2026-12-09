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
 * The colours of the palette, for marks that tell things of one kind
 * apart: a tag, a bullet, a card, a series of a chart. Swiss Style asks
 * that colour be flat and mean something. The regions of an app are all
 * in one colour, its theme's (`Standard.theme`).
 */
export const Colour = Schema.Literals(["red", "orange", "yellow", "green", "teal", "blue", "purple", "grey"])
export type Colour = typeof Colour.Type

/** Any colour, as a hex code: `#rrggbb` or `#rgb`. The app's theme is given as one, to `Standard.theme`. */
export const Hex = Schema.TemplateLiteral(["#", Schema.String]).pipe(
  Schema.check(Schema.isPattern(/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i))
)
export type Hex = typeof Hex.Type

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
 * The way a view changes, for `$.viewTransition(...)` in `update`. `in`:
 * the new view moves in from the side where a line ends, as the one that
 * is left moves out at the side where it starts. `out`: the other way.
 * `Standard.travel` says which, from where the two are in the history.
 */
export const Travel = Schema.Literals(["in", "out"])
export type Travel = typeof Travel.Type

/**
 * The way a view changes when the history goes from one entry to another,
 * for `$.viewTransition(...)`: `in` when it goes on to a later entry, as it
 * does for a link that is pressed, and `out` when it goes back to an
 * earlier one, as it does for the browser's button that goes back. So what moved in
 * moves out again the way it came. No way at all when the entry is the
 * same one, as it is when an address is replaced.
 *
 * The entries are counted as the router of `effect/ui` counts them: the
 * `index` of a `Location`. Keep the index of the entry the Model is at,
 * and give it with the index of the one it is going to.
 *
 * Any two numbers that say an order will do. Between two pages under one
 * place of a `navigator`, give the place each has there, not its entry
 * in the history: then the view moves the way the row of pages moves, on
 * to a later page and back to an earlier one. From one place of the
 * navigator to another, give no way at all, `[]`: the new view is there
 * at once.
 *
 * **Example** (Moving the view in `update`)
 *
 * ```ts
 * Navigated: ($, { route, at }) =>
 *   $.evolve({ route, at }).viewTransition(Standard.travel($.model.at, at))
 * ```
 *
 * @since 0.5.0
 */
export const travel = (from: number, to: number): ReadonlyArray<Travel> =>
  to > from ? ["in"] : to < from ? ["out"] : []

/** The width of page something is shown at: every column side by side, or all of them collapsed into one. */
export const Only = Schema.Literals(["wide", "narrow"])
export type Only = typeof Only.Type

/** The landmark a region is. */
export const Landmark = Schema.Literals(["section", "header", "main", "footer", "nav", "article", "aside"])
export type Landmark = typeof Landmark.Type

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
 * diagonal. `Standard.travel` works it out from the route table.
 */
export const Travel = Schema.Literals(["forward", "back", "down", "up"])
export type Travel = typeof Travel.Type

/** A route table, as `Route.union` of `effect/ui` makes it: all that `travel` and `canvas` read of one. */
export interface Routes {
  readonly routes: {
    readonly [tag: string]: { readonly path: string; readonly params: { readonly [name: string]: unknown } }
  }
  readonly catchAll: string | undefined
  readonly Type: { readonly _tag: string }
}

/** The segments of a route's path: `"/read/topics/:id"` is `["read", "topics", ":id"]`, and `"/"` is none. */
const segmentsOf = (path: string): ReadonlyArray<string> => path.split("/").filter((segment) => segment !== "")

const signOf = (n: number): -1 | 0 | 1 => (n > 0 ? 1 : n < 0 ? -1 : 0)

/** The order a list of them would be read in: `"B9"` before `"B10"`, and `"2026-11-24"` before `"2026-12-02"`. */
const reading = new Intl.Collator("en", { numeric: true })

/** Which of two values of a param comes first: numbers as numbers, anything else as it would be listed. */
const inOrder = (from: unknown, to: unknown): -1 | 0 | 1 =>
  typeof from === "number" && typeof to === "number"
    ? signOf(to - from)
    : signOf(reading.compare(String(to), String(from)))

/**
 * The way from one route to another, for `$.viewTransition(...)`. An app is
 * one canvas without edges, and the screen is a window onto it: every route
 * has a place there, and a change of route is the window moving from one
 * place to another. What is in the window then slides the other way, as
 * what is seen through a window does when the window moves, and whatever
 * has its own view-transition name, such as a navigator, stays where it is.
 *
 * The place of a route is not for the app to say. The route table says it,
 * and so the addresses of an app have to be written the way its canvas is
 * drawn: `/section/page`, and under a page whatever is under it.
 *
 * - The first segment is the section, and sections lie along the line of
 *   reading in the order the table first names them: from `/read/…` to
 *   `/settings/…` is `forward`.
 * - The second segment is the page, and the pages of a section lie down
 *   the page in the order the table declares them: from `/read/latest` to
 *   `/read/archive` is `down`. Every section starts at the top, so from the
 *   second page of one to the fifth of another is `forward` and `down`,
 *   and to the first of another `forward` and `up`.
 * - Each segment after that is a step `forward` from the page it is under:
 *   `/read/topics/:id` is straight along from `/read/topics`. Params that
 *   follow one another are one step between them: `/read/latest/:date/:id`
 *   is as far along as `/read/topics/:id`.
 * - A param takes as many places as its `Schema.Literals` has literals, in
 *   the order they are given. A param of any other Schema takes one place,
 *   and two of its values are in the order a list of them would be read
 *   in: numbers as numbers, `"B9"` before `"B10"`, `"2026-11-24"` before
 *   `"2026-12-02"`. So an address that should lie in the order of its date
 *   has the date in it.
 *
 * No way at all when the places are the same.
 *
 * **Example** (Moving the window in `update`)
 *
 * ```ts
 * Navigated: ($, { route }) =>
 *   $.evolve({ route }).viewTransition(Standard.travel(AppRoute, $.model.route, route))
 * ```
 *
 * @since 0.4.0
 */
export const travel = <R extends Routes>(routes: R, from: R["Type"], to: R["Type"]): ReadonlyArray<Travel> => {
  const table = Object.keys(routes.routes).map((tag, order) => ({
    tag,
    order,
    path: segmentsOf(routes.routes[tag]!.path)
  }))
  const a = table.find((route) => route.tag === from._tag)
  const b = table.find((route) => route.tag === to._tag)
  if (a === undefined || b === undefined) return []

  /** The literals of a param, if its Schema has them, and its value in an address. */
  const literalsOf = (tag: string, segment: string) =>
    (routes.routes[tag]?.params[segment.slice(1)] as { readonly literals?: ReadonlyArray<unknown> } | undefined)
      ?.literals
  const valueOf = (route: R["Type"], segment: string) =>
    (route as { readonly params?: Record<string, unknown> }).params?.[segment === "*" ? "*" : segment.slice(1)]
  const isParam = (segment: string | undefined): segment is string =>
    segment !== undefined && (segment.startsWith(":") || segment === "*")

  /**
   * How far along a level an address is, counted from the first: among the
   * routes that are with it down to that level, each new segment takes the
   * next place, or as many places as it has literals.
   */
  const placeAt = (level: number, route: (typeof table)[number], address: R["Type"]): number => {
    const places = new Map<string, number>()
    let next = 0
    for (const other of table) {
      if (!other.path.slice(0, level).every((segment, index) => segment === route.path[index])) continue
      if (other.path.length < level) continue
      const segment = other.path[level] ?? ""
      if (places.has(segment)) continue
      places.set(segment, next)
      next += isParam(segment) ? (literalsOf(other.tag, segment)?.length ?? 1) : 1
    }
    const segment = route.path[level] ?? ""
    const literals = isParam(segment) ? literalsOf(route.tag, segment) : undefined
    return (
      (places.get(segment) ?? 0) +
      (literals === undefined ? 0 : Math.max(0, literals.indexOf(valueOf(address, segment))))
    )
  }

  /** How many steps under its page a route is: one for each segment after the page, and params that follow one another are one step between them. */
  const stepsUnder = (path: ReadonlyArray<string>): number =>
    path.filter((segment, index) => index >= 2 && !(index > 2 && isParam(segment) && isParam(path[index - 1]))).length

  /** Which way two addresses lie at a level: by their places there, and at one place by the values of its param. */
  const wayAt = (level: number): -1 | 0 | 1 => {
    const way = signOf(placeAt(level, b, to) - placeAt(level, a, from))
    const segment = a.path[level]
    return way !== 0 ||
      !isParam(segment) ||
      segment !== b.path[level] ||
      !together(level) ||
      literalsOf(a.tag, segment) !== undefined
      ? way
      : inOrder(valueOf(from, segment), valueOf(to, segment))
  }

  /** Whether the two are the same down to a level: only then are their places at the next one in one list. */
  const together = (level: number): boolean =>
    a.path.length >= level &&
    b.path.length >= level &&
    a.path.slice(0, level).every((segment, index) => segment === b.path[index])

  // Along the line: by section, and in one section by how far under its page each is.
  const across = wayAt(0) || signOf(stepsUnder(b.path) - stepsUnder(a.path))
  // Down the page: by the page, each section counted from its top, and under one page by what is under it.
  const down = (): -1 | 0 | 1 => {
    const way = wayAt(1)
    if (way !== 0 || !together(2)) return way
    for (let level = 2; level < Math.min(a.path.length, b.path.length); level++) {
      const under = wayAt(level)
      if (under !== 0 || !together(level + 1)) return under
    }
    return 0
  }

  const along: ReadonlyArray<Travel> = across > 0 ? ["forward"] : across < 0 ? ["back"] : []
  const way = down()
  return [...along, ...(way > 0 ? ["down" as const] : way < 0 ? ["up" as const] : [])]
}

/**
 * A place on a canvas that is drawn by hand: one address, as a route, or
 * every address of a route, as its tag.
 */
export type Spot<R extends Routes> = R["Type"]["_tag"] | R["Type"]

/** A page of a section, and with `under`, what is under it: each of those a step forward from it, and listed downwards. */
export type Page<R extends Routes> = Spot<R> | { readonly at: Spot<R>; readonly under: ReadonlyArray<Page<R>> }

/** A canvas drawn by hand: it says the way from one route to another, as `travel` does. */
export interface Canvas<R extends Routes> {
  readonly travel: (from: R["Type"], to: R["Type"]) => ReadonlyArray<Travel>
}

/**
 * The canvas of an app whose addresses are not written the way it is drawn.
 * `travel` reads the canvas off the addresses, which is why they have to be
 * `/section/page`. With this the addresses are whatever people expect, `/`
 * and `/posts/:id` and `/settings`, and the canvas is said once, here: the
 * sections along the line of reading, in each its pages from the top down,
 * and under a page whatever is a step forward from it.
 *
 * A place is a route, for one address, or the tag of a route, for all its
 * addresses. Those are then in the order of their params: the literals of
 * a `Schema.Literals` as given, any other values as a list of them would
 * be read. An address is at the place that names it, and failing that at
 * the place of its tag.
 *
 * Every route but the catch-all has to be somewhere on it, or this throws:
 * a page can't be left off the map. A canvas is cheap to draw, so one that
 * depends on the Model, such as the posts there are, is drawn in `update`.
 *
 * **Example** (A blog)
 *
 * ```ts
 * const Canvas = Standard.canvas(BlogRoute, [
 *   [{ at: "Latest", under: ["Post"] }, "Archive", { at: "Topics", under: ["Topic"] }],
 *   ["Saved", "Write"],
 *   ["Display"]
 * ])
 *
 * Navigated: ($, { route }) =>
 *   $.evolve({ route }).viewTransition(Canvas.travel($.model.route, route))
 * ```
 *
 * @since 0.4.0
 */
export const canvas = <R extends Routes>(routes: R, sections: ReadonlyArray<ReadonlyArray<Page<R>>>): Canvas<R> => {
  type Route = { readonly _tag: string; readonly params?: Record<string, unknown> }
  interface Place {
    readonly tag: string
    /** The params of the one address it is, or none when it is every address of the route. */
    readonly params: Record<string, unknown> | undefined
    /** The section, the page in it, and then where it is under each thing it is under. */
    readonly at: ReadonlyArray<number>
  }
  const places: Array<Place> = []
  const draw = (page: Page<R>, at: ReadonlyArray<number>): void => {
    const spot = (typeof page === "object" && "at" in page ? page.at : page) as string | Route
    places.push(
      typeof spot === "string"
        ? { tag: spot, params: undefined, at }
        : { tag: spot._tag, params: spot.params ?? {}, at }
    )
    if (typeof page === "object" && "under" in page)
      (page.under as ReadonlyArray<Page<R>>).forEach((under, index) => draw(under, [...at, index]))
  }
  sections.forEach((pages, section) => pages.forEach((page, index) => draw(page, [section, index])))

  const missing = Object.keys(routes.routes).filter(
    (tag) => tag !== routes.catchAll && !places.some((place) => place.tag === tag)
  )
  if (missing.length > 0) throw new Error(`Standard.canvas: no place for ${missing.join(", ")}`)

  const same = (params: Record<string, unknown>, route: Route): boolean =>
    Object.keys(params).every((name) => params[name] === route.params?.[name])
  const placeOf = (route: Route): Place | undefined =>
    places.find((place) => place.tag === route._tag && place.params !== undefined && same(place.params, route)) ??
    places.find((place) => place.tag === route._tag && place.params === undefined)

  /** Which way two addresses of one route lie: by the first of their params that differs. */
  const byParams = (from: Route, to: Route): -1 | 0 | 1 => {
    for (const segment of segmentsOf(routes.routes[from._tag]?.path ?? "/")) {
      const name = segment === "*" ? "*" : segment.startsWith(":") ? segment.slice(1) : undefined
      if (name === undefined) continue
      const literals = (
        routes.routes[from._tag]?.params[name] as { readonly literals?: ReadonlyArray<unknown> } | undefined
      )?.literals
      const way =
        literals === undefined
          ? inOrder(from.params?.[name], to.params?.[name])
          : signOf(literals.indexOf(to.params?.[name]) - literals.indexOf(from.params?.[name]))
      if (way !== 0) return way
    }
    return 0
  }

  return {
    travel: (from, to) => {
      const a = placeOf(from)
      const b = placeOf(to)
      if (a === undefined || b === undefined) return []
      // Along the line: by section, and in one section by how far under its page each is.
      const across = signOf(b.at[0]! - a.at[0]!) || signOf(b.at.length - a.at.length)
      // Down the page: by the page, each section counted from its top, and under one page by what is under it.
      const down = (): -1 | 0 | 1 => {
        const way = signOf(b.at[1]! - a.at[1]!)
        if (way !== 0 || (across !== 0 && b.at[0] !== a.at[0])) return way
        for (let level = 2; level < Math.min(a.at.length, b.at.length); level++) {
          const under = signOf(b.at[level]! - a.at[level]!)
          if (under !== 0) return under
        }
        return a === b ? byParams(from, to) : 0
      }
      const way = down()
      return [
        ...(across > 0 ? ["forward" as const] : across < 0 ? ["back" as const] : []),
        ...(way > 0 ? ["down" as const] : way < 0 ? ["up" as const] : [])
      ]
    }
  }
}

/** The width of page something is shown at: every column side by side, or all of them collapsed into one. */
export const Only = Schema.Literals(["wide", "narrow"])
export type Only = typeof Only.Type

/** The landmark a region is. */
export const Landmark = Schema.Literals(["section", "header", "main", "footer", "nav", "article", "aside"])
export type Landmark = typeof Landmark.Type

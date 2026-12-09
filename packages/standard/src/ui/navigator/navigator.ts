/**
 * `navigator`: everywhere you can go, at the side of the page, along its top, or along its bottom.
 *
 * @since 0.4.0
 */
import { Effect, Schema, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, content, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { type Icon, iconOf } from "../../standard/icon/icon.ts"
import { tone } from "../../standard/tokens/classes.ts"
import type { Tone } from "../../standard/tokens/tokens.ts"
import control from "../control/control.module.css"
import { swept } from "../control/control.ts"
import { tabs } from "../tabs/tabs.ts"
import styles from "./navigator.module.css"

/** Where a navigator is: at the side of the page, along its top, or along its bottom. */
export const Place = Schema.Literals(["side", "top", "bottom"])
export type Place = typeof Place.Type

/** A page under a place of the navigator. */
export interface Under {
  readonly label: string
  readonly href: string
  /** A pictogram before the label. */
  readonly icon?: Icon
  /** True for the page you are on. */
  readonly current?: boolean
  /**
   * True when the page you are on is under this one, as an article is
   * under a list of articles. Then this page alone is shown in the second
   * layer, as the way back up: the pages beside it are not places to go
   * from where you are.
   */
  readonly above?: boolean
}

/**
 * A place of the navigator. It is a page, with an `href`, or it has pages
 * under it, as `links`: then a press on it goes to the first of them.
 */
export type Destination =
  | {
      readonly label: string
      /** Its pictogram. */
      readonly icon: Icon
      readonly href: string
      /** True for the place you are at, or the one the page you are on is under. */
      readonly current?: boolean
      readonly links?: never
    }
  | {
      readonly label: string
      /** Its pictogram. */
      readonly icon: Icon
      /** The pages under it: the second layer. One of them says `current`. */
      readonly links: ReadonlyArray<Under>
      readonly href?: never
      readonly current?: never
    }

/**
 * The row of pages a narrow window has. A finger or a mouse drags it
 * along, the page that comes to its start opens its name, and letting go
 * goes to that page.
 *
 * It is not a box that scrolls. Where the row is has one cause only:
 *
 *     where it is = where the page you are at puts it + how far a finger has dragged it
 *
 * The first part is worked out from the page you are at and from nothing
 * else: the widths of the pages before it. The second part is nothing at
 * all unless a finger is down on the row: it is set as the finger moves,
 * and every way a finger can leave the row sets it back to nothing, in
 * the same step, before anything else is done.
 *
 * So when no finger is on the row, it is where the page you are at puts
 * it: that page is at its start. There is no other state for it to be
 * in, and nothing to put right afterwards. The browser never moves the
 * row, since there is nothing to scroll, so nothing can take it somewhere
 * else. And the row is never read to find out what page you are at.
 *
 * A page is gone to in one place only: when a finger that has dragged
 * the row lets go, once, to the page nearest where the row was going.
 * What the script does to the row never goes to a page. So going to a
 * page can not be the cause of going to another.
 *
 * If the app does not show the page that was asked for, the page you are
 * at is the same as before, and so the row is where it was before.
 */
const DragAlong = Mount.make("DragAlong", { args: { at: Schema.Number } }, (row: HTMLElement, _args, changes) => {
  const strip = row.firstElementChild
  if (!(strip instanceof HTMLElement)) return Effect.succeed(Component.noop)
  // The page you are at. The only thing the row's place comes from.
  let at = 0
  const pages = () => Array.from(strip.children).filter((child) => child instanceof HTMLElement)
  const way = () => (getComputedStyle(row).direction === "rtl" ? -1 : 1)
  // How wide a page is with its name open, whatever its name is doing now: itself less the room its name has, and the name in full.
  const wide = (page: HTMLElement): number => {
    const name = page.lastElementChild
    const said = name?.firstElementChild
    return name instanceof HTMLElement && said instanceof HTMLElement
      ? page.offsetWidth - name.offsetWidth + said.scrollWidth
      : page.offsetWidth
  }
  // How far along the strip each page starts, when every page before it has its name open. It comes from the names, not from where anything is now.
  const starts = (): ReadonlyArray<number> =>
    pages().reduce<ReadonlyArray<number>>(
      (found, page, index, all) => {
        const before = all[index - 1]
        return index === 0 || before === undefined ? [0] : [...found, (found.at(-1) ?? 0) + wide(before)]
      },
      [0]
    )
  // Where the page you are at puts the row. `still` puts it there with no movement, as the first time.
  const rest = (still: boolean) => {
    if (still) {
      row.toggleAttribute("data-still", true)
      requestAnimationFrame(() => row.toggleAttribute("data-still", false))
    }
    strip.style.setProperty("--s-ui-rest", `${starts()[at] ?? 0}px`)
  }
  // The page whose start is nearest a point that far along the strip.
  const nearest = (along: number): number =>
    starts().reduce(
      (best, start, index, all) => (Math.abs(start - along) < Math.abs((all[best] ?? 0) - along) ? index : best),
      0
    )
  // While a finger drags the row: the names up to the page at its start are open, and the ones after it are closed.
  const show = (last: number | undefined) =>
    pages().forEach((page, index) => {
      page.toggleAttribute("data-open", last !== undefined && index <= last)
      page.toggleAttribute("data-shut", last !== undefined && index > last)
    })

  const follow = Stream.runForEach(changes, (args) =>
    Effect.sync(() => {
      const first = !row.hasAttribute("data-live")
      row.toggleAttribute("data-live", true)
      at = args.at
      rest(first)
    })
  )

  const drag = Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        // The finger that is down, where it came down, how far it has dragged the row, and where it was a moment ago.
        let finger: number | undefined
        let from = 0
        let dragged = 0
        let moved = false
        let seen: ReadonlyArray<{ readonly x: number; readonly at: number }> = []
        // The press that a browser sends after a drag is not a press.
        let swallow = false
        const down = (event: PointerEvent) => {
          if (finger !== undefined || (event.pointerType === "mouse" && event.button !== 0)) return
          finger = event.pointerId
          from = event.clientX
          dragged = 0
          moved = false
          seen = []
        }
        const move = (event: PointerEvent) => {
          if (event.pointerId !== finger) return
          const by = (event.clientX - from) * way()
          // A finger that has hardly moved is pressing, not dragging.
          if (!moved && Math.abs(by) < 8) return
          if (!moved) {
            moved = true
            // The row has the finger from here on, wherever it goes: so it is always told when the finger leaves.
            row.setPointerCapture(event.pointerId)
            row.toggleAttribute("data-held", true)
          }
          const all = starts()
          const here = all[at] ?? 0
          // No further than the first page and the last.
          dragged = Math.min(here, Math.max(here - (all.at(-1) ?? 0), by))
          const now = performance.now()
          seen = [...seen.filter((was) => now - was.at < 100), { x: dragged, at: now }]
          strip.style.setProperty("--s-ui-drag", `${dragged}px`)
          show(nearest(here - dragged))
        }
        // Every way a finger leaves the row comes here. The row is given back to the page you are at first, and only then is a page gone to.
        const end = (event: PointerEvent, go: boolean) => {
          if (event.pointerId !== finger) return
          finger = undefined
          if (!moved) return
          const first = seen[0]
          const last = seen.at(-1)
          // How much further it would have gone by itself: as far as it goes in an eighth of a second at the speed it had.
          const coast =
            first === undefined || last === undefined || last.at - first.at < 16 || performance.now() - last.at > 100
              ? 0
              : ((last.x - first.x) / (last.at - first.at)) * 120
          const chosen = nearest((starts()[at] ?? 0) - dragged - coast)
          dragged = 0
          moved = false
          strip.style.removeProperty("--s-ui-drag")
          row.toggleAttribute("data-held", false)
          show(undefined)
          if (go && chosen !== at) pages()[chosen]?.click()
          swallow = true
          setTimeout(() => {
            swallow = false
          }, 0)
        }
        const up = (event: PointerEvent) => end(event, true)
        const cancel = (event: PointerEvent) => end(event, false)
        const press = (event: MouseEvent) => {
          if (!swallow || !event.isTrusted) return
          event.preventDefault()
          event.stopPropagation()
        }
        // The names load their typeface after the row is first put: it is put again whenever the strip changes size.
        const sized = new ResizeObserver(() => rest(true))
        sized.observe(strip)
        row.addEventListener("pointerdown", down, { passive: true })
        row.addEventListener("pointermove", move, { passive: true })
        row.addEventListener("pointerup", up, { passive: true })
        row.addEventListener("pointercancel", cancel, { passive: true })
        row.addEventListener("click", press, { capture: true })
        return () => {
          sized.disconnect()
          row.removeEventListener("pointerdown", down)
          row.removeEventListener("pointermove", move)
          row.removeEventListener("pointerup", up)
          row.removeEventListener("pointercancel", cancel)
          row.removeEventListener("click", press, { capture: true })
        }
      }),
      (stop) => Effect.sync(stop)
    )
  ).pipe(Stream.runDrain)

  return Effect.all([follow, drag], { concurrency: "unbounded", discard: true }).pipe(Effect.as(Component.noop))
})

export const navigator = <Msg>(h: Html.H<Msg>) => ({
  /**
   * The navigator, and the page it leads you round. It has one layer: the
   * places of the app, each by its pictogram and its name, and each a
   * link. One press goes there. The current place is a block of the
   * accent, the app's one colour. A place you are not at is in the text's
   * colour: only what is active is in colour. In a change of place the
   * block goes from the place you left to the one you reached, in step
   * with the page, and no name moves.
   *
   * Give it the few places the whole app is made of: five at most, which
   * is what the bottom of a narrow window has room for.
   *
   * It may have a second layer. A place that has pages under it gives
   * them as `links`, in place of an `href`: a press on the place goes to
   * the first of them. While you are at one of them, they are all at the
   * top of the page, and the navigator puts them there. In a wide window
   * they are `tabs`, each a link. A narrow window has no room for all
   * their names: there they are a row, each by its pictogram. The one
   * you are at is at the start of the row, a block of the accent with
   * its name open. Drag the row, and the page that comes to its start
   * opens its name; let go there, or press a page, and you go to it.
   * There is no list behind a button.
   *
   * A page that is under one of those, as an article is under a list of
   * articles, says `above` on the one it is under. Then that one alone
   * is shown, as the way back up.
   *
   * `place` says where it is. At the `"side"` it is one column down the
   * edge where the page starts, always there and always as wide. Along
   * the `"top"` the places are a row. Along the `"bottom"`, where a thumb
   * is, they are a row of tabs. A narrow window always has it along the
   * bottom, whatever is asked for.
   *
   * At the start of the bar is `home`: a link to the page the app starts
   * at. It is a pictogram of a house, or with a `brand`, the app's mark
   * and name.
   *
   * Along the bottom the tabs have no room for a `brand` or an `action`.
   * There, and so in every narrow window, a navigator with either has a
   * bar along the top of the page as well: the mark and the name at its
   * start, and the action at its end.
   *
   * At the end of the navigator is its `action`, if it has one: the one
   * thing the app is most for, such as writing a message. It is a block
   * of the text's colour, as a primary button is, with a pictogram and
   * its name: at the foot of the column at the side, and at the end of
   * the row along the top. A narrow window has it at the end of the bar
   * along its top. It is a
   * link with an `href`, or a button with `onPress`. There is no button
   * that goes back: the browser has one, and so has the device.
   *
   * A `dialog` is never over the navigator: it is in the part of the
   * window that is not the navigator's, and comes in from the edge of
   * that. Going to a place moves the new view in as the old one moves
   * out, under the navigator, which stays as it is.
   *
   * It keeps nothing, and the Model keeps nothing for it. Its children
   * are the page. Give `toasts` as the last of them.
   */
  navigator: <R = never>(
    options: {
      readonly label: string
      /** The places of the app: five at most. */
      readonly links: ReadonlyArray<Destination>
      /** The link to the page the app starts at, at the start of the bar. */
      readonly home: {
        /** The link's name, for anyone who can't see its pictogram. */
        readonly label: string
        readonly href: string
      }
      /**
       * Whose app this is: a mark and a name, at the start of the bar, in
       * place of the house. It is the link to the page the app starts at.
       * The mark is a picture, or a pictogram, or, with neither, a square
       * of the accent.
       * Along the bottom it is in the bar along the top.
       */
      readonly brand?: { readonly name: string; readonly icon?: Icon; readonly src?: string }
      /**
       * The one thing the app is most for, at the end of the navigator: a
       * block of the text's colour, with a pictogram and its name. A link
       * with an `href`, or a button with `onPress`.
       */
      readonly action?:
        | { readonly label: string; readonly icon: Icon; readonly href: string; readonly onPress?: never }
        | { readonly label: string; readonly icon: Icon; readonly onPress: Msg; readonly href?: never }
      readonly place?: Place
      readonly tone?: Tone
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const { action, brand } = options
    // The one thing the app is most for: at the end of the bar of a wide window, and of the bar along the top of a narrow one.
    const act = () => {
      if (action === undefined) return false
      const said = [iconOf(h, action.icon), h.span.class(styles["nav-name"]).children(action.label)]
      return action.href !== undefined
        ? h.a.class(control.control, styles["nav-cell"], styles["nav-action"]).attr("href", action.href).children(said)
        : h.button
            .class(control.control, styles["nav-cell"], styles["nav-action"])
            .attr("type", "button")
            .on("click", action.onPress)
            .children(said)
    }
    // The app's mark and its name.
    const sign = (of: NonNullable<typeof brand>) => [
      h.span
        .class(styles["nav-mark"])
        .attr("aria-hidden", "true")
        .children(
          of.src !== undefined ? h.img.attr("src", of.src).attr("alt", "") : of.icon !== undefined && iconOf(h, of.icon)
        ),
      h.span.class(styles["nav-name"]).children(of.name)
    ]
    const place = options.place ?? "side"
    // Where a press on a place goes: to the place, or to the first of the pages under it.
    const hrefOf = (link: Destination): string => link.href ?? link.links[0]?.href ?? options.home.href
    const at = (link: Destination): boolean =>
      link.links === undefined
        ? link.current === true
        : link.links.some((under) => under.current === true || under.above === true)
    // The second layer: the pages under the place you are at, when it has more than one.
    const here = options.links.find((link) => at(link))
    const all = here?.links !== undefined && here.links.length > 1 ? here.links : undefined
    // On a page under one of them, that one alone: the way back up.
    const up = all?.find((under) => under.above === true)
    const pages = up === undefined ? all : [up]
    const second = () => {
      if (here === undefined || pages === undefined) return false
      const current = up ?? pages.find((under) => under.current === true)
      return h.div.class(styles["nav-under"]).children(
        // A wide window: tabs, each a link.
        h.div.class(styles["nav-under-tabs"]).children(
          content(
            tabs(h).tabs({
              label: here.label,
              items: pages.map((under) => ({ ...under, current: under === current }))
            })
          )
        ),
        // A narrow window: the pages in a row that is dragged along. Each has its pictogram and its name, and is a link.
        // The page you are at is at the start of the row, with its name open; the pages before it are past the edge of the window.
        h.nav
          .class(styles["nav-under-row"])
          .attr("aria-label", here.label)
          .onMount(DragAlong({ at: current === undefined ? 0 : Math.max(0, pages.indexOf(current)) }))
          .children(
            h.div.class(styles["nav-under-strip"]).children(
              pages.map((under) =>
                // Every page is the same element whether you are at it or not, so that it can open and close by degrees.
                h.a
                  .class(
                    control.control,
                    styles["nav-under-item"],
                    under === current && styles["nav-under-here"],
                    // With no pictogram, its name is all there is to see of it.
                    under.icon === undefined && styles["nav-under-plain"]
                  )
                  .attr("href", under.href)
                  .attr("draggable", "false")
                  .attr("aria-current", under === current && up === undefined ? "page" : undefined)
                  .children(
                    under.icon !== undefined && iconOf(h, under.icon),
                    h.span.class(styles["nav-under-name"]).children(h.span.children(under.label))
                  )
              )
            )
          )
      )
    }
    // The places, in the bar of a wide window or among the tabs along the bottom, and the block that marks the current one.
    const cells = () =>
      swept(
        h,
        styles["nav-places"],
        // Put again when the place changes, and when the navigator is given another edge.
        `${here === undefined ? "" : hrefOf(here)} ${place}`,
        options.links.map((link) =>
          h.a
            .class(control.control, styles["nav-cell"])
            .attr("href", hrefOf(link))
            .attr("aria-current", at(link) ? "page" : undefined)
            .children(iconOf(h, link.icon), h.span.class(styles["nav-name"]).children(link.label))
        ),
        options.links.map((link) =>
          h.div
            .class(control.control, styles["nav-cell"])
            .children(iconOf(h, link.icon), h.span.class(styles["nav-name"]).children(link.label))
        )
      )
    return node(
      h.div
        .class(
          styles.shell,
          // Along the bottom is how the stylesheet has it until told otherwise.
          place !== "bottom" && styles[`place-${place}`]
        )
        .children(
          h.nav
            .class(styles.navigator, options.tone !== undefined && tone(options.tone))
            .attr("aria-label", options.label)
            .children(
              h.div.class(styles["nav-bar"]).children(
                h.a
                  .class(control.control, styles["nav-home"], brand !== undefined && styles["nav-brand"])
                  .attr("href", options.home.href)
                  .attr("aria-label", options.home.label)
                  .children(brand === undefined ? iconOf(h, "home") : sign(brand)),
                // The app's mark is not one of the places to go: a rule sets it apart from them.
                brand !== undefined && h.div.class(styles["nav-rule"]).attr("aria-hidden", "true"),
                cells(),
                act()
              ),
              h.div.class(styles["nav-tabs"]).children(cells())
            ),
          // The bar along the top of a narrow window. A wide one has what is in it in its own bar.
          (brand !== undefined || action !== undefined) &&
            h.div
              .class(styles["nav-top"], options.tone !== undefined && tone(options.tone))
              .children(
                brand !== undefined &&
                  h.a
                    .class(control.control, styles["nav-sign"])
                    .attr("href", options.home.href)
                    .attr("aria-label", options.home.label)
                    .children(sign(brand)),
                act()
              ),
          h.div.class(styles["shell-body"]).children(second(), inner(children))
        )
    )
  }
})

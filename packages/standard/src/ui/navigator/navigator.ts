/**
 * `navigator`: everywhere you can go, at the side of the page, along its top, or along its bottom.
 *
 * @since 0.4.0
 */
import { Effect, Queue, Schema, Stream } from "effect"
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
 * What happens to the row of pages: it moves, it comes to rest, a finger
 * holds it or lets go of it, or a hand turns a wheel or presses a key to
 * move it.
 */
type Done = "moved" | "rested" | "held" | "let" | "turned"

/** Everything a hand does to the row of pages. A browser that does not say when a scroll has ended is taken to have ended it a moment after the last move. */
const hand = (row: HTMLElement): Stream.Stream<Done> =>
  Stream.callback<Done>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const says = "onscrollend" in row
        let wait: ReturnType<typeof setTimeout> | undefined
        const moved = () => {
          Queue.offerUnsafe(queue, "moved")
          if (says) return
          clearTimeout(wait)
          wait = setTimeout(() => Queue.offerUnsafe(queue, "rested"), 160)
        }
        const rested = () => Queue.offerUnsafe(queue, "rested")
        const held = () => Queue.offerUnsafe(queue, "held")
        const let_ = () => Queue.offerUnsafe(queue, "let")
        const turned = () => Queue.offerUnsafe(queue, "turned")
        row.addEventListener("scroll", moved, { passive: true })
        row.addEventListener("scrollend", rested, { passive: true })
        row.addEventListener("touchstart", held, { passive: true })
        row.addEventListener("touchend", let_, { passive: true })
        row.addEventListener("touchcancel", let_, { passive: true })
        row.addEventListener("wheel", turned, { passive: true })
        row.addEventListener("keydown", turned, { passive: true })
        return () => {
          clearTimeout(wait)
          row.removeEventListener("scroll", moved)
          row.removeEventListener("scrollend", rested)
          row.removeEventListener("touchstart", held)
          row.removeEventListener("touchend", let_)
          row.removeEventListener("touchcancel", let_)
          row.removeEventListener("wheel", turned)
          row.removeEventListener("keydown", turned)
        }
      }),
      (stop) => Effect.sync(stop)
    )
  )

/**
 * The row of pages a narrow window has: it is scrolled along, and the
 * page that is at its start is the one that is chosen.
 *
 * The page at the start of the row has its name open, and so has every
 * page before it, which is past the edge of the window. So nothing that
 * is seen moves when a name opens: it opens towards the end of the row.
 *
 * Two things move the row, and they are kept apart. A hand moves it: a
 * finger, a wheel or a key. When a row that a hand moved comes to rest
 * with no finger on it, the page at its start is gone to, as if it had
 * been pressed. And the script moves it: when the page changes, the row
 * is put with the page you are now at at its start. A row the script
 * moved goes to no page, whatever it comes to rest at. So going to a page
 * can never be the cause of going to another.
 */
const ChooseByScroll = Mount.make(
  "ChooseByScroll",
  { args: { at: Schema.Number } },
  (row: HTMLElement, _args, changes) => {
    // The page you are at, a page the row is on its way to, whether a finger is on the row, and whether a hand has moved it since it was last at rest.
    let at = 0
    let goal: number | undefined
    let held = false
    let byHand = false
    const pages = () => Array.from(row.children).filter((child) => child instanceof HTMLElement)
    // How far a page is from the start of the row, where the page's margin ends.
    const from = (page: Element): number => {
      const style = getComputedStyle(row)
      const frame = row.getBoundingClientRect()
      const box = page.getBoundingClientRect()
      return style.direction === "rtl"
        ? frame.right - Number.parseFloat(style.paddingRight) - box.right
        : box.left - frame.left - Number.parseFloat(style.paddingLeft)
    }
    const near = (): number =>
      pages().reduce((best, page, index, all) => {
        const other = all[best]
        return other === undefined || Math.abs(from(page)) < Math.abs(from(other)) ? index : best
      }, 0)
    // Open the name of the page at the start, and of every one before it. On the way to a page, those before that one are open already.
    const mark = () => {
      const last = near()
      pages().forEach((page, index) =>
        page.toggleAttribute("data-open", index <= last || (goal !== undefined && index < goal))
      )
    }
    const go = (first: boolean) => {
      const page = pages()[at]
      if (page === undefined) return
      // It is the script that moves the row now: where it comes to rest chooses nothing.
      byHand = false
      // The names before it open at once, with nothing seen of it: how far the row has to go is then known.
      row.toggleAttribute("data-still", true)
      goal = at
      mark()
      const by = from(page) * (getComputedStyle(row).direction === "rtl" ? -1 : 1)
      requestAnimationFrame(() => row.toggleAttribute("data-still", false))
      // It is there already, as it is after a hand has put it there: nothing is asked of the row.
      if (Math.abs(by) < 1) {
        goal = undefined
        mark()
        return
      }
      const still = first || matchMedia("(prefers-reduced-motion: reduce)").matches
      row.scrollBy({ left: by, behavior: still ? "instant" : "smooth" })
      if (still) {
        goal = undefined
        mark()
      }
    }
    const follow = Stream.runForEach(changes, (args) =>
      Effect.sync(() => {
        const first = !row.hasAttribute("data-live")
        row.toggleAttribute("data-live", true)
        at = args.at
        go(first)
      })
    )
    const choose = Stream.runForEach(hand(row), (done) =>
      Effect.sync(() => {
        if (done === "held") {
          held = true
          byHand = true
        } else if (done === "turned") byHand = true
        else if (done === "let") held = false
        else if (done === "moved") mark()
        else if (!held) {
          // At rest, with no finger on it.
          goal = undefined
          mark()
          const chosen = near()
          const hand = byHand
          byHand = false
          // A hand let go of it at another page: that page is gone to, as if it had been pressed.
          if (hand && chosen !== at) pages()[chosen]?.click()
        }
      })
    )
    return Effect.all([follow, choose], { concurrency: "unbounded", discard: true }).pipe(Effect.as(Component.noop))
  }
)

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
   * their names: there they are a row that is scrolled along, each by
   * its pictogram. The one at the start of the row has its name open, and
   * the one you are at is a block of the accent. Scroll the row, and the
   * page that comes to its start opens its name; let go there, or press
   * a page, and you go to it. There is no list behind a button.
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
        // A narrow window: the pages in a row that is scrolled along. Each has its pictogram and its name, and is a link.
        // The page at the start of the row has its name open; letting go of the row there goes to it, as a press does.
        h.nav
          .class(styles["nav-under-row"])
          .attr("aria-label", here.label)
          .onMount(ChooseByScroll({ at: current === undefined ? 0 : Math.max(0, pages.indexOf(current)) }))
          .children(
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
                .attr("aria-current", under === current && up === undefined ? "page" : undefined)
                .children(
                  under.icon !== undefined && iconOf(h, under.icon),
                  h.span.class(styles["nav-under-name"]).children(h.span.children(under.label))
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

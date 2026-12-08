/**
 * `navigator`: everywhere you can go, at the side of the page, along its top, or along its bottom.
 *
 * @since 0.4.0
 */
import { Effect, Queue, Schema, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { type Icon, iconOf, leading } from "../../standard/icon/icon.ts"
import { tone } from "../../standard/tokens/classes.ts"
import type { Colour, Tone } from "../../standard/tokens/tokens.ts"
import control from "../control/control.module.css"
import { line } from "../control/control.ts"
import styles from "./navigator.module.css"

/** Where a navigator is: at the side of the page, along its top, or along its bottom. */
export const Place = Schema.Literals(["side", "top", "bottom"])
export type Place = typeof Place.Type

/**
 * How a navigator is held in its window: docked, with room of its own,
 * which is what one at the side is; in front of the page as a sheet, which
 * is what one along the bottom is; or hanging in front of it as a menu
 * does, which is what one along the top is.
 */
export const Hold = Schema.Literals(["docked", "sheet", "menu"])
export type Hold = typeof Hold.Type

/**
 * Keeps the current place in view in a navigator whose list is longer than
 * its pane: whenever that place changes, or the pane is opened, its list
 * scrolls just far enough to show it. Only the list scrolls, never the
 * page.
 */
const ShowCurrentPlace = Mount.make(
  "ShowCurrentPlace",
  { args: { at: Schema.String } },
  (pane: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, () =>
      Effect.sync(() => {
        const place = pane.querySelector(`[aria-current="page"]`)
        const list = place?.closest(`.${styles["nav-list"]}`)
        if (place === null || list === null || list === undefined) return
        const room = list.getBoundingClientRect()
        const row = place.getBoundingClientRect()
        if (row.top < room.top || row.bottom > room.bottom) {
          list.scrollTop += row.top - room.top - (room.height - row.height) / 2
        }
        if (row.left < room.left || row.right > room.right) {
          list.scrollLeft += row.left - room.left - (room.width - row.width) / 2
        }
      })
    ).pipe(Effect.as(Component.noop))
)

/** Every time the size of the page changes, or the shell is given another place. */
const changed = (page: Element, shell: Element): Stream.Stream<void> =>
  Stream.callback<void>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const say = () => Queue.offerUnsafe(queue, undefined)
        const size = new ResizeObserver(say)
        const place = new MutationObserver(say)
        size.observe(page)
        place.observe(shell, { attributes: true, attributeFilter: ["class"] })
        return { size, place }
      }),
      ({ size, place }) =>
        Effect.sync(() => {
          size.disconnect()
          place.disconnect()
        })
    )
  )

/**
 * Says on the root where the navigator is. A change of view turns on the
 * navigator's post, and all it can read is what the root says. But where
 * the navigator is comes from how wide the page is, not the window: the
 * window can be wider by its scroll bar. Only the shell knows, as
 * `--s-ui-where`. This puts that on the root whenever the page changes
 * size or the shell is given another place, and takes it off when the
 * shell goes.
 */
const sayWhere = (page: HTMLElement): Effect.Effect<void> => {
  const shell = page.parentElement
  if (shell === null) return Effect.void
  const root = document.documentElement
  return changed(page, shell).pipe(
    Stream.runForEach(() =>
      Effect.sync(() => {
        const where = getComputedStyle(shell).getPropertyValue("--s-ui-where").trim()
        root.classList.toggle(styles["turn-side"], where === "side")
        root.classList.toggle(styles["turn-top"], where === "top")
      })
    ),
    Effect.ensuring(Effect.sync(() => root.classList.remove(styles["turn-side"], styles["turn-top"])))
  )
}

/**
 * Says how far down the page the top of the window is, whenever that
 * changes. The stylesheet needs it to turn the page away from what comes in
 * front of it: the page turns on a line across the window, and is seen from in
 * front of the middle of the window, wherever it is scrolled to. It also
 * says on the root where the navigator is.
 *
 * It is worked out from where the shell is. The shell does not turn; the
 * page does, and a turned page is not where it was laid out.
 */
const FollowTheWindow = Mount.make("FollowTheWindow", { args: {} }, (page: HTMLElement) =>
  Stream.mergeAll(
    [
      Stream.succeed(undefined),
      Stream.fromEventListener(window, "scroll", { capture: true, passive: true }),
      Stream.fromEventListener(window, "resize", { passive: true })
    ],
    { concurrency: "unbounded" }
  ).pipe(
    Stream.runForEach(() =>
      Effect.sync(() => {
        const shell = page.parentElement
        if (shell === null) return
        const top = shell.getBoundingClientRect().top + page.offsetTop - shell.offsetTop
        page.style.setProperty("--s-ui-seen", `${-top}px`)
      })
    ),
    (follow) => Effect.all([follow, sayWhere(page)], { concurrency: "unbounded", discard: true }),
    Effect.as(Component.noop)
  )
)

/**
 * Along the top, the pane hangs under the group that is shown. Where the
 * browser can't hang it from the group, this says where to put the pane:
 * as far along the navigator as the start of the group, or, where there is
 * no room after that, as the end of the group less the pane. It looks again
 * whenever the pane opens or shows another group, and while it is open,
 * when the window changes size or anything is scrolled. It does not look
 * while the pane is closed, so a pane that turns out stays where it was.
 */
const HangUnderGroup = Mount.make(
  "HangUnderGroup",
  { args: { open: Schema.Boolean, shown: Schema.Number } },
  (pane: HTMLElement, _args, changes) =>
    CSS.supports("anchor-name", "--s-ui-group")
      ? Effect.succeed(Component.noop)
      : changes.pipe(
          Stream.switchMap(({ open }) =>
            open
              ? Stream.mergeAll(
                  [
                    Stream.succeed(undefined),
                    Stream.fromEventListener(window, "resize", { passive: true }),
                    Stream.fromEventListener(window, "scroll", { capture: true, passive: true })
                  ],
                  { concurrency: "unbounded" }
                )
              : Stream.empty
          ),
          Stream.runForEach(() =>
            Effect.sync(() => {
              const group = pane.parentElement?.querySelector(`.${styles["nav-bar"]} > [aria-pressed="true"]`)
              const room = pane.offsetParent
              if (group === null || group === undefined || !(room instanceof HTMLElement)) return
              // What the stylesheet works out where it can: from the start of the group, or, when that would go past the end of the navigator, from the end of the group.
              const left = room.getBoundingClientRect().left + room.clientLeft
              const right = left + room.clientWidth
              const at = group.getBoundingClientRect()
              const rtl = getComputedStyle(room).direction === "rtl"
              const start = rtl ? right - at.right : at.left - left
              const end = rtl ? right - at.left : at.right - left
              const hang = start + pane.offsetWidth > room.clientWidth ? end - pane.offsetWidth : start
              pane.style.setProperty("--s-ui-hang", `${hang}px`)
            })
          ),
          Effect.as(Component.noop)
        )
)

/**
 * Says when the navigator is left: when a press, or the focus, lands on
 * something that is not in it. It says how the navigator is held in the
 * window, as a press on a group does. It listens only while there is
 * something to put back: a group shown that the current place is not in,
 * or places that are open. And of open places at the side it says
 * nothing, because those stay.
 */
const TellWhenLeft = Mount.makeStream(
  "TellWhenLeft",
  { args: { away: Schema.Boolean, open: Schema.Boolean, hold: Hold } },
  (shell: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.switchMap(({ away, hold, open }) =>
        away || open
          ? Stream.merge(
              // A press does not always move the focus: in some browsers a button that is pressed does not take it.
              Stream.fromEventListener<Event>(document, "pointerdown", { capture: true, passive: true }),
              Stream.fromEventListener<Event>(document, "focusin", { passive: true })
            ).pipe(
              Stream.filter(({ target }) => {
                const bar = shell.querySelector(`.${styles.navigator}`)
                return bar !== null && target instanceof Element && !bar.contains(target)
              }),
              // A window that has the tabs along its bottom holds it as a sheet, whatever was asked for.
              Stream.map((): Hold => {
                const tabs = shell.querySelector(`.${styles["nav-tabs"]}`)
                return tabs !== null && tabs.getClientRects().length > 0 ? "sheet" : hold
              }),
              Stream.filter((as) => away || as !== "docked")
            )
          : Stream.never
      )
    )
)

export const navigator = <Msg>(h: Html.H<Msg>) => ({
  /**
   * The navigator, and the page it leads you round. It has two layers.
   * First the groups, each by its pictogram and its name. Then the places
   * of the group that is shown. The group shown and its places are a block
   * of colour: the group's colour if it was given one, the accent if not.
   * A group that is not shown has its pictogram and name written in that
   * colour. The current place is the two colours swapped.
   *
   * `place` says where it is. Along the `"top"`, the groups are a row and
   * the places hang under the group that is shown, in a list read
   * downwards. Along the `"bottom"`, where a thumb is, the groups are a
   * row of tabs and the places turn up over it. A narrow window always
   * has it along the bottom, whatever is asked for.
   *
   * At the `"side"` it is one column down the edge where the page starts,
   * always there and always as wide, and its two layers are not side by
   * side: they are one in front of the other, as the leaves of a door
   * are. The groups are the layer behind. Pressing a group turns its
   * places in over them, on the edge of the window, and at their head is
   * the row that goes back: it turns them out again, and the groups are
   * there as they were.
   *
   * At the start of the bar is `home`: a link to the page the app starts
   * at. It is a pictogram of a house, or with a `brand`, the app's mark
   * and name. With a `back`, the button that goes back is before it, in
   * the corner where the page starts.
   *
   * Along the bottom the tabs have no room for either. There, and so in
   * every narrow window, a navigator with a `back` or a `brand` has a bar
   * along the top of the page as well, with the two in it.
   *
   * Until `open` is true only the groups are there. Pressing a group shows
   * its places and goes nowhere: have the Model open the navigator on
   * `onShow`. `onClose` is sent when the places are to go: by the row that
   * goes back at the side, and by pressing the group that is shown along
   * the top and the bottom. Both are told how the navigator is held in the
   * window they were pressed in: `"docked"` at the side, where it has its
   * own room; a `"sheet"` along the bottom; a `"menu"` along the top,
   * where it hangs in front of the page.
   *
   * `onLeave` is sent when a press or the focus lands outside the
   * navigator, while it shows a group that the current place is not in,
   * or while its places are in front of the page as a sheet or a menu.
   * Have the Model show the group of the current place again, and close
   * the navigator unless it is docked.
   *
   * The navigator is the post of a revolving door, and the page is a leaf
   * of that door. Whenever something is in front of the page (the places
   * as a sheet or a menu, a `sheet` or a `dialog`), the page turns away by
   * 15 degrees on the edge of the window the navigator is at, and what
   * comes in turns in on the same line. Its far edge goes back from the
   * window, so it is seen smaller there, and the further back a part of
   * it is, the more of the page's ground it takes: paler in the light
   * scheme, darker in the dark scheme. It turns back when nothing is in
   * front of it.
   *
   * Going to a place is always the same movement: the new view turns in
   * as the old one turns away. Docked, leave the navigator as it is. As a
   * sheet or a menu, close it in the same update: its places were in
   * front of the old view, and go with it.
   *
   * The Model keeps which group is `shown`, and whether it is `open`. Its
   * children are the page. Give `toasts` as the last of them.
   */
  navigator: <R = never>(
    options: {
      readonly label: string
      readonly groups: ReadonlyArray<{
        readonly label: string
        /** Its pictogram. */
        readonly icon: Icon
        readonly colour?: Colour
        readonly links: ReadonlyArray<{
          readonly label: string
          readonly href: string
          readonly icon?: Icon
          readonly current?: boolean
        }>
      }>
      /** The index of the group whose places are in the pane. */
      readonly shown: number
      readonly onShow: (index: number, as: Hold) => Msg
      readonly open?: boolean
      /** Sent when the places are to go, with how the navigator is held in the window it was pressed in. */
      readonly onClose: (as: Hold) => Msg
      /**
       * Sent when a press or the focus lands outside the navigator, while
       * it shows a group that the current place is not in, or while its
       * places are open as a sheet or a menu. It is told how the navigator
       * is held, as `onClose` is. Have the Model show the group of the
       * current place again, and close the navigator unless it is docked.
       */
      readonly onLeave?: (as: Hold) => Msg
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
       * of colour: its colour if it was given one, the accent if not.
       * Along the bottom it is in the bar along the top.
       */
      readonly brand?: { readonly name: string; readonly icon?: Icon; readonly src?: string; readonly colour?: Colour }
      /**
       * The button that goes back: an arrow, in the corner where the page
       * starts. Where it goes is the Model's to say; usually to the page
       * you were on before.
       */
      readonly back?: {
        /** The button's name, for anyone who can't see its pictogram. */
        readonly label: string
        readonly onPress: Msg
        /** True when there is nowhere to go back to: no page before this one, or one that is not the app's. */
        readonly disabled?: boolean
      }
      readonly place?: Place
      readonly tone?: Tone
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const id = h.id("s-ui-navigator")
    const open = options.open === true
    const { back, brand } = options
    // The button that goes back: in the bar of a wide window, and in the bar along the top of a narrow one.
    const goBack = () =>
      back !== undefined &&
      h.button
        .class(control.control, styles["nav-back"])
        .attr("type", "button")
        .attr("aria-label", back.label)
        .disabled(back.disabled === true)
        .on("click", back.onPress)
        .children(iconOf(h, "arrow-back"))
    // The app's mark and its name.
    const sign = (of: NonNullable<typeof brand>) => [
      h.span
        .class(styles["nav-mark"], line(of.colour))
        .attr("aria-hidden", "true")
        .children(
          of.src !== undefined ? h.img.attr("src", of.src).attr("alt", "") : of.icon !== undefined && iconOf(h, of.icon)
        ),
      h.span.class(styles["nav-name"]).children(of.name)
    ]
    const place = options.place ?? "side"
    // At the side it has its own room. Along the bottom it is a sheet, and along the top it hangs over the page.
    const hold: Hold = place === "side" ? "docked" : place === "top" ? "menu" : "sheet"
    const here = options.groups[options.shown]
    // The group the current place is in. With no current place there is none.
    const home = options.groups.findIndex((group) => group.links.some((link) => link.current === true))
    const { onLeave } = options
    // A group, in the bar of a wide window or among the tabs along the bottom. Each says how the window it is in holds the navigator.
    const cells = (as: Hold) =>
      options.groups.map((group, index) =>
        h.button
          .class(control.control, styles["nav-cell"], line(group.colour))
          .attr("type", "button")
          .attr("aria-controls", id)
          .attr("aria-pressed", index === options.shown ? "true" : "false")
          // The group that is shown, pressed while it is open, closes it.
          .on("click", open && index === options.shown ? options.onClose(as) : options.onShow(index, as))
          // Along the top, once it is open, a mouse that comes onto another group shows it, the way a menu bar does. A finger has to press.
          .on("pointerenter", ({ pointerType }) =>
            as === "menu" && open && index !== options.shown && pointerType === "mouse"
              ? options.onShow(index, as)
              : undefined
          )
          .children(iconOf(h, group.icon), h.span.class(styles["nav-name"]).children(group.label))
      )
    return node(
      h.div
        .class(
          styles.shell,
          // Along the bottom is how the stylesheet has it until told otherwise.
          place !== "bottom" && styles[`place-${place}`],
          open && styles["state-open"]
        )
        .onMount(
          TellWhenLeft({
            away: onLeave !== undefined && home >= 0 && home !== options.shown,
            open: onLeave !== undefined && open,
            hold
          }).pipe(Mount.map((as) => (onLeave === undefined ? Component.noop : onLeave(as))))
        )
        .children(
          h.nav
            .class(styles.navigator, options.tone !== undefined && tone(options.tone))
            .attr("aria-label", options.label)
            .onMount(
              ShowCurrentPlace({
                // Looked for again whenever the place changes, and whenever the pane is opened or shows another group.
                at: `${options.groups.flatMap((group) => group.links).find((link) => link.current === true)?.href ?? ""} ${open} ${options.shown}`
              })
            )
            .children(
              h.div.class(styles["nav-bar"]).children(
                goBack(),
                h.a
                  .class(control.control, styles["nav-home"], brand !== undefined && styles["nav-brand"])
                  .attr("href", options.home.href)
                  .attr("aria-label", options.home.label)
                  .children(brand === undefined ? iconOf(h, "home") : sign(brand)),
                // The app's mark is not one of the places to go: a rule sets it apart from them.
                brand !== undefined && h.div.class(styles["nav-rule"]).attr("aria-hidden", "true"),
                cells(hold)
              ),
              h.div.class(styles["nav-tabs"]).children(cells("sheet")),
              h.div
                .class(styles["nav-pane"])
                .attr("id", id)
                .onMount(HangUnderGroup({ open, shown: options.shown }))
                .children(
                  // At the side, the row that goes back to the groups: the places turn out, and the groups are there as they were.
                  here !== undefined &&
                    h.button
                      .class(control.control, styles["nav-up"], line(here.colour))
                      .attr("type", "button")
                      .on("click", options.onClose(hold))
                      .children(iconOf(h, "arrow-back"), h.span.class(styles["nav-name"]).children(here.label)),
                  options.groups.map((group, index) => {
                    const name = (link: { readonly label: string; readonly icon?: Icon }) =>
                      link.icon === undefined ? link.label : h.span.children(leading(h, link.icon), link.label)
                    const at = group.links.findIndex((link) => link.current === true)
                    return h.div
                      .class(
                        styles["nav-list"],
                        index < options.shown && styles["is-before"],
                        index > options.shown && styles["is-after"],
                        line(group.colour)
                      )
                      .children(
                        h.div.class(styles["nav-rows"]).children(
                          // The group is named once, in the bar. Here its name is only for anyone who can't see that.
                          h.ul
                            .class(styles["nav-places"])
                            .attr("aria-label", group.label)
                            .children(
                              group.links.map((link) =>
                                h.li.children(
                                  h.a
                                    .class(control.control, styles["nav-place"])
                                    .attr("href", link.href)
                                    .attr("aria-current", link.current === true ? "page" : undefined)
                                    .children(name(link))
                                )
                              )
                            ),
                          // The block that marks the current place: every name again, seen through a window on the row it says.
                          at >= 0 &&
                            h.div
                              .class(styles["nav-here"])
                              .attr("aria-hidden", "true")
                              .attr("data-at", String(at))
                              .children(group.links.map((link) => h.div.class(styles["nav-lit"]).children(name(link))))
                        )
                      )
                  })
                )
            ),
          // The bar along the top of a narrow window. A wide one has what is in it in its own bar.
          (back !== undefined || brand !== undefined) &&
            h.div
              .class(styles["nav-top"], options.tone !== undefined && tone(options.tone))
              .children(
                goBack(),
                brand !== undefined &&
                  h.a
                    .class(control.control, styles["nav-sign"])
                    .attr("href", options.home.href)
                    .attr("aria-label", options.home.label)
                    .children(sign(brand))
              ),
          h.div.class(styles["shell-body"]).onMount(FollowTheWindow({})).children(inner(children))
        )
    )
  }
})

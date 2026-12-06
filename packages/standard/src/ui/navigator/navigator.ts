/**
 * `navigator`: everywhere you can go, at the side of the page, along its top, or along its bottom.
 *
 * @since 0.4.0
 */
import { Effect, Schema, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { type Icon, iconOf, leading } from "../../standard/icon/icon.ts"
import { tone } from "../../standard/tokens/classes.ts"
import type { Colour, Tone, Travel } from "../../standard/tokens/tokens.ts"
import control from "../control/control.module.css"
import { line } from "../control/control.ts"
import styles from "./navigator.module.css"

/** Where a navigator is: at the side of the page, along its top, or along its bottom. */
export const Place = Schema.Literals(["side", "top", "bottom"])
export type Place = typeof Place.Type

/**
 * How an open navigator takes its place: with room taken from the page,
 * in front of the page as a sheet, or hanging in front of it as a menu
 * does. The first two can be asked for, at the side. The third is what a
 * navigator along the top is.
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

/**
 * How far round the arrow that goes back is turned to point the way the
 * window will move: clockwise, in degrees, from pointing back along the line
 * of reading, which is how it is drawn. Never more than half a turn either
 * way.
 */
const turnOf = (travel: ReadonlyArray<Travel>): 0 | 45 | 90 | 135 | 180 | -45 | -90 | -135 => {
  const up = travel.includes("up")
  const down = travel.includes("down")
  if (travel.includes("back")) return up ? 45 : down ? -45 : 0
  if (travel.includes("forward")) return up ? 135 : down ? -135 : 180
  // With no way at all it stays as it is drawn.
  return up ? 90 : down ? -90 : 0
}

/**
 * Turns the arrow that goes back the short way round. A stylesheet can only
 * turn it from one number to another, which from up and forward to down and
 * forward is three quarters of a turn, by way of back. This turns it on from
 * wherever it is by whatever is least: never more than half a turn.
 */
const PointTheWay = Mount.make("PointTheWay", { args: { turn: Schema.Number } }, (arrow: HTMLElement, _args, changes) =>
  Stream.runForEach(changes, ({ turn }) =>
    Effect.sync(() => {
      const now = Number.parseFloat(arrow.style.rotate)
      // The first time it is where its class has it already, and nothing moves.
      arrow.style.rotate = `${Number.isNaN(now) ? turn : now + ((((turn - now) % 360) + 540) % 360) - 180}deg`
    })
  ).pipe(Effect.as(Component.noop))
)

/**
 * Says how far down the page the top of the window is, whenever that
 * changes. The stylesheet needs it to turn the page away from what comes in
 * front of it: the page turns on a line across the window, and is seen from in
 * front of the middle of the window, wherever it is scrolled to.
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
    Effect.as(Component.noop)
  )
)

export const navigator = <Msg>(h: Html.H<Msg>) => ({
  /**
   * The navigator, and the page it leads you round. It has two layers.
   * First a bar: each group, by its pictogram and its name. Then a pane: the
   * places of the group that is shown. The group shown and its pane are
   * a block of colour: the group's colour if it was given one, the accent if
   * not. A group that is not shown has its pictogram and name written in
   * that colour. The current place is the two colours swapped.
   *
   * `place` says where it is. At the `"side"`, the bar is a rail down the
   * edge where the page starts, as wide as its pictograms until it is
   * opened, and the pane is beside it. Along the `"top"`, the bar is a row
   * and the pane hangs under the group that is shown, its places in a list
   * read downwards. Along the `"bottom"`, where a thumb is, the bar is a
   * row of tabs and the pane rises from behind it. A narrow window always
   * has it along the bottom, whatever is asked for.
   *
   * At the start of the bar is the button that opens and closes it:
   * three bars, or with a `brand`, the app's mark and name. With a `back`,
   * the button that goes back is before it, in the corner where the page
   * starts. Its arrow points the way the window will move: give the `back`
   * its `travel`, and it turns to that as the page changes.
   *
   * Along the bottom the tabs have no room for either. There, and so in
   * every narrow window, a navigator with a `back` or a `brand` has a bar
   * along the top of the page as well, with the two in it.
   *
   * Closed, which is how it is until `open` is true, there is only the bar.
   * Pressing a group shows its places and goes nowhere: have the Model
   * open the navigator on `onShow` as well, because closed there is
   * nowhere to show them. Pressing the group that is shown, while it is
   * open, closes it.
   *
   * `mode` says how it takes its place when open. `"docked"`, it takes its
   * room from the page. As a `"sheet"` it takes none: it comes out in
   * front of the page. That is for the side: along the bottom it is always
   * a sheet, and along the top it is a `"menu"`: it hangs in front of the
   * page. `onShow` and `onToggle` are told which of the three the window
   * they were pressed in has, so the Model knows.
   *
   * The navigator is the post of a revolving door, and the page is a leaf
   * of that door. Whenever something is in front of the page (the pane as
   * a sheet or a menu, a `sheet`, a `dialog`, a `popover` or a `menu`),
   * the page turns away by 15 degrees on the line along the middle of
   * the navigator's bar, and what comes in turns in on the same line. Its far edge goes back from the window, so it is seen
   * smaller there, and the further back a part of it is, the more of the
   * page's ground it takes: paler in the light scheme, darker in the dark
   * scheme. It turns back when nothing is in front of it.
   *
   * Going to a place and closing the navigator are two movements; don't
   * make both at once. Docked, leave it open and let the window travel. As
   * a sheet or a menu, close it and change the page with no transition:
   * the page turning back to the window is the movement.
   *
   * The Model keeps which group is `shown`, and whether it is `open`. Its
   * children are the page. Give `toasts` as the last of them.
   */
  navigator: <R = never>(
    options: {
      readonly label: string
      readonly groups: ReadonlyArray<{
        readonly label: string
        /** Its pictogram: all there is of it in a rail that is closed. */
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
      readonly toggle: {
        /** The button's name, for anyone who can't see its pictogram. */
        readonly label: string
        /** What it sends: the state to go to, and how the navigator takes its place in the window it was pressed in. */
        readonly onToggle: (open: boolean, as: Hold) => Msg
      }
      /**
       * Whose app this is: a mark and a name, at the start of the bar, in
       * place of the three bars. It is the button that opens and closes the
       * navigator. The mark is a picture, or a pictogram, or, with neither,
       * a square of colour: its colour if it was given one, the accent if
       * not. Along the bottom it is in the bar along the top, and opens
       * nothing: the tabs do that.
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
        /**
         * The way the window will move when it is pressed: what
         * `Standard.travel` makes of this route and the one it goes back
         * to. The arrow points that way, and turns to it, the short way
         * round, when it changes. Without one, or with no way at all, it
         * points back along the line of reading.
         */
        readonly travel?: ReadonlyArray<Travel>
      }
      readonly place?: Place
      /** At the side, whether it is docked or a sheet. Anywhere else it is not asked. */
      readonly mode?: Exclude<Hold, "menu">
      readonly tone?: Tone
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const id = h.id("s-ui-navigator")
    const open = options.open === true
    const { back, brand } = options
    // The button that goes back: in the bar of a wide window, and in the bar along the top of a narrow one.
    const turn = turnOf(back?.travel ?? [])
    const goBack = () =>
      back !== undefined &&
      h.button
        .class(control.control, styles["nav-back"])
        .attr("type", "button")
        .attr("aria-label", back.label)
        .disabled(back.disabled === true)
        .on("click", back.onPress)
        .children(
          iconOf(h, "arrow-back")
            .class(styles["nav-way"], turn !== 0 && styles[`turn-${turn}`])
            .onMount(PointTheWay({ turn }))
        )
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
    // Only at the side can it be docked: along the bottom it is a sheet, and along the top it hangs over the page.
    const hold: Hold = place === "side" ? (options.mode ?? "docked") : place === "top" ? "menu" : "sheet"
    // A group, in the bar of a wide window or among the tabs along the bottom. Each says how the window it is in holds the navigator.
    const cells = (as: Hold) =>
      options.groups.map((group, index) =>
        h.button
          .class(control.control, styles["nav-cell"], line(group.colour))
          .attr("type", "button")
          .attr("aria-controls", id)
          .attr("aria-pressed", index === options.shown ? "true" : "false")
          // The group that is shown, pressed while it is open, closes it.
          .on("click", open && index === options.shown ? options.toggle.onToggle(false, as) : options.onShow(index, as))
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
          hold !== "docked" && styles["mode-sheet"],
          open && styles["state-open"]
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
                h.button
                  .class(control.control, styles["nav-fold"], brand !== undefined && styles["nav-brand"])
                  .attr("type", "button")
                  .attr("aria-label", options.toggle.label)
                  .attr("aria-controls", id)
                  .attr("aria-expanded", open ? "true" : "false")
                  .on("click", options.toggle.onToggle(!open, hold))
                  .children(brand === undefined ? iconOf(h, "menu") : sign(brand)),
                // The app's mark is not one of the places to go: a rule sets it apart from them.
                brand !== undefined && h.div.class(styles["nav-rule"]).attr("aria-hidden", "true"),
                cells(hold)
              ),
              h.div.class(styles["nav-tabs"]).children(cells("sheet")),
              h.div
                .class(styles["nav-pane"])
                .attr("id", id)
                .children(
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
              .children(goBack(), brand !== undefined && h.div.class(styles["nav-sign"]).children(sign(brand))),
          h.div.class(styles["shell-body"]).onMount(FollowTheWindow({})).children(inner(children))
        )
    )
  }
})

/**
 * `navigator`: everywhere you can go, at the side of the page, along its top, or along its bottom.
 *
 * @since 0.4.0
 */
import { Effect, Queue, Schema, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { type Icon, iconOf } from "../../standard/icon/icon.ts"
import { tone } from "../../standard/tokens/classes.ts"
import type { Tone } from "../../standard/tokens/tokens.ts"
import control from "../control/control.module.css"
import { swept } from "../control/control.ts"
import styles from "./navigator.module.css"

/** Where a navigator is: at the side of the page, along its top, or along its bottom. */
export const Place = Schema.Literals(["side", "top", "bottom"])
export type Place = typeof Place.Type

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
   * is what the bottom of a narrow window has room for. What is under a
   * place is reached from that place's page: by `tabs` at its top, or by
   * what is on it.
   *
   * `place` says where it is. At the `"side"` it is one column down the
   * edge where the page starts, always there and always as wide. Along
   * the `"top"` the places are a row. Along the `"bottom"`, where a thumb
   * is, they are a row of tabs. A narrow window always has it along the
   * bottom, whatever is asked for.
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
   * The navigator is the post of a revolving door, and the page is a leaf
   * of that door. Whenever something is in front of the page (a `sheet`
   * or a `dialog`), the page turns away by 15 degrees on the edge of the
   * window the navigator is at, and what comes in turns in on the same
   * line. Its far edge goes back from the window, so it is seen smaller
   * there, and the further back a part of it is, the more of the page's
   * ground it takes: paler in the light scheme, darker in the dark
   * scheme. It turns back when nothing is in front of it.
   *
   * Going to a place is always the same movement: the new view turns in
   * as the old one turns away, and the navigator stays as it is.
   *
   * It keeps nothing, and the Model keeps nothing for it. Its children
   * are the page. Give `toasts` as the last of them.
   */
  navigator: <R = never>(
    options: {
      readonly label: string
      /** The places of the app: five at most. */
      readonly links: ReadonlyArray<{
        readonly label: string
        /** Its pictogram. */
        readonly icon: Icon
        readonly href: string
        /** True for the place you are at, or the one the page you are on is under. */
        readonly current?: boolean
      }>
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
        .class(styles["nav-mark"])
        .attr("aria-hidden", "true")
        .children(
          of.src !== undefined ? h.img.attr("src", of.src).attr("alt", "") : of.icon !== undefined && iconOf(h, of.icon)
        ),
      h.span.class(styles["nav-name"]).children(of.name)
    ]
    const place = options.place ?? "side"
    // The places, in the bar of a wide window or among the tabs along the bottom, and the block that marks the current one.
    const cells = () =>
      swept(
        h,
        styles["nav-places"],
        // Put again when the place changes, and when the navigator is given another edge.
        `${options.links.find((link) => link.current === true)?.href ?? ""} ${place}`,
        options.links.map((link) =>
          h.a
            .class(control.control, styles["nav-cell"])
            .attr("href", link.href)
            .attr("aria-current", link.current === true ? "page" : undefined)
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
                goBack(),
                h.a
                  .class(control.control, styles["nav-home"], brand !== undefined && styles["nav-brand"])
                  .attr("href", options.home.href)
                  .attr("aria-label", options.home.label)
                  .children(brand === undefined ? iconOf(h, "home") : sign(brand)),
                // The app's mark is not one of the places to go: a rule sets it apart from them.
                brand !== undefined && h.div.class(styles["nav-rule"]).attr("aria-hidden", "true"),
                cells()
              ),
              h.div.class(styles["nav-tabs"]).children(cells())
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

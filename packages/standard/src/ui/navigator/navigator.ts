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
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import { swept } from "../control/control.ts"
import modal from "../modal/modal.module.css"
import { tabs } from "../tabs/tabs.ts"
import styles from "./navigator.module.css"

/** Where a navigator is: at the side of the page, along its top, or along its bottom. */
export const Place = Schema.Literals(["side", "top", "bottom"])
export type Place = typeof Place.Type

/**
 * Where the pages under a place are in a wide window: along the top of the
 * page as tabs, or down its side as a column.
 */
export const Pages = Schema.Literals(["top", "side"])
export type Pages = typeof Pages.Type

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
 * Closes the list of pages when the page changes: a place pressed in it is
 * a link, and a link does not close what it is in.
 */
const CloseWhenGone = Mount.make(
  "CloseWhenGone",
  { args: { at: Schema.String } },
  (list: HTMLElement, _args, changes) =>
    Stream.runForEach(changes, () =>
      Effect.sync(() => {
        if (typeof list.hidePopover === "function" && list.matches(":popover-open")) list.hidePopover()
      })
    ).pipe(Effect.as(Component.noop))
)

/**
 * Keeps the page you are on in view in the column of pages, whose list
 * may be longer than the window: when the page changes, the column
 * scrolls just far enough to show it. Only the column scrolls, never the
 * page.
 */
const ShowCurrent = Mount.make("ShowCurrent", { args: { at: Schema.String } }, (column: HTMLElement, _args, changes) =>
  Stream.runForEach(changes, () =>
    Effect.sync(() => {
      const current = column.querySelector(`[aria-current="page"]`)
      if (current === null || column.offsetHeight === 0) return
      const room = column.getBoundingClientRect()
      const row = current.getBoundingClientRect()
      if (row.top < room.top || row.bottom > room.bottom) {
        column.scrollTop += row.top - room.top - (room.height - row.height) / 2
      }
    })
  ).pipe(Effect.as(Component.noop))
)

/**
 * How many pages are before the one you are at, in the row a narrow window
 * has for them: the strip is moved along by that many, so that the one
 * you are at is at its start. These say it for the first few, so that the
 * strip is in its place before any script has run. `MoveAlong` says it
 * for however many there are.
 */
const along = [
  styles["at-0"],
  styles["at-1"],
  styles["at-2"],
  styles["at-3"],
  styles["at-4"],
  styles["at-5"],
  styles["at-6"],
  styles["at-7"]
] as const

/**
 * Says to the strip of pages how many are before the one you are at,
 * however many that is. The first time it is put where it belongs; after
 * that it moves there.
 */
const MoveAlong = Mount.make("MoveAlong", { args: { before: Schema.Number } }, (strip: HTMLElement, _args, changes) =>
  Stream.runForEach(changes, ({ before }) =>
    Effect.sync(() => {
      if (strip.style.getPropertyValue("--s-ui-at") === "") strip.style.setProperty("--s-ui-still", "0")
      else strip.style.removeProperty("--s-ui-still")
      strip.style.setProperty("--s-ui-at", String(before))
    })
  ).pipe(Effect.as(Component.noop))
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
   * they are `tabs`, each a link. A narrow window has no room for a row of
   * them: there they are one strip, in their order, the one you are at
   * by its name and the others by their pictograms alone, and at the end
   * of the row is a button of three bars. The one you are at is always
   * at the start of the row: the strip moves along to put it there, and
   * the pages before it go off the edge of the window. As it moves, the
   * page you chose opens into its name and the one you left closes to
   * its pictogram, in the same time. A press on it brings the list of them down
   * in front of the page, as a `dialog` comes, and a press on one goes
   * there. `more` names that button and the one that closes the list.
   *
   * From one place to another the second layer changes at once: the
   * pages of the one are gone and the pages of the other are there, and
   * nothing of it moves.
   *
   * With `pages: "side"`, a wide window has the pages down the side of
   * the page in place of tabs: a column, one page to a row, each as it is
   * in the list a narrow window has. It is there all the time, and the
   * page is beside it. This is for a place with more pages than a row of
   * tabs has room for, such as the chapters of a book or the pages of a
   * documentation site. The block that marks the page you are on goes
   * down the column from the page you left to the one you reached. A
   * narrow window has them as it always does: one strip, and the list.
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
      /**
       * For a navigator with a second layer: the names of the button that
       * shows the pages of a place in a narrow window, and of the one
       * that closes the list, for anyone who can't see their pictograms.
       */
      readonly more?: { readonly label: string; readonly close: string }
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
      /**
       * Where the pages under a place are in a wide window: along the
       * `"top"` of the page as tabs, which is how it is if this is not
       * given, or down its `"side"` as a column. A narrow window always
       * has them as one strip along the top.
       */
      readonly pages?: Pages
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
    const current = up ?? pages?.find((under) => under.current === true)
    const menu = h.id("s-ui-navigator-pages")
    // The column of pages a wide window has down the side of the page, when it is asked for: one to a row, and the block over the one you are on.
    const column = () => {
      if (here === undefined || pages === undefined || options.pages !== "side") return false
      const said = (under: Under) => [
        under.icon !== undefined && iconOf(h, under.icon),
        h.span.class(styles["nav-under-name"]).children(h.span.children(under.label))
      ]
      // As the second layer at the top of the page is, the column of each place is a thing of its own.
      return h.nav
        .key(`s-ui-side-${options.links.indexOf(here)}`)
        .class(styles["nav-side"], options.tone !== undefined && tone(options.tone))
        .attr("aria-label", here.label)
        .onMount(ShowCurrent({ at: current?.href ?? "" }))
        .children(
          swept(
            h,
            styles["nav-side-pages"],
            current?.href ?? "",
            pages.map((under) =>
              h.a
                .class(control.control, styles["nav-under-item"], text["role-heading"])
                .attr("href", under.href)
                .attr("aria-current", under === current ? "page" : undefined)
                .children(said(under))
            ),
            pages.map((under) =>
              h.div.class(control.control, styles["nav-under-item"], text["role-heading"]).children(said(under))
            )
          )
        )
    }
    const second = () => {
      if (here === undefined || pages === undefined) return false
      // The pages the row shows: the one you are at, and each other that has a pictogram to be shown by.
      const shown = pages.filter((under) => under === current || under.icon !== undefined)
      const before = current === undefined ? 0 : Math.max(0, shown.indexOf(current))
      // The second layer of each place is a thing of its own. So from one place to another it is not changed into the other, by degrees:
      // the one is taken away and the other is there, at once, with its block and its names where they belong.
      return h.div
        .key(`s-ui-under-${options.links.indexOf(here)}`)
        .class(styles["nav-under"])
        .children(
          // A wide window: tabs, each a link.
          h.div.class(styles["nav-under-tabs"]).children(
            content(
              tabs(h).tabs({
                label: here.label,
                items: pages.map((under) => ({ ...under, current: under === current }))
              })
            )
          ),
          // A narrow window: the page you are at, and the button that shows the others.
          h.div.class(styles["nav-under-row"]).children(
            // The pages in their order, in one strip. Each has its pictogram and its name; only the one you are at shows its name.
            // The strip is moved along so that the one you are at is at the start of the row: those before it go off the edge of the window.
            // Under one of them, its name is the link back to it, and there is nothing else to choose.
            h.div.class(styles["nav-under-pages"]).children(
              h.div
                .class(styles["nav-under-strip"], along[before])
                .onMount(MoveAlong({ before }))
                .children(
                  shown.map((under) => {
                    const said = [
                      under.icon !== undefined && iconOf(h, under.icon),
                      h.span.class(styles["nav-under-name"]).children(h.span.children(under.label))
                    ]
                    // Every page is the same element whether you are at it or not, so that it can open and close by degrees.
                    return h.a
                      .class(
                        control.control,
                        styles["nav-under-item"],
                        text["role-heading"],
                        under === current && styles["nav-under-here"]
                      )
                      .attr("href", under.href)
                      .attr("aria-current", under === current && up === undefined ? "page" : undefined)
                      .children(said)
                  }),
                  // With no page said to be current, the place is named.
                  current === undefined &&
                    h.span
                      .class(styles["nav-under-item"], text["role-heading"], styles["nav-under-here"])
                      .children(h.span.class(styles["nav-under-name"]).children(h.span.children(here.label)))
                )
            ),
            up === undefined &&
              h.button
                .class(control.control, styles["nav-under-more"])
                .attr("type", "button")
                .attr("popovertarget", menu)
                .attr("aria-haspopup", "dialog")
                .attr("aria-label", options.more?.label ?? here.label)
                .children(iconOf(h, "menu", undefined, "alone"))
          ),
          // The list of them: it comes down in front of the page as a dialog does, and closes by itself.
          up === undefined &&
            h.div
              .class(modal["modal-frame"])
              .attr("id", menu)
              .attr("popover", "auto")
              .attr("role", "dialog")
              .attr("aria-label", here.label)
              .onMount(CloseWhenGone({ at: current?.href ?? "" }))
              .children(
                h.div.class(modal.modal, styles["nav-sheet"], tone("paper")).children(
                  h.div.class(modal["modal-head"]).children(
                    h.h2.class(modal["modal-title"], text["role-heading"]).children(here.label),
                    h.button
                      .class(control.control, styles["nav-under-more"])
                      .attr("type", "button")
                      .attr("popovertarget", menu)
                      .attr("popovertargetaction", "hide")
                      .attr("aria-label", options.more?.close ?? here.label)
                      .children(iconOf(h, "close", undefined, "alone"))
                  ),
                  // The pages again, one to a row, each as it is in the row outside: the same size, the same pictogram, and the same block for the one you are at. Here every name is open.
                  h.nav
                    .class(styles["nav-under-list"])
                    .attr("aria-label", here.label)
                    .children(
                      pages.map((under) =>
                        h.a
                          .class(
                            control.control,
                            styles["nav-under-item"],
                            text["role-heading"],
                            under.current === true && styles["nav-under-here"]
                          )
                          .attr("href", under.href)
                          .attr("aria-current", under.current === true ? "page" : undefined)
                          .children(
                            under.icon !== undefined && iconOf(h, under.icon),
                            h.span.class(styles["nav-under-name"]).children(h.span.children(under.label))
                          )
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
          place !== "bottom" && styles[`place-${place}`],
          // The pages under a place are along the top of the page, unless they are asked for at its side.
          options.pages === "side" && styles["pages-side"]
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
          column(),
          h.div.class(styles["shell-body"]).children(second(), inner(children))
        )
    )
  }
})

/**
 * `page`: the root of a page.
 *
 * @since 0.4.0
 */
import { Effect, Queue, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import styles from "./page.module.css"
import { start as themeStart } from "../tokens/theme.ts"
import type { Scheme } from "../tokens/tokens.ts"

/** How many times as long a movement takes while Shift is held down. */
const slowness = 10

/**
 * Makes every movement take ten times as long for as long as Shift is held
 * down, so that it can be looked at: a transition, an animation, a change
 * of view. It is the browser's own clock for each of them that is slowed,
 * so one that is on its way when the key goes down is slowed from where it
 * is, and one that starts while the key is down is slowed from its start.
 * When the key comes up, or the window is left, they all go on at their own
 * speed.
 *
 * A browser opens a link in a new window when it is pressed with Shift
 * down. Then nothing would move in this one. So a link of the app pressed
 * with only Shift down is followed here, as it is without Shift. A link
 * that goes somewhere else is left to the browser, and so is one pressed
 * with another of the keys that change what a press does.
 */
const slowWithShift = (): Effect.Effect<void> =>
  Stream.callback<void>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const slowed = new Set<Animation>()
        let frame: number | undefined
        // Looked for again on every frame: a movement can start at any time.
        const slow = () => {
          for (const animation of document.getAnimations()) {
            if (slowed.has(animation)) continue
            slowed.add(animation)
            animation.updatePlaybackRate(animation.playbackRate / slowness)
          }
          frame = requestAnimationFrame(slow)
        }
        const release = () => {
          if (frame === undefined) return
          cancelAnimationFrame(frame)
          frame = undefined
          for (const animation of slowed) animation.updatePlaybackRate(animation.playbackRate * slowness)
          slowed.clear()
          Queue.offerUnsafe(queue, undefined)
        }
        const down = (event: KeyboardEvent) => {
          if (event.key === "Shift" && frame === undefined) slow()
        }
        const up = (event: KeyboardEvent) => {
          if (event.key === "Shift") release()
        }
        const follow = (event: MouseEvent) => {
          if (!event.shiftKey || event.ctrlKey || event.metaKey || event.altKey || event.button !== 0) return
          const link = event.target instanceof Element ? event.target.closest("a[href]") : null
          if (!(link instanceof HTMLAnchorElement)) return
          // One of the app's: at this origin, opened in this window, and not a file to keep.
          if (link.origin !== location.origin || link.hasAttribute("download")) return
          if (link.target !== "" && link.target !== "_self") return
          event.preventDefault()
          event.stopImmediatePropagation()
          // Pressed again by the script, which has no Shift down: the router takes it as any other press.
          link.click()
        }
        window.addEventListener("click", follow, { capture: true })
        window.addEventListener("keydown", down, { capture: true, passive: true })
        window.addEventListener("keyup", up, { capture: true, passive: true })
        window.addEventListener("blur", release, { passive: true })
        return () => {
          release()
          window.removeEventListener("click", follow, { capture: true })
          window.removeEventListener("keydown", down, { capture: true })
          window.removeEventListener("keyup", up, { capture: true })
          window.removeEventListener("blur", release)
        }
      }),
      (stop) => Effect.sync(stop)
    )
  ).pipe(Stream.runDrain)

/** Every time something in the head of the document changes: a stylesheet put in, taken out, or given other text. */
const headChanges: Stream.Stream<void> = Stream.callback<void>((queue) =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const seen = new MutationObserver(() => Queue.offerUnsafe(queue, undefined))
      seen.observe(document.head, { childList: true, subtree: true, characterData: true })
      return seen
    }),
    (seen) => Effect.sync(() => seen.disconnect())
  )
)

/**
 * Lets the theme in where the page's Content Security Policy turns its
 * stylesheet away. The theme is a `style` element in the head. A policy
 * that allows no inline style lets it in only with the nonce of the page,
 * and a page of plain files has no nonce to give. The element is still in
 * the head then, with its text, but the browser makes no stylesheet of it.
 *
 * This looks for that: the theme's element, with no stylesheet. It gives
 * the same text to the document as a stylesheet made by script, which
 * such a policy allows, and takes it away again when the theme goes or
 * the browser lets the element in. Where the element is let in, as with a
 * nonce or with no policy, this does nothing.
 */
const letTheThemeIn = (): Effect.Effect<void> => {
  if (!("adoptedStyleSheets" in document) || typeof CSSStyleSheet.prototype.replaceSync !== "function") {
    return Effect.void
  }
  let own: CSSStyleSheet | undefined
  const look = () => {
    const turnedAway = Array.from(document.head.querySelectorAll("style")).find(
      (style) => style.sheet === null && (style.textContent ?? "").startsWith(themeStart)
    )
    if (turnedAway === undefined) {
      if (own !== undefined) document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== own)
      return
    }
    const sheet = own ?? new CSSStyleSheet()
    own = sheet
    sheet.replaceSync(turnedAway.textContent ?? "")
    if (!document.adoptedStyleSheets.includes(sheet))
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
  }
  return Stream.concat(Stream.succeed(undefined), headChanges).pipe(
    Stream.runForEach(() => Effect.sync(look)),
    Effect.ensuring(
      Effect.sync(() => {
        if (own !== undefined)
          document.adoptedStyleSheets = document.adoptedStyleSheets.filter((sheet) => sheet !== own)
      })
    )
  )
}

/** What a page does for as long as it is there. An element takes one mount, so the two are one. */
const ForThePage = Mount.make("ForThePage", { args: {} }, () =>
  Effect.all([slowWithShift(), letTheThemeIn()], { concurrency: "unbounded", discard: true }).pipe(
    Effect.as(Component.noop)
  )
)

export const page = <Msg>(h: Html.H<Msg>) => ({
  /**
   * The root of a page: sets the type and the ground, and its width is what the columns collapse against. `scheme` sets the light
   * or the dark scheme; left out, it follows the reader's system. While
   * Shift is held down, every movement in the window takes ten times as
   * long, so that it can be looked at, and a link of the app is followed
   * in this window, not opened in a new one.
   */
  page: <R = never>(
    options: { readonly scheme?: Scheme },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.div
        .class(
          styles.page,
          options.scheme === "light" && styles["scheme-light"],
          options.scheme === "dark" && styles["scheme-dark"]
        )
        .onMount(ForThePage({}))
        .children(inner(children))
    )
})

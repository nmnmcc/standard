/**
 * `popover`: more about something, behind one button, next to it.
 *
 * @since 0.4.0
 */
import { Effect, Queue, Stream } from "effect"
import { Component, Mount, type View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { look } from "../../standard/button/button.ts"
import { arrowOf } from "../arrow/arrow.ts"
import styles from "./popover.module.css"

/** Every time the size of one of some elements changes: the page growing as a typeface loads, a pane opening beside it. */
const resized = (...elements: ReadonlyArray<Element>): Stream.Stream<void> =>
  Stream.callback<void>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const observer = new ResizeObserver(() => Queue.offerUnsafe(queue, undefined))
        elements.forEach((element) => observer.observe(element))
        return observer
      }),
      (observer) => Effect.sync(() => observer.disconnect())
    )
  )

/** Every time something on the page is given another state: a class put on or taken off, as when a pane opens and moves the page. */
const restated = (within: Element): Stream.Stream<void> =>
  Stream.callback<void>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const observer = new MutationObserver(() => Queue.offerUnsafe(queue, undefined))
        observer.observe(within, { attributes: true, attributeFilter: ["class"], subtree: true })
        return observer
      }),
      (observer) => Effect.sync(() => observer.disconnect())
    )
  )

/**
 * How high a popover is, open or closed. Closed, it is not laid out at all,
 * so while this function runs the root says it is being measured, and the
 * stylesheet lays it out unseen. Nothing is painted in between.
 */
const heightOf = (root: HTMLElement, popover: HTMLElement): number => {
  if (popover.offsetHeight > 0) return popover.offsetHeight
  root.setAttribute("data-measuring", "")
  const height = popover.offsetHeight
  root.removeAttribute("data-measuring")
  return height
}

/**
 * Where a browser can't place a popover against its button, the root says
 * where the button is in the window, and the stylesheet places the popover
 * by that, as the browser would: from the start edge of the button, at
 * least as wide as it, and no wider than the room from there to the edge
 * of the window.
 */
const hang = (root: HTMLElement, at: DOMRect): void => {
  // The part of the window the page is in, without its scroll bars.
  const seen = document.documentElement
  const start = getComputedStyle(root).direction === "rtl" ? seen.clientWidth - at.right : at.left
  root.style.setProperty("--s-ui-hang-start", `${start}px`)
  root.style.setProperty("--s-ui-hang-width", `${at.width}px`)
  root.style.setProperty("--s-ui-hang-top", `${at.bottom}px`)
  root.style.setProperty("--s-ui-hang-bottom", `${seen.clientHeight - at.top}px`)
}

/**
 * Says which way a popover will open, before it does: `down`, unless there
 * is no room for it under its button and more room over it. The stylesheet
 * reads what it says, and by it places the popover, points the arrow and
 * draws the popover out of its button the way it goes.
 *
 * It measures the popover itself, closed as it is: a guess at its height
 * could point the arrow one way and open the popover the other. And where
 * its button is can change without anyone touching the page, so it looks
 * again whenever anything could have moved it or changed what is in it:
 * the page or the button changing size, the typefaces loading, the page
 * scrolling, the window changing size, the page turning away from something
 * that opens and turning back; when a pointer or the focus
 * reaches the button; and when the popover opens or closes.
 *
 * Where the browser can't place the popover against its button, it says
 * where the button is as well, at the same times.
 */
const FacePopover = Mount.make("FacePopover", { args: {} }, (root: HTMLElement) => {
  const anchors = CSS.supports("position-area", "block-end")
  return Stream.mergeAll(
    [
      Stream.succeed(undefined),
      // The page is rarely at rest when this starts: its typefaces and its pictures are still loading.
      resized(document.documentElement, document.body, root),
      Stream.fromEffect(Effect.promise(() => document.fonts.ready)),
      Stream.fromEventListener(window, "load", { once: true }),
      Stream.fromEventListener(window, "scroll", { capture: true, passive: true }),
      Stream.fromEventListener(window, "resize", { passive: true }),
      // The page can move without scrolling: it turns away from a navigator or a sheet that opens, and turns back when that closes.
      // It looks when that starts, and again when the page has come to rest.
      restated(document.body),
      Stream.fromEventListener(window, "transitionend", { capture: true, passive: true }),
      Stream.fromEventListener(window, "transitioncancel", { capture: true, passive: true }),
      Stream.fromEventListener(window, "animationend", { capture: true, passive: true }),
      // And at the last moment, in case all the others missed it.
      Stream.fromEventListener(root, "pointerenter", { capture: true, passive: true }),
      Stream.fromEventListener(root, "focusin", { passive: true }),
      // It doesn't bubble, so it is caught on the way down.
      Stream.fromEventListener(root, "toggle", { capture: true })
    ],
    { concurrency: "unbounded" }
  ).pipe(
    Stream.runForEach(() =>
      Effect.sync(() => {
        const button = root.querySelector("button")
        const popover = root.querySelector<HTMLElement>("[popover]")
        if (button === null || popover === null) return
        const at = button.getBoundingClientRect()
        // Where it is placed is said first: how wide it can be, and so how high it is, depends on that.
        if (!anchors) hang(root, at)
        const below = window.innerHeight - at.bottom
        // The room it needs: itself, and the gap it keeps from its button and from the edge of the window.
        const needed = heightOf(root, popover) + 8
        root.setAttribute("data-face", below < needed && at.top > below ? "up" : "down")
      })
    ),
    Effect.as(Component.noop)
  )
})

/** A button that opens the popover after it. It opens under the button, or over it when that is where the room is. */
export const anchored = <Msg, R>(
  h: Html.H<Msg>,
  options: { readonly name: string; readonly label: string; readonly role?: "menu" },
  body: View.Input<Msg, R>
) => {
  const id = h.id(`s-ui-popover-${options.name}`)
  return {
    id,
    content: h.div
      .class(styles["popover-root"])
      .onMount(FacePopover({}))
      .children(
        h.button
          .class(look("secondary"), styles.trigger)
          .attr("type", "button")
          .attr("popovertarget", id)
          .attr("aria-haspopup", options.role)
          .children(options.label, arrowOf(h, "down")),
        h.div.class(styles.popover).attr("id", id).attr("popover", "auto").attr("role", options.role).children(body)
      )
  }
}

export const popover = <Msg>(h: Html.H<Msg>) => ({
  /** More about something, behind one button, next to it. */
  popover: <R = never>(
    options: { readonly name: string; readonly label: string },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(anchored(h, options, h.div.class(styles["popover-body"]).children(inner(children))).content)
})

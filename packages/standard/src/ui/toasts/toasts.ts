/**
 * `toasts`: what just happened, said in the top corner of the window.
 *
 * @since 0.4.0
 */
import { Effect, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, node, type Node } from "../../Node.ts"
import styles from "./toasts.module.css"

/** Where a toast is when it is out: past the window's edge, by all its width. The stylesheet says the same. */
const out = "100% 0"

/** A time of the stylesheet, such as `260ms` or `0s`, in milliseconds. */
const millisecondsOf = (time: string): number => {
  const amount = Number.parseFloat(time)
  if (Number.isNaN(amount)) return 0
  return time.trim().endsWith("ms") ? amount : amount * 1000
}

/**
 * Moves a toast out when it is taken away. The stylesheet moves one in,
 * but it can do nothing for one that is no longer there: the Model takes a
 * toast away at once. So where each toast is, is kept here, and when one
 * goes, a picture of it is put where it was and moved out of the window
 * the way it came in. The picture says nothing and takes no press, and is
 * gone when it is out.
 *
 * The toasts under the one that goes do not come up at once: they stay
 * where they are for as long as it takes to move out, and then they move
 * up into its place.
 */
const MoveOutWhatGoes = Mount.make("MoveOutWhatGoes", { args: {} }, (list: HTMLElement) =>
  Stream.callback<void>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const places = new Map<globalThis.Node, { left: number; top: number; width: number; height: number }>()
        const look = () => {
          for (const toast of list.children) {
            if (!(toast instanceof HTMLElement)) continue
            // Where it is laid out, not where it is drawn: one that is moving in is drawn somewhere else.
            places.set(toast, {
              left: list.offsetLeft + toast.offsetLeft,
              top: list.offsetTop + toast.offsetTop,
              width: toast.offsetWidth,
              height: toast.offsetHeight
            })
          }
        }
        const leave = (gone: globalThis.Node, under: globalThis.Node | null) => {
          const at = places.get(gone)
          places.delete(gone)
          const corner = list.parentElement
          const style = getComputedStyle(list)
          const time = millisecondsOf(style.getPropertyValue("--s-travel"))
          const move = millisecondsOf(style.getPropertyValue("--s-move"))
          if (at === undefined || corner === null || !(time > 0)) return
          // Those under it are laid out in its place already. They are drawn where they were until it is out, and then move up.
          for (let toast = under; toast !== null; toast = toast.nextSibling) {
            if (!(toast instanceof HTMLElement)) continue
            const down = `0 ${at.height}px`
            toast.animate(
              [
                { translate: down, easing: "linear" },
                { translate: down, offset: time / (time + move), easing: "cubic-bezier(0.2, 0, 0, 1)" },
                { translate: "0 0" }
              ],
              { duration: time + move }
            )
          }
          const picture = gone.cloneNode(true)
          if (!(picture instanceof HTMLElement)) return
          picture.inert = true
          picture.setAttribute("aria-hidden", "true")
          picture.classList.add(styles["toast-gone"])
          picture.style.setProperty("left", `${at.left}px`)
          picture.style.setProperty("top", `${at.top}px`)
          picture.style.setProperty("width", `${at.width}px`)
          picture.style.setProperty("height", `${at.height}px`)
          corner.append(picture)
          const leaving = picture.animate([{ translate: "0 0" }, { translate: out }], {
            duration: time,
            easing: "cubic-bezier(0.6, 0, 0.2, 1)",
            fill: "forwards"
          })
          leaving.onfinish = () => picture.remove()
          leaving.oncancel = () => picture.remove()
        }
        const changed = new MutationObserver((records) => {
          for (const record of records) record.removedNodes.forEach((gone) => leave(gone, record.nextSibling))
          look()
        })
        const resized = new ResizeObserver(look)
        changed.observe(list, { childList: true })
        resized.observe(list)
        look()
        return () => {
          changed.disconnect()
          resized.disconnect()
        }
      }),
      (stop) => Effect.sync(stop)
    )
  ).pipe(Stream.runDrain, Effect.as(Component.noop))
)

/**
 * Puts the toasts last in the browser's top layer, where the last thing to
 * come in is over the others. Nothing is seen of it: they are taken out
 * and put back in one step, before the window is drawn, and the focus
 * stays where it was.
 */
const rise = (corner: HTMLElement): void => {
  if (!corner.isConnected || typeof corner.showPopover !== "function") return
  if (corner.matches(":popover-open")) corner.hidePopover()
  corner.showPopover()
}

/** What the toasts are, for one who looks for them in the page. */
export const toastsSelector = `.${styles.toasts}`

/** Puts the toasts of the document over all that is in the top layer now. A dialog does this as it comes in front. */
export const raiseToasts = (document: Document): void => {
  for (const corner of document.querySelectorAll(`${toastsSelector}[popover]`)) {
    if (corner instanceof HTMLElement) rise(corner)
  }
}

/** Whether what was pressed or has the focus is in the toasts. */
export const inToasts = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest(toastsSelector) !== null

/**
 * Keeps the toasts over everything, whatever else is in the window. A
 * dialog and a popover are in the browser's top layer, which is over the
 * whole page, and in that layer the last thing to come in is over the
 * others. So the toasts are in the top layer too, and are put in again,
 * last, every time something else comes into it:
 *
 * - a dialog of Standard puts them over itself as it comes in;
 * - any other dialog says so by its `open`, and they go over it before the
 *   window is drawn;
 * - a popover says so before it comes in, and they go over it at the next
 *   frame, which is before it is first drawn; if that is too early, its
 *   `toggle` after puts them over it again;
 * - something given the whole screen says so, and they go over it.
 */
const StayOverEverything = Mount.make("StayOverEverything", { args: {} }, (corner: HTMLElement) =>
  Stream.callback<void>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        let frame: number | undefined
        const now = () => rise(corner)
        const soon = () => {
          if (frame !== undefined) return
          frame = requestAnimationFrame(() => {
            frame = undefined
            rise(corner)
          })
        }
        // The toasts' own coming and going is not news.
        const opened = (event: Event) => {
          if (event.target !== corner) now()
        }
        const opening = (event: Event) => {
          if (event.target !== corner) soon()
        }
        const dialogs = new MutationObserver((records) => {
          if (records.some((record) => record.target !== corner)) now()
        })
        dialogs.observe(document.body, { attributes: true, attributeFilter: ["open"], subtree: true })
        window.addEventListener("beforetoggle", opening, { capture: true })
        window.addEventListener("toggle", opened, { capture: true })
        document.addEventListener("fullscreenchange", now)
        now()
        return () => {
          dialogs.disconnect()
          window.removeEventListener("beforetoggle", opening, { capture: true })
          window.removeEventListener("toggle", opened, { capture: true })
          document.removeEventListener("fullscreenchange", now)
          if (frame !== undefined) cancelAnimationFrame(frame)
        }
      }),
      (stop) => Effect.sync(stop)
    )
  ).pipe(Stream.runDrain, Effect.as(Component.noop))
)

export const toasts = <Msg>(h: Html.H<Msg>) => ({
  /**
   * What just happened, said in the top corner of the window, at the end
   * of the line: under a bar along the top, and against the window's edge.
   * Its children are `s.notice`s the Model holds, one under another with
   * only a hairline between them. A toast moves in from past the window's
   * edge, and out the same way when the Model takes it away. They are
   * over everything else in the window, always: over a dialog, a popover,
   * whatever is given the whole window, and whatever is moving. And they
   * are over it for the hand too: while a dialog is open, what is under it
   * takes no press and no focus, but the toasts do, and a press on a toast
   * is not a press outside the dialog. Make it the last child of the page.
   */
  toasts: <R = never>(
    options: { readonly label: string },
    ...children: ReadonlyArray<Child<"block", Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.div
        .class(styles.toasts)
        .attr("role", "region")
        .attr("aria-label", options.label)
        // In the browser's top layer, over all of the page. It is never closed by a press outside it.
        .attr("popover", "manual")
        .onMount(StayOverEverything({}))
        .children(h.div.class(styles["toasts-list"]).onMount(MoveOutWhatGoes({})).children(inner(children)))
    )
})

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

/** How a toast stands when it is out: a quarter of a turn out of the window, on the window's edge, seen from in front of the middle of the window. The stylesheet says the same. */
const out = "translateX(-50vi) perspective(150vmax) translateX(50vi) rotateY(90deg)"

/** A time of the stylesheet, such as `260ms` or `0s`, in milliseconds. */
const millisecondsOf = (time: string): number => {
  const amount = Number.parseFloat(time)
  if (Number.isNaN(amount)) return 0
  return time.trim().endsWith("ms") ? amount : amount * 1000
}

/**
 * Turns a toast out when it is taken away. The stylesheet turns one in,
 * but it can do nothing for one that is no longer there: the Model takes a
 * toast away at once. So where each toast is, is kept here, and when one
 * goes, a picture of it is put where it was and turned out of the window
 * the way it came in. The picture says nothing and takes no press, and is
 * gone when it is out.
 *
 * The toasts under the one that goes do not come up at once: they stay
 * where they are for as long as it takes to turn out, and then they move
 * up into its place.
 */
const TurnOutWhatGoes = Mount.make("TurnOutWhatGoes", { args: {} }, (list: HTMLElement) =>
  Stream.callback<void>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const places = new Map<globalThis.Node, { left: number; top: number; width: number; height: number }>()
        const look = () => {
          for (const toast of list.children) {
            if (!(toast instanceof HTMLElement)) continue
            // Where it is laid out, not where it is drawn: one that is turning in is drawn somewhere else.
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
          const turn = picture.animate([{ transform: "none" }, { transform: out }], {
            duration: time,
            easing: "cubic-bezier(0.6, 0, 0.2, 1)",
            fill: "forwards"
          })
          turn.onfinish = () => picture.remove()
          turn.oncancel = () => picture.remove()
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
 * Keeps the toasts over everything, whatever else is in the window. A sheet
 * and a dialog are in the browser's top layer, which is over the whole
 * page, and in that layer the last thing to come in is over the others.
 * So the toasts are put in the top layer too, and put in again, last,
 * every time something else comes into it or the window. Nothing is seen
 * of that: they are taken out and put back before the window is drawn.
 */
const StayOverEverything = Mount.make("StayOverEverything", { args: {} }, (corner: HTMLElement) =>
  Stream.callback<void>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const rise = () => {
          if (!corner.isConnected) return
          if (corner.matches(":popover-open")) corner.hidePopover()
          corner.showPopover()
        }
        // What opens says so, a dialog by its `open` and a popover by its own event. The toasts' own coming and going is not news.
        const opened = (event: Event) => {
          if (event.target !== corner) rise()
        }
        const dialogs = new MutationObserver((records) => {
          if (records.some((record) => record.target !== corner)) rise()
        })
        dialogs.observe(document.body, { attributes: true, attributeFilter: ["open"], subtree: true })
        window.addEventListener("toggle", opened, { capture: true })
        rise()
        return () => {
          dialogs.disconnect()
          window.removeEventListener("toggle", opened, { capture: true })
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
   * only a hairline between them. A toast turns in on the window's edge, as
   * a small door does, and turns out the same way when the Model takes it
   * away. They are over everything else in the window, always: over a
   * sheet, over a dialog, and over whatever is turning. Make it the last
   * child of the page.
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
        // In the browser's top layer, which is the only place that is over a modal dialog. It is never closed by a press outside it.
        .attr("popover", "manual")
        .onMount(StayOverEverything({}))
        .children(h.div.class(styles["toasts-list"]).onMount(TurnOutWhatGoes({})).children(inner(children)))
    )
})

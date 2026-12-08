/**
 * `pager`: the page before and the page after.
 *
 * @since 0.4.0
 */
import { Effect, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { arrowOf, type Direction } from "../arrow/arrow.ts"
import control from "../control/control.module.css"
import styles from "./pager.module.css"

/** The page before is `prev`, and the page after is `next`, as the `rel` of a link says. */
type Way = "prev" | "next"

/** How far a finger goes for the whole turn: a part of the height of the window, and never less than this many CSS pixels. */
const fingerReach = (): number => Math.max(200, innerHeight * 0.45)

/** How long the whole turn takes when nothing holds it, in milliseconds: the time a view takes to turn. */
const travel = 260

/** A finger that comes up going this fast, in CSS pixels a millisecond, takes the page with it, however little of the turn it has done. */
const flick = 0.5

/** Whether the window is scrolled as far up as it goes, and as far down. A page that is not longer than the window is at both. */
const edges = (): { readonly prev: boolean; readonly next: boolean } => {
  const root = document.scrollingElement ?? document.documentElement
  return { prev: root.scrollTop <= 0, next: root.scrollTop + root.clientHeight >= root.scrollHeight - 1 }
}

/** Whether something between the target and the page scrolls on its own, and has further to go that way. Then a pull is its, not the page's. */
const scrollsFurther = (target: EventTarget | null, page: Element, way: Way): boolean => {
  for (let at = target instanceof Element ? target : null; at !== null && at !== page; at = at.parentElement) {
    const { overflowY } = getComputedStyle(at)
    if (overflowY !== "auto" && overflowY !== "scroll") continue
    if (way === "next" ? at.scrollTop + at.clientHeight < at.scrollHeight - 1 : at.scrollTop > 0) return true
  }
  return false
}

/** Whether the page is turned away, because something is in front of it: then it is not the page that is pulled. */
const turnedAway = (from: Element): boolean => {
  for (let at: Element | null = from; at !== null; at = at.parentElement) {
    if (getComputedStyle(at).transform !== "none") return true
  }
  return false
}

/** Whether a change of view is going on. A browser that cannot say has none. */
const changing = (): boolean => {
  try {
    return document.documentElement.matches(":active-view-transition")
  } catch {
    return false
  }
}

/** Whether a change of page turns here: the browser can change a view, and the reader has not asked for reduced motion. */
const turns = (): boolean =>
  typeof document.startViewTransition === "function" && !matchMedia("(prefers-reduced-motion: reduce)").matches

/** The element a finger came down in. Its moves go there, and to what is round it, even when that is no longer on the page. */
const touched = (target: EventTarget | null): HTMLElement | null => {
  for (let at = target instanceof Element ? target : null; at !== null; at = at.parentElement) {
    if (at instanceof HTMLElement) return at
  }
  return null
}

/** The curve a turn that nothing holds goes back with: fast from where it was let go, and slow at its end. */
const glide = (t: number): number => 1 - (1 - t) ** 3

/** Calls `then` on each frame until it says it is done, or for as many frames as there are in two seconds at most. */
const frames = (then: () => boolean, left = 120): void => {
  requestAnimationFrame(() => {
    if (!then() && left > 0) frames(then, left - 1)
  })
}

/**
 * The page is turned by a finger that pulls it past its top or its
 * bottom: past the top to the page before, past the bottom to the page
 * after. What turns is the page itself, and the page it goes to: when
 * the pull starts, the link is pressed, and the change of view that comes
 * of it is held by the finger. It is the door: this page turns away, and
 * the page it goes to turns in over it. At every moment it is as far round
 * as the finger has pulled it, and it goes back as the finger goes back.
 *
 * Nothing is decided while the finger is on the page. Pulled all the way,
 * it waits; stopped, it stays where it is. Only when the finger comes up
 * does the turn go on by itself. Past half way, or with a finger that came
 * up going fast that way, it goes on from where it is to the new page.
 * Before half way, it turns back, and can be taken hold of again on the
 * way. When it is back, the history goes back a step under it, with no
 * change of view, to the page as it was and where it was scrolled to: what
 * is seen is the same before and after.
 *
 * The change of view is the one the app asks for when it goes to a new
 * page, as with `Standard.turn`. The page goes back by the browser's
 * history, and for that step no change of view is let start: while the
 * history goes back, the browser is said to have no way to change one,
 * so the update is made at once, under the view that is held.
 *
 * It is a finger's only. A wheel or a trackpad does not say when the hand
 * lets go of it, so with one, the page would be turned for the hand, or
 * left half turned. And where nothing turns, because the reader asks for
 * reduced motion, there is nothing to pull: there, the edge of the page is
 * only its edge, and the links are the way on.
 *
 * Only a pull that starts at the edge counts: a finger that scrolls the
 * page to its edge does not pull it on. It has to come up, and come down
 * again at the edge.
 */
const PullToTurn = Mount.make("PullToTurn", { args: {} }, (pager: HTMLElement) =>
  Stream.callback<void>(() =>
    Effect.acquireRelease(
      Effect.sync(() => {
        const root = document.documentElement
        const page = pager.parentElement ?? document.body
        const link = (way: Way) => pager.querySelector<HTMLAnchorElement>(`a[rel="${way}"]`)
        // Which page this is, by where its links go.
        const where = () => [link("prev")?.href, link("next")?.href].join(" ")

        // What the pull is doing: nothing, held by the finger, going back by itself, going on to the new page, or going back in the history.
        let phase: "still" | "held" | "back" | "on" | "undo" = "still"
        // How much of the turn is done, from 0 to 1, and the page and the place in it the pull started from.
        let done = 0
        let from = { here: "", y: 0 }
        let gliding: number | undefined
        // The finger: where it came down, how much of the turn was done then, whether the page was at an edge then, and how fast it went last.
        let finger: {
          y: number
          from: number
          at: { prev: boolean; next: boolean }
          speed: number
          time: number
        } | null = null

        const set = (amount: number) => {
          done = Math.min(Math.max(amount, 0), 1)
          root.style.setProperty("--s-ui-pull", String(done))
        }
        const clear = () => {
          phase = "still"
          done = 0
          delete root.dataset["sUiPull"]
          delete root.dataset["sUiLet"]
          delete root.dataset["sUiDone"]
          root.style.removeProperty("--s-ui-pull")
        }
        // The browser's own way to change a view, which is hidden while the history goes back.
        const unhide = () => {
          if (Object.hasOwn(document, "startViewTransition")) Reflect.deleteProperty(document, "startViewTransition")
        }
        const hold = () => {
          if (gliding !== undefined) cancelAnimationFrame(gliding)
          gliding = undefined
        }
        // The pull starts: the link is pressed, and the change of view it starts is held where the finger is.
        const start = (to: Way) => {
          phase = "held"
          from = { here: where(), y: scrollY }
          root.dataset["sUiPull"] = to
          set(0)
          link(to)?.click()
          // Where the app changes the page with no change of view, there is nothing to hold: the new page is there.
          frames(() => {
            if (changing()) return true
            if (where() === from.here) return false
            clear()
            return true
          }, 10)
        }
        // On: the change of view goes on from where it is, and ends.
        const on = () => {
          hold()
          phase = "on"
          root.dataset["sUiLet"] = ""
          frames(() => {
            if (changing()) return false
            clear()
            return true
          })
        }
        // Back in the history, under the view that is held where it started, with no change of view of its own.
        const undo = () => {
          phase = "undo"
          frames(() => {
            // The new page has to be there first: the change of view makes it. If it never came, there is nothing to go back from.
            if (where() === from.here) {
              if (changing()) return false
              clear()
              return true
            }
            Object.defineProperty(document, "startViewTransition", { value: undefined, configurable: true })
            const back = () => {
              unhide()
              scrollTo(scrollX, from.y)
              root.dataset["sUiDone"] = ""
              frames(() => {
                if (changing()) return false
                clear()
                return true
              })
            }
            frames(() => {
              if (where() !== from.here) return false
              back()
              return true
            })
            history.back()
            return true
          })
        }
        // Back by itself to where it started, at the speed of a change of view; a finger can take hold of it on the way.
        const fall = () => {
          hold()
          phase = "back"
          const at = done
          const begun = performance.now()
          const length = Math.max(at * travel, 1)
          const step = (now: number) => {
            const t = Math.min((now - begun) / length, 1)
            set(at * (1 - glide(t)))
            if (t < 1) gliding = requestAnimationFrame(step)
            else {
              gliding = undefined
              undo()
            }
          }
          gliding = requestAnimationFrame(step)
        }
        // Whether a pull this way, from this target, is the page's, and there is a page that way.
        const free = (target: EventTarget | null, to: Way) =>
          target instanceof Node && page.contains(target) && !scrollsFurther(target, page, to) && link(to) !== null

        // The finger's moves go to where it came down, even when the page it came down on is no longer there.
        const move = (event: TouchEvent) => {
          const touch = event.touches.length === 1 ? event.touches[0] : undefined
          if (finger === null || touch === undefined) return
          const y = touch.clientY - finger.y
          const time = event.timeStamp
          const way = root.dataset["sUiPull"]
          if (phase === "held" && (way === "prev" || way === "next")) {
            // A finger that goes down the window pulls the top of the page down: to the page before.
            const was = done
            set(finger.from + (way === "prev" ? y : -y) / fingerReach())
            finger.speed = ((done - was) * fingerReach()) / Math.max(time - finger.time, 1)
            finger.time = time
            if (event.cancelable) event.preventDefault()
            return
          }
          if (phase !== "still") return
          const toward: Way = y > 0 ? "prev" : "next"
          if (!finger.at[toward] || !edges()[toward] || !free(event.target, toward)) return
          // The pull starts here: what the finger did before it was the page's own scroll.
          finger = { ...finger, y: touch.clientY, from: 0, time }
          if (event.cancelable) event.preventDefault()
          start(toward)
        }
        const up = (event: TouchEvent) => {
          const speed = finger?.speed ?? 0
          finger = null
          stop(event.target)
          if (phase !== "held") return
          if (done >= 0.5 || (done > 0 && speed > flick)) on()
          else fall()
        }
        // The browser took the touch for itself: nothing was let go, so it goes back.
        const cancel = (event: TouchEvent) => {
          finger = null
          stop(event.target)
          if (phase === "held") fall()
        }
        const stop = (on: EventTarget | null) => {
          const target = touched(on)
          target?.removeEventListener("touchmove", move)
          target?.removeEventListener("touchend", up)
          target?.removeEventListener("touchcancel", cancel)
        }
        const down = (event: TouchEvent) => {
          const touch = event.touches.length === 1 ? event.touches[0] : undefined
          if (touch === undefined || !turns() || (phase !== "still" && phase !== "back")) return
          // A turn that is going back is taken hold of where it is.
          if (phase === "back") {
            hold()
            phase = "held"
          }
          finger = {
            y: touch.clientY,
            from: done,
            at: phase === "held" || turnedAway(page) ? { prev: false, next: false } : edges(),
            speed: 0,
            time: event.timeStamp
          }
          // Not passive: while the page is pulled, the finger turns it, and does not also scroll it.
          const target = touched(event.target)
          target?.addEventListener("touchmove", move, { passive: false })
          target?.addEventListener("touchend", up, { passive: true })
          target?.addEventListener("touchcancel", cancel, { passive: true })
        }

        window.addEventListener("touchstart", down, { passive: true })
        return () => {
          hold()
          window.removeEventListener("touchstart", down)
          // Taken away while it is held: the change of view goes on by itself to the new page.
          unhide()
          clear()
        }
      }),
      (stop) => Effect.sync(stop)
    )
  ).pipe(Stream.runDrain, Effect.as(Component.noop))
)

export const pager = <Msg>(h: Html.H<Msg>) => ({
  /**
   * Where you can go next: the page before and the page after, each by
   * its name, with an arrow pointing its way. `vertical` when the pages
   * are listed down the page, not across it.
   *
   * With `pull`, a reader who goes on pulling the page with a finger at
   * its top turns it to the page before, and at its bottom to the page
   * after. The turn is the change of view to that page, and it goes with
   * the finger: what turns in is the page they are going to, as far as they
   * pull, and back if they go back. Nothing is decided until the finger
   * comes up. They see where they are going before they go, and can still
   * not go. A wheel or a trackpad does not turn the page: it does not say
   * when the hand lets go. Nor does anything where the reader asks for
   * reduced motion. It is only another way to the two links, which are
   * there all the time.
   */
  pager: (options: {
    readonly label: string
    readonly previous?: { readonly label: string; readonly title: string; readonly href: string }
    readonly next?: { readonly label: string; readonly title: string; readonly href: string }
    readonly axis?: "horizontal" | "vertical"
    readonly pull?: boolean
  }): Node<"block", Msg> => {
    const vertical = options.axis === "vertical"
    const pull = options.pull === true
    const face = (direction: Direction, to: { readonly label: string; readonly title: string }) => [
      h.span.class(control.legend).children(to.label),
      h.span.class(styles["pager-title"]).children(arrowOf(h, direction), " ", to.title)
    ]
    const link = (
      rel: Way,
      direction: Direction,
      to: { readonly label: string; readonly title: string; readonly href: string }
    ) =>
      h.a
        .class(control.control, styles["pager-link"], rel === "next" && styles["pager-next"])
        .attr("href", to.href)
        .attr("rel", rel)
        .children(...face(direction, to))
    const bar = h.nav.class(styles.pager, pull && styles["pager-pulls"]).attr("aria-label", options.label)
    return node(
      (pull ? bar.onMount(PullToTurn({})) : bar).children(
        options.previous !== undefined && link("prev", vertical ? "up" : "left", options.previous),
        options.next !== undefined && link("next", vertical ? "down" : "right", options.next)
      )
    )
  }
})

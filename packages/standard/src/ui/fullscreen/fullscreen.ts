/**
 * `fullscreen`: one thing given the whole window, and given back.
 *
 * @since 0.5.3
 */
import { Effect, Queue, Schema, Stream } from "effect"
import { Mount } from "effect/ui"
import { type Html, HtmlSubscription } from "effect/ui/html"
import { type Child, content, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { button } from "../../standard/button/button.ts"
import type { Ratio } from "../../standard/tokens/tokens.ts"
import styles from "./fullscreen.module.css"

const ratios = { "1/1": "1x1", "4/3": "4x3", "3/2": "3x2", "16/9": "16x9", "3/4": "3x4", "2/3": "2x3" } as const

/** A time of the stylesheet, such as `260ms` or `0s`, in milliseconds. */
const millisecondsOf = (time: string): number => {
  const amount = Number.parseFloat(time)
  if (Number.isNaN(amount)) return 0
  return time.trim().endsWith("ms") ? amount : amount * 1000
}

/** Where a box is, as the `inset` of a frame that fills `whole`. */
const insetOf = (box: DOMRect, whole: DOMRect): string =>
  `${box.top - whole.top}px ${whole.right - box.right}px ${whole.bottom - box.bottom}px ${box.left - whole.left}px`

/**
 * Keeps the page where it is scrolled to, and every box around an element
 * where it is scrolled to, while the focus moves. A browser that gives the
 * focus to what is in a dialog, or gives it back after, may scroll them to
 * show it; nothing here moves for that. Call what it gives to put them
 * back.
 */
const keepScroll = (element: Element): (() => void) => {
  const boxes: Array<readonly [Element, number, number]> = []
  for (let box = element.parentElement; box !== null; box = box.parentElement) {
    boxes.push([box, box.scrollLeft, box.scrollTop])
  }
  const [left, top] = [window.scrollX, window.scrollY]
  return () => {
    for (const [box, x, y] of boxes) {
      if (box.scrollLeft !== x) box.scrollLeft = x
      if (box.scrollTop !== y) box.scrollTop = y
    }
    if (window.scrollX !== left || window.scrollY !== top) window.scrollTo({ left, top, behavior: "instant" })
  }
}

/**
 * Gives the frame the whole window while the Model says it is open, and
 * gives it back after. It is the same element all the time, so what is in
 * it, such as a map, is never made again: it only gets a new size.
 *
 * The frame does not jump. It moves and grows, whole, from its place on the
 * page to the edges of the window, in the time a leaf of the door takes to
 * turn, and goes back to its place the same way. Over the page it is a modal
 * `dialog`: in the browser's top layer, over the navigator too, and what is
 * outside it can not be reached until it is given back.
 *
 * Escape asks to give it back, and the Model decides. If the browser closes
 * it all the same, the Model is told the same thing.
 */
const FillTheWindow = Mount.makeStream(
  "FillTheWindow",
  { args: { open: Schema.Boolean } },
  (frame: HTMLElement, _args, changes) => {
    if (!(frame instanceof HTMLDialogElement) || typeof frame.showModal !== "function") return Stream.empty
    const place = frame.parentElement
    let wanted = false
    let moving: Animation | undefined
    let release: (() => void) | undefined

    const stop = () => {
      const animation = moving
      moving = undefined
      animation?.cancel()
    }
    const shut = () => {
      if (frame.open) {
        const back = keepScroll(frame)
        frame.close()
        back()
      }
      release?.()
      release = undefined
    }
    /** Moves the frame from one inset to another, then does what comes after. With no time to move in, it only does that. */
    const move = (from: string | undefined, to: string | undefined, after: () => void) => {
      const style = getComputedStyle(frame)
      const duration = millisecondsOf(style.getPropertyValue("--s-travel"))
      const easing = style.getPropertyValue("--s-glide").trim() || "ease"
      if (from === undefined || to === undefined || !(duration > 0)) return after()
      const animation = frame.animate([{ inset: from }, { inset: to }], { duration, easing, fill: "forwards" })
      moving = animation
      animation.onfinish = () => {
        if (moving !== animation) return
        moving = undefined
        after()
        animation.cancel()
      }
    }
    const enter = () => {
      // From where it is now: its place on the page, or where it was on its way back there.
      const from = moving === undefined ? place?.getBoundingClientRect() : frame.getBoundingClientRect()
      stop()
      if (!frame.open) {
        const back = keepScroll(frame)
        frame.showModal()
        back()
        release = HtmlSubscription.holdModal(frame)
      }
      const whole = frame.getBoundingClientRect()
      move(from === undefined ? undefined : insetOf(from, whole), "0px", () => undefined)
    }
    const leave = () => {
      if (!frame.open) return
      const from = frame.getBoundingClientRect()
      stop()
      const whole = frame.getBoundingClientRect()
      const to = place?.getBoundingClientRect()
      move(insetOf(from, whole), to === undefined ? undefined : insetOf(to, whole), shut)
    }

    const follow = changes.pipe(
      Stream.mapEffect(({ open }) =>
        Effect.sync(() => {
          wanted = open
          if (open) enter()
          else leave()
        })
      ),
      Stream.drain
    )
    const asks = Stream.callback<void>((queue) =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const cancel = (event: Event) => {
            event.preventDefault()
            Queue.offerUnsafe(queue, undefined)
          }
          const close = () => {
            if (!wanted) return
            stop()
            release?.()
            release = undefined
            Queue.offerUnsafe(queue, undefined)
          }
          frame.addEventListener("cancel", cancel)
          frame.addEventListener("close", close)
          return { cancel, close }
        }),
        ({ cancel, close }) =>
          Effect.sync(() => {
            frame.removeEventListener("cancel", cancel)
            frame.removeEventListener("close", close)
          })
      )
    )
    return Stream.merge(follow, asks).pipe(
      Stream.ensuring(
        Effect.sync(() => {
          wanted = false
          stop()
          shut()
        })
      )
    )
  }
)

export const fullscreen = <Msg>(h: Html.H<Msg>) => ({
  /**
   * One thing given the whole window: a picture, a map, a chart. On the
   * page it has a place of a fixed ratio, and what is in it fills that
   * place. With `open` it moves and grows, whole, to the edges of the
   * window, over the navigator too, and goes back to its place the same way.
   * It is the same element all the time, so nothing in it is made again.
   *
   * The way in and the way out are one button, in the corner where a page
   * starts: on the page it says `enter`, and over the whole window it says
   * `leave`. It never hides. On the page it is on the corner of the place,
   * so the place keeps its ratio. Over the window it has a row of its own,
   * and what is shown is under that row, with nothing over it. Escape asks to leave too. The Model decides: it
   * is open while `open` is true.
   */
  fullscreen: <R = never>(
    options: {
      readonly open: boolean
      readonly label: string
      readonly enter: { readonly label: string; readonly onPress: Msg }
      readonly leave: { readonly label: string; readonly onPress: Msg }
      readonly ratio?: Ratio
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> => {
    const way = options.open ? options.leave : options.enter
    return node(
      h.div.class(styles.fullscreen, styles[`ratio-${ratios[options.ratio ?? "16/9"]}`]).children(
        h.dialog
          .class(styles["fullscreen-frame"], options.open && styles["fullscreen-open"])
          // On the page it is a part of the page, and is not said to be a dialog. Over the window it is one.
          .attr("role", options.open ? undefined : "group")
          .attr("aria-label", options.label)
          .onMount(FillTheWindow({ open: options.open }).pipe(Mount.map(() => options.leave.onPress)))
          .children(
            // First, so it is what the focus goes to when the frame is given the window.
            h.div.class(styles["fullscreen-way"]).children(
              content(
                button(h).button(
                  {
                    kind: "secondary",
                    icon: options.open ? "close-fullscreen" : "open-in-full",
                    onClick: way.onPress
                  },
                  way.label
                )
              )
            ),
            h.div.class(styles["fullscreen-content"]).children(inner(children))
          )
      )
    )
  }
})

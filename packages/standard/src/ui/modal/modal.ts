/**
 * What a `dialog` is made of: a `dialog` element with a title and the
 * button that closes it. The element itself is a frame that is not seen:
 * from the top of the window down to the navigator's tabs, and from its
 * column at the side to the other edge. So what is in it is over a bar
 * along the top, but never over the tabs or the column, though it is over
 * everything else there is but the toasts. And what puts a frame in front
 * of the page, which `fullscreen` uses too.
 *
 * @since 0.4.0
 */
import { Effect, Queue, Schema, Stream } from "effect"
import { Component, Mount, type View } from "effect/ui"
import { type Html, HtmlSubscription } from "effect/ui/html"
import { type Child, content, contents as inner, type Kind } from "../../Node.ts"
import { button, look as buttonLook } from "../../standard/button/button.ts"
import { leading } from "../../standard/icon/icon.ts"
import { inToasts, raiseToasts, toastsSelector } from "../toasts/toasts.ts"
import text from "../../standard/text/text.module.css"
import styles from "./modal.module.css"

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

/** The element a node is in: its parent, or the host of the shadow root it is in. */
const above = (node: Element): Element | null =>
  node.parentElement ?? (node.parentNode instanceof ShadowRoot ? node.parentNode.host : null)

/** The frames in front of the page, the last one in front of all the others. */
const fronts: Array<HTMLDialogElement> = []

/** What is done to the page for the frame in front, and how to undo it. */
let marks: { readonly undo: () => void } | undefined

/**
 * Makes all of the page inert but the frame in front and the toasts: what
 * is inert takes no press and no focus, and is not read out. A modal
 * `dialog` would do this by itself, but to the toasts too, so that one
 * could see them over it and not press them. So the frame is not a modal
 * `dialog`, and this does it instead, the same way: everything next to the
 * frame, next to what it is in, and so on up to the body, is made inert,
 * but not the toasts or what they are in. What comes into the page while
 * the frame is in front is made inert too. Only what this made inert is
 * made usable again: what was inert before stays inert.
 *
 * A press on the inert page lands on the body, and a browser would give
 * the focus to that. It does not: the focus stays in the frame, or in the
 * toasts.
 */
const markAround = (front: HTMLElement): { readonly undo: () => void } => {
  const document = front.ownerDocument
  const marked: Array<HTMLElement> = []
  let way = new Set<Element>()
  let ends = new Set<Element>()
  const unmark = () => {
    for (const element of marked.splice(0)) element.inert = false
  }
  // Marked again from the start, so that toasts that came in where the page was inert are not inert.
  const mark = () => {
    unmark()
    ends = new Set([front, ...document.querySelectorAll(toastsSelector)])
    way = new Set()
    for (const end of ends) for (let at: Element | null = end; at !== null; at = above(at)) way.add(at)
    const walk = (parent: Element) => {
      for (const child of parent.children) {
        if (ends.has(child)) continue
        if (way.has(child)) walk(child)
        else if (child instanceof HTMLElement && !child.inert && child.localName !== "script") {
          child.inert = true
          marked.push(child)
        }
      }
    }
    if (document.body !== null) walk(document.body)
  }
  // Only what comes in next to the way to the frame or to the toasts can be usable when it must not be.
  const changed = new MutationObserver((records) => {
    if (
      records.some((record) => record.target instanceof Element && way.has(record.target) && !ends.has(record.target))
    )
      mark()
  })
  const press = (event: MouseEvent) => {
    if (!(event.target instanceof Node && front.contains(event.target)) && !inToasts(event.target))
      event.preventDefault()
  }
  mark()
  if (document.body !== null) changed.observe(document.body, { childList: true, subtree: true })
  document.addEventListener("mousedown", press, { capture: true })
  return {
    undo: () => {
      changed.disconnect()
      document.removeEventListener("mousedown", press, { capture: true })
      unmark()
    }
  }
}

/** Marks the page again for the frame in front now, if there is one. */
const remark = () => {
  marks?.undo()
  marks = undefined
  const front = fronts.findLast((frame) => frame.isConnected)
  if (front !== undefined) marks = markAround(front)
}

/**
 * Puts a frame in front of the page, over everything, and gives what it
 * gives to take it back. It is in the browser's top layer as a popover,
 * and is open as a `dialog` that is not modal, which gives the focus to
 * what is in it. The rest of the page is made inert, but not the toasts,
 * and the toasts are put over the frame. Keys of the page, such as its
 * `shortcuts`, do not work while it is in front.
 *
 * Taken back, it is closed and out of the top layer, and the page is as it
 * was. If the focus was in it, or it was taken out of the page with the
 * focus, the focus goes back to what had it before. Neither moves the
 * page.
 *
 * Where a browser has no popover, it is a modal `dialog` all the same.
 */
export const inFront = (frame: HTMLDialogElement): (() => void) => {
  const before = frame.ownerDocument.activeElement
  const back = keepScroll(frame)
  if (typeof frame.showPopover !== "function") {
    if (!frame.open) frame.showModal()
    back()
    return () => frame.close()
  }
  if (!frame.open) frame.show()
  if (!frame.matches(":popover-open")) frame.showPopover()
  back()
  fronts.push(frame)
  remark()
  raiseToasts(frame.ownerDocument)
  const release = HtmlSubscription.holdModal(frame)
  let taken = false
  return () => {
    if (taken) return
    taken = true
    release()
    fronts.splice(fronts.indexOf(frame), 1)
    remark()
    const active = frame.ownerDocument.activeElement
    const focused =
      frame.contains(active) || (!frame.isConnected && (active === null || active === frame.ownerDocument.body))
    const back = keepScroll(frame)
    if (frame.matches(":popover-open")) frame.hidePopover()
    if (frame.open) frame.close()
    if (focused && before instanceof HTMLElement && before.isConnected) before.focus({ preventScroll: true })
    back()
  }
}

/** A frame while it is in front: it is put there when this starts, and taken back when it ends. It gives nothing. */
const holdInFront = (frame: HTMLDialogElement): Stream.Stream<never> =>
  Stream.callback<never>(() =>
    Effect.acquireRelease(
      Effect.sync(() => inFront(frame)),
      (back) => Effect.sync(back)
    )
  )

/** Whether a frame is the one in front of all the others. Only that one is asked to close. */
const isFront = (frame: HTMLElement): boolean => fronts.findLast((other) => other.isConnected) === frame

/** A popover that closes by itself when Escape is pressed. Escape is for it, then, and not for what is under it. */
const closesByItself = "[popover]:popover-open:not([popover='manual'], [popover='hint'])"

/** Whether a press is outside what is seen of a frame: not on it, and not on the toasts, which are over it. */
const outside = (frame: HTMLElement, seen: string, { target }: Event): boolean => {
  const part = frame.querySelector(seen)
  return part !== null && !(target instanceof Node && part.contains(target)) && !inToasts(target)
}

/**
 * Calls `ask` every time the frame in front is asked to close: Escape, or,
 * where it says what is `seen` of it, a press that starts and ends outside
 * that. Both ends of a press are listened for from the first, so that no
 * press is too quick to be seen. It gives back what stops it.
 *
 * Nothing done to the toasts asks it to close: not a press on them, and
 * not Escape while the focus is in them. Escape that something else has
 * used, or that is for an open popover, does not either. A frame under
 * another is not asked.
 */
const onAsksToClose = (frame: HTMLElement, seen: string | undefined, ask: () => void): (() => void) => {
  const document = frame.ownerDocument
  let started = false
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return
    if (!isFront(frame) || inToasts(event.target) || document.querySelector(closesByItself) !== null) return
    event.preventDefault()
    ask()
  }
  const down = (event: Event) => {
    started = seen !== undefined && isFront(frame) && outside(frame, seen, event)
  }
  const up = (event: Event) => {
    if (started && seen !== undefined && isFront(frame) && outside(frame, seen, event)) ask()
    started = false
  }
  document.addEventListener("keydown", key)
  document.addEventListener("pointerdown", down, { capture: true, passive: true })
  document.addEventListener("pointerup", up, { capture: true, passive: true })
  return () => {
    document.removeEventListener("keydown", key)
    document.removeEventListener("pointerdown", down, { capture: true })
    document.removeEventListener("pointerup", up, { capture: true })
  }
}

/** Every time the frame in front is asked to close, as `onAsksToClose` says. */
export const asksToClose = (frame: HTMLElement, seen?: string): Stream.Stream<void> =>
  Stream.callback<void>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => onAsksToClose(frame, seen, () => Queue.offerUnsafe(queue, undefined))),
      (stop) => Effect.sync(stop)
    )
  )

/**
 * Puts a dialog in front while the Model says it is open, and says when it
 * is asked to close: by Escape, and, if it is not a question that must be
 * answered, by a press outside it. The Model decides.
 */
const InFront = Mount.makeStream(
  "InFront",
  { args: { open: Schema.Boolean, alert: Schema.Boolean } },
  (frame: HTMLElement, _args, changes) =>
    frame instanceof HTMLDialogElement
      ? changes.pipe(
          Stream.changesWith((a, b) => a.open === b.open && a.alert === b.alert),
          Stream.switchMap(({ open, alert }) =>
            open
              ? Stream.merge(holdInFront(frame), asksToClose(frame, alert ? undefined : `.${styles.modal}`))
              : Stream.empty
          )
        )
      : Stream.empty
)

/**
 * What is seen of a dialog, inside its frame: its title, the button that
 * closes it, what is in it, and what is at its bottom. A dialog the Model
 * opens and one the browser opens are the same in this.
 */
const surface = <Msg, R>(
  h: Html.H<Msg>,
  look: ReadonlyArray<string | false>,
  id: string,
  title: string,
  close: View.Input<Msg>,
  body: View.Input<Msg, R>,
  foot?: View.Input<Msg>
) =>
  h.div.class(styles.modal, ...look).children(
    h.div
      .class(styles["modal-head"])
      .children(h.h2.class(styles["modal-title"], text["role-heading"]).attr("id", id).children(title), close),
    // Its own box only where a narrow window needs one to scroll in; everywhere else what is in it is laid out as the dialog's own.
    h.div.class(styles["modal-body"]).children(body),
    foot
  )

/** The Model decides when it is open. */
export const modal = <Msg, R>(
  h: Html.H<Msg>,
  look: ReadonlyArray<string | false>,
  options: {
    readonly open: boolean
    readonly title: string
    readonly close: { readonly label: string; readonly onPress: Msg }
    readonly alert?: boolean
  },
  children: ReadonlyArray<Child<Kind, Msg, R>>,
  /** What comes after its children, at its bottom. */
  foot?: View.Input<Msg>
) => {
  const id = h.id("s-ui-dialog-title")
  return (
    h.dialog
      .class(styles["modal-frame"])
      .attr("role", options.alert === true ? "alertdialog" : undefined)
      .attr("aria-labelledby", id)
      // It is the only part of the page that can be used while it is open, but for the toasts.
      .attr("aria-modal", "true")
      // In front of the page, over everything but the toasts, while it is open. The script puts it there.
      .attr("popover", "manual")
      .onMount(
        InFront({ open: options.open, alert: options.alert === true }).pipe(Mount.map(() => options.close.onPress))
      )
      .children(
        // The `dialog` element is only a frame. What is seen is in it.
        surface(
          h,
          look,
          id,
          options.title,
          content(
            button(h).button({ kind: "secondary", icon: "close", onClick: options.close.onPress }, options.close.label)
          ),
          inner(children),
          foot
        )
      )
  )
}

/**
 * A dialog with nothing in the Model: a button says what to do with
 * `commandfor`, the `id` of the dialog, and `command`, which is
 * `show-modal` or `close`. With no script, the browser does that, and the
 * dialog is a modal `dialog`. A browser with no `commandfor` takes the
 * button's `popovertarget` in place of it, and the dialog is a popover:
 * not modal, but open and closed by the same buttons. With the script, a press on such a button
 * puts the dialog in front, as one the Model opens, or takes it back: so
 * the toasts are over it, and can be pressed. Escape and a press outside
 * it close it, as they close a dialog the Model opens. It also closes when
 * `at` changes, such as when a link in it goes to another page: a link
 * does not close what it is in.
 */
const ByTheBrowser = Mount.make(
  "ByTheBrowser",
  { args: { at: Schema.String } },
  (frame: HTMLElement, _args, changes) => {
    const dialog = frame instanceof HTMLDialogElement ? frame : undefined
    if (dialog === undefined) return Effect.succeed(Component.noop)
    let held: { readonly back: () => void; readonly stop: () => void } | undefined
    const close = () => {
      const now = held
      held = undefined
      if (now !== undefined) {
        now.stop()
        now.back()
      } else if (dialog.open) dialog.close()
    }
    const open = () => {
      if (held !== undefined || dialog.open) return
      // The press that opens it is over before this listens: it is not a press outside it.
      held = { back: inFront(dialog), stop: onAsksToClose(dialog, `.${styles.modal}`, close) }
    }
    const stand = Stream.callback<void>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          // A press that is taken here is not done by the browser too.
          const press = (event: MouseEvent) => {
            const button = event.target instanceof Element ? event.target.closest("button[commandfor]") : null
            if (button === null || button.getAttribute("commandfor") !== dialog.id) return
            const command = button.getAttribute("command")
            if (command !== "show-modal" && command !== "close") return
            event.preventDefault()
            if (command === "show-modal") open()
            else close()
          }
          // Closed some other way, such as by a script: the page is made as it was.
          const closed = () => {
            if (held !== undefined) close()
          }
          document.addEventListener("click", press, { capture: true })
          dialog.addEventListener("close", closed)
          return () => {
            document.removeEventListener("click", press, { capture: true })
            dialog.removeEventListener("close", closed)
            close()
          }
        }),
        (stop) => Effect.sync(stop)
      )
    )
    const gone = changes.pipe(Stream.mapEffect(() => Effect.sync(close)))
    return Stream.merge(gone, stand).pipe(Stream.runDrain, Effect.as(Component.noop))
  }
)

/**
 * The same dialog, opened and closed with no Model. A button with
 * `commandfor` set to its `id` and `command="show-modal"` opens it. Give
 * the button `popovertarget` set to the `id` too, for the browsers that
 * have no `commandfor` when there is no script. A
 * press outside it, Escape or its own button closes it, and the focus goes
 * back to where it was. It closes too when `at` changes. The toasts are
 * over it, and can be pressed, as over a dialog the Model opens. It is for
 * what keeps nothing in the Model, such as the list of pages a narrow
 * window has behind the navigator's button.
 */
export const browserModal = <Msg>(
  h: Html.H<Msg>,
  look: ReadonlyArray<string | false>,
  options: { readonly id: string; readonly title: string; readonly close: string; readonly at: string },
  body: View.Input<Msg>
) => {
  const id = h.id("s-ui-dialog-title")
  return (
    h.dialog
      .class(styles["modal-frame"])
      .attr("id", options.id)
      .attr("aria-labelledby", id)
      // It is the only part of the page that can be used while it is open, but for the toasts.
      .attr("aria-modal", "true")
      // In front of the page, over everything but the toasts, while it is open. The script puts it there.
      .attr("popover", "manual")
      .onMount(ByTheBrowser({ at: options.at }))
      .children(
        surface(
          h,
          look,
          id,
          options.title,
          // The same button as the one that closes a dialog the Model opens.
          h.button
            .class(buttonLook("secondary"))
            .attr("type", "button")
            .attr("commandfor", options.id)
            .attr("command", "close")
            // For a browser with no `commandfor`, when there is no script.
            .attr("popovertarget", options.id)
            .attr("popovertargetaction", "hide")
            .children(leading(h, "close"), options.close),
          body
        )
      )
  )
}

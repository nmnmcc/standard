/**
 * What a `dialog` is made of: a modal `dialog` element with a title and
 * the button that closes it. The element itself is a frame that is not
 * seen: from the top of the window down to the navigator's tabs, and from
 * its column at the side to the other edge. So what is in it is over a bar
 * along the top, but never over the tabs or the column, though a modal
 * `dialog` is over everything else there is.
 *
 * @since 0.4.0
 */
import { Effect, Queue, Schema, Stream } from "effect"
import { Component, Mount, type View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, content, contents as inner, type Kind } from "../../Node.ts"
import { button, look as buttonLook } from "../../standard/button/button.ts"
import { leading } from "../../standard/icon/icon.ts"
import styles from "./modal.module.css"

/** Whether a press is outside what is seen of a dialog. */
const outside = (frame: HTMLElement, { target }: Event): boolean => {
  const seen = frame.querySelector(`.${styles.modal}`)
  return seen !== null && !(target instanceof Node && seen.contains(target))
}

/**
 * Calls `press` for every press that starts and ends outside what is seen
 * of a dialog, at the moment it ends. Both ends are listened for from the
 * first, so that no press is too quick to be seen. It gives back what
 * stops it.
 */
const onPressOutside = (frame: HTMLElement, press: () => void): (() => void) => {
  let started = false
  const down = (event: Event) => {
    started = outside(frame, event)
  }
  const up = (event: Event) => {
    if (started && outside(frame, event)) press()
    started = false
  }
  document.addEventListener("pointerdown", down, { capture: true, passive: true })
  document.addEventListener("pointerup", up, { capture: true, passive: true })
  return () => {
    document.removeEventListener("pointerdown", down, { capture: true })
    document.removeEventListener("pointerup", up, { capture: true })
  }
}

/** Every press that starts and ends outside what is seen of a dialog. */
const pressesOutside = (frame: HTMLElement): Stream.Stream<void> =>
  Stream.callback<void>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() => onPressOutside(frame, () => Queue.offerUnsafe(queue, undefined))),
      (stop) => Effect.sync(stop)
    )
  )

/**
 * A press outside a dialog closes it: one that starts and ends outside
 * what is seen of it. `closedby="any"` says so, and this does the
 * same where the browser does not know that attribute. It listens only
 * while the dialog is open, and is not a question that must be answered.
 */
const PressOutside = Mount.makeStream(
  "PressOutside",
  { args: { open: Schema.Boolean } },
  (frame: HTMLElement, _args, changes) =>
    "closedBy" in HTMLDialogElement.prototype
      ? Stream.empty
      : changes.pipe(Stream.switchMap(({ open }) => (open ? pressesOutside(frame) : Stream.empty)))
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
    h.div.class(styles["modal-head"]).children(h.h2.class(styles["modal-title"]).attr("id", id).children(title), close),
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
      // A question that must be answered isn't dismissed by a press outside it.
      .attr("closedby", options.alert === true ? "closerequest" : "any")
      .modal(options.open)
      .on("cancel", options.close.onPress)
      .onMount(
        PressOutside({ open: options.open && options.alert !== true }).pipe(Mount.map(() => options.close.onPress))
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
 * A dialog the browser opens and closes, with nothing in the Model: a
 * button says so with `commandfor`, the `id` of the dialog, and
 * `command`, which is `show-modal` or `close`. `closedby="any"` closes it
 * on a press outside it. Where the browser does not know these, this does
 * the same: a press on such a button opens or closes the dialog, and a
 * press outside it closes it. It also closes when `at` changes, such as
 * when a link in it goes to another page: a link does not close what it
 * is in.
 */
const ByTheBrowser = Mount.make(
  "ByTheBrowser",
  { args: { at: Schema.String } },
  (frame: HTMLElement, _args, changes) => {
    const dialog = frame instanceof HTMLDialogElement ? frame : undefined
    if (dialog === undefined) return Effect.succeed(Component.noop)
    const close = () => {
      if (dialog.open) dialog.close()
    }
    // What the browser does not know is done here, at the moment of the press. So a press outside is judged by whether the dialog
    // is open as the press ends, not after the press that opens it.
    const stand = Stream.callback<void>(() =>
      Effect.acquireRelease(
        Effect.sync(() => {
          const press = (event: Event) => {
            const button = event.target instanceof Element ? event.target.closest("button[commandfor]") : null
            if (button === null || button.getAttribute("commandfor") !== dialog.id) return
            const command = button.getAttribute("command")
            if (command === "show-modal" && !dialog.open) dialog.showModal()
            if (command === "close") close()
          }
          const commands = !("command" in HTMLButtonElement.prototype)
          if (commands) document.addEventListener("click", press)
          const stopOutside = "closedBy" in HTMLDialogElement.prototype ? () => {} : onPressOutside(dialog, close)
          return () => {
            if (commands) document.removeEventListener("click", press)
            stopOutside()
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
 * The same dialog, opened and closed by the browser in place of the Model.
 * A button with `commandfor` set to its `id` and `command="show-modal"`
 * opens it. A press outside it, Escape or its own button closes it, and
 * the focus goes back to where it was. It closes too when `at` changes.
 * The Model keeps nothing for it. It
 * is for what keeps nothing in the Model, such as the list of pages a
 * narrow window has behind the navigator's button.
 */
export const browserModal = <Msg>(
  h: Html.H<Msg>,
  look: ReadonlyArray<string | false>,
  options: { readonly id: string; readonly title: string; readonly close: string; readonly at: string },
  body: View.Input<Msg>
) => {
  const id = h.id("s-ui-dialog-title")
  return h.dialog
    .class(styles["modal-frame"])
    .attr("id", options.id)
    .attr("aria-labelledby", id)
    .attr("closedby", "any")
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
          .children(leading(h, "close"), options.close),
        body
      )
    )
}

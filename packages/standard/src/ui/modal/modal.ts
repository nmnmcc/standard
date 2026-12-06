/**
 * What a `sheet` and a `dialog` share: a modal `dialog` element with a
 * title and the button that closes it. The element itself is a frame that
 * is not seen: the part of the window that is not the navigator's. So what
 * is in it is never over the navigator, though a modal `dialog` is over
 * everything else there is.
 *
 * @since 0.4.0
 */
import type { View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { type Child, content, contents as inner, type Kind } from "../../Node.ts"
import { button } from "../../standard/button/button.ts"
import styles from "./modal.module.css"

/** The Model decides when it is open. */
export const modal = <Msg, R>(
  h: Html.H<Msg>,
  name: "sheet" | "dialog",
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
  const id = h.id(`s-ui-${name}-title`)
  return (
    h.dialog
      .class(styles["modal-frame"])
      .attr("role", options.alert === true ? "alertdialog" : undefined)
      .attr("aria-labelledby", id)
      // A question that must be answered isn't dismissed by a press outside it.
      .attr("closedby", options.alert === true ? "closerequest" : "any")
      .modal(options.open)
      .on("cancel", options.close.onPress)
      .children(
        // The `dialog` element is only a frame: the part of the window that is not the navigator's. What is seen is this, inside it.
        h.div.class(styles.modal, ...look).children(
          h.div
            .class(styles["modal-head"])
            .children(
              h.h2.class(styles["modal-title"]).attr("id", id).children(options.title),
              content(
                button(h).button(
                  { kind: "secondary", icon: "close", onClick: options.close.onPress },
                  options.close.label
                )
              )
            ),
          // Its own box only where a sheet needs one to scroll in; everywhere else its children are laid out as the dialog's own.
          h.div.class(styles["modal-body"]).children(inner(children)),
          foot
        )
      )
  )
}

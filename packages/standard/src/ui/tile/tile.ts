/**
 * `tile`: one large thing to press.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { tone } from "../../standard/tokens/classes.ts"
import type { Colour, Tone } from "../../standard/tokens/tokens.ts"
import control from "../control/control.module.css"
import { line } from "../control/control.ts"
import { type Icon, iconOf } from "../../standard/icon/icon.ts"
import styles from "./tile.module.css"

export const tile = <Msg>(h: Html.H<Msg>) => ({
  /** One large thing to press: a pictogram, a figure, a name and a note. With a colour, it is filled with it. */
  tile: (options: {
    readonly label: string
    readonly onPress: Msg
    readonly value?: string
    readonly note?: string
    readonly icon?: Icon
    readonly colour?: Colour
    readonly tone?: Tone
    readonly disabled?: boolean
  }): Node<"block", Msg> =>
    node(
      h.button
        .class(control.control, styles.tile, options.tone !== undefined && tone(options.tone), line(options.colour))
        .attr("type", "button")
        .disabled(options.disabled === true)
        .on("click", options.onPress)
        .children(
          options.icon !== undefined && h.span.class(styles["tile-icon"]).children(iconOf(h, options.icon)),
          options.value !== undefined && h.span.class(styles["tile-value"]).children(options.value),
          h.span.class(styles["tile-label"]).children(options.label),
          options.note !== undefined && h.span.class(styles["tile-note"]).children(options.note)
        )
    )
})

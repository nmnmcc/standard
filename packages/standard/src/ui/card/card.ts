/**
 * `card`: a surface that sets some content apart.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { gap, tone } from "../../standard/tokens/classes.ts"
import type { Colour, Space, Tone } from "../../standard/tokens/tokens.ts"
import styles from "./card.module.css"
import { type Actions, actions, line } from "../control/control.ts"

export const card = <Msg>(h: Html.H<Msg>) => ({
  /** A surface that sets some content apart: a tint of the page, or with a colour, filled with it. Unlike a tile, it is not pressed; what is pressed is its `actions`. */
  card: <R = never>(
    options: {
      readonly colour?: Colour
      readonly tone?: Tone
      readonly gap?: Space
      /**
       * What can be done about what the card shows, such as paying the sum it adds up: large buttons across
       * its foot, edge to edge, as the answers of a `dialog` are. A button set under a card, with a gap
       * between, does not say what it acts on.
       */
      readonly actions?: Actions<Msg>
    },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.div
        .class(
          styles.card,
          options.tone === undefined ? undefined : tone(options.tone),
          options.gap === undefined ? undefined : gap(options.gap),
          line(options.colour),
          // Given a colour, it is a block of it, edge to edge.
          options.colour !== undefined && tone("accent")
        )
        .children(
          inner(children),
          (options.actions ?? []).length > 0 && actions(h, styles["card-actions"], options.actions ?? [])
        )
    )
})

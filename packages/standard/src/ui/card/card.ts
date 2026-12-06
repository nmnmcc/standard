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
import { line } from "../control/control.ts"

export const card = <Msg>(h: Html.H<Msg>) => ({
  /** A surface that sets some content apart: a tint of the page, or with a colour, filled with it. Unlike a tile, it is not pressed. */
  card: <R = never>(
    options: { readonly colour?: Colour; readonly tone?: Tone; readonly gap?: Space },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.div
        .class(
          styles.card,
          options.tone === undefined ? undefined : tone(options.tone),
          options.gap === undefined ? undefined : gap(options.gap),
          line(options.colour)
        )
        .children(inner(children))
    )
})

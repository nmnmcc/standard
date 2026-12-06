/**
 * `bullet`: a letter or a number on a colour.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import styles from "./bullet.module.css"
import { line } from "../control/control.ts"

export const bullet = <Msg>(h: Html.H<Msg>) => ({
  /** A bullet: a letter or a number on a colour, for telling things of one kind apart by both at once. */
  bullet: (options: { readonly colour?: Colour }, label: string): Node<"inline", Msg> =>
    node(h.span.class(styles.bullet, line(options.colour)).children(label))
})

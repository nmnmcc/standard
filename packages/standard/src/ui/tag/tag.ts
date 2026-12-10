/**
 * `tag`: a word that says what state or kind a thing is.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import { line } from "../control/control.ts"
import { type Icon, leading } from "../../standard/icon/icon.ts"
import text from "../../standard/text/text.module.css"
import styles from "./tag.module.css"

export const tag = <Msg>(h: Html.H<Msg>) => ({
  /** A word that says what state or kind a thing is. */
  tag: (options: { readonly colour?: Colour; readonly icon?: Icon }, label: string): Node<"inline", Msg> =>
    node(h.span.class(styles.tag, text["role-label"], line(options.colour)).children(leading(h, options.icon), label))
})

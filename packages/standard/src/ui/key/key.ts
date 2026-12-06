/**
 * `key`: a key of the keyboard.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./key.module.css"

export const key = <Msg>(h: Html.H<Msg>) => ({
  /** A key of the keyboard. */
  key: (label: string): Node<"inline", Msg> => node(h.kbd.class(styles.key).children(label))
})

/**
 * `page`: the root of a page.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { accent, on } from "../tokens/classes.ts"
import styles from "./page.module.css"
import type { Colour, Scheme } from "../tokens/tokens.ts"

export const page = <Msg>(h: Html.H<Msg>) => ({
  /**
   * The root of a page: sets the type, the ground and the accent colour, and
   * its width is what the columns collapse against. `scheme` sets the light
   * or the dark scheme; left out, it follows the reader's system.
   */
  page: <R = never>(
    options: { readonly accent?: Colour; readonly scheme?: Scheme },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.div
        .class(
          styles.page,
          on(options.accent, accent),
          options.scheme === "light" && styles["scheme-light"],
          options.scheme === "dark" && styles["scheme-dark"]
        )
        .children(inner(children))
    )
})

/**
 * `form`: fields, and what sends them.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, type Kind, node, type Node } from "../../Node.ts"
import { gap, on } from "../tokens/classes.ts"
import layout from "../layout/layout.module.css"
import type { Space } from "../tokens/tokens.ts"

export const form = <Msg>(h: Html.H<Msg>) => ({
  /** A form. Its children stack, and the browser's own validation is off: the Model says what is wrong. */
  form: <R = never>(
    options: { readonly onSubmit: Msg; readonly gap?: Space },
    ...children: ReadonlyArray<Child<Kind, Msg, R>>
  ): Node<"block", Msg, R> =>
    node(
      h.form
        .class(layout.stack, on(options.gap, gap))
        .attr("novalidate", "")
        .on("submit", options.onSubmit)
        .children(inner(children))
    )
})

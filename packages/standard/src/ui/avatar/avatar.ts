/**
 * `avatar`: a person, shown by a picture or by their initials.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./avatar.module.css"

export const avatar = <Msg>(h: Html.H<Msg>) => ({
  /** A person, shown by a picture or by their initials. */
  avatar: (options: { readonly name: string; readonly src?: string }): Node<"inline", Msg> =>
    node(
      h.span
        .class(styles.avatar)
        .attr("role", "img")
        .attr("aria-label", options.name)
        .children(
          options.src === undefined
            ? options.name
                .split(/\s+/)
                .slice(0, 2)
                .map((word) => word.slice(0, 1))
                .join("")
            : h.img.attr("src", options.src).attr("alt", "")
        )
    )
})

/**
 * `image`: a picture, cropped to a ratio.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { on } from "../tokens/classes.ts"
import styles from "./image.module.css"
import type { Ratio } from "../tokens/tokens.ts"

const ratios = { "1/1": "1x1", "4/3": "4x3", "3/2": "3x2", "16/9": "16x9", "3/4": "3x4", "2/3": "2x3" } as const

export const image = <Msg>(h: Html.H<Msg>) => ({
  /**
   * An image, cropped to a ratio. With a `caption`, it is a figure: the
   * caption is set small under it, and belongs to it for a screen reader.
   */
  image: (options: {
    readonly src: string
    readonly alt: string
    readonly ratio?: Ratio
    readonly caption?: string
  }): Node<"block", Msg> => {
    const img = h.img
      .class(
        styles.image,
        on(options.ratio, (ratio) => styles[`ratio-${ratios[ratio]}`])
      )
      .attr("src", options.src)
      .attr("alt", options.alt)
      .attr("loading", "lazy")
    return node(
      options.caption === undefined
        ? img
        : h.figure.class(styles.figure).children(img, h.figcaption.children(options.caption))
    )
  }
})

/**
 * `image`: a picture, cropped to a ratio.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { on } from "../tokens/classes.ts"
import { SampleColour, type When } from "../tokens/tint.ts"
import styles from "./image.module.css"
import type { Ratio } from "../tokens/tokens.ts"

const ratios = { "1/1": "1x1", "4/3": "4x3", "3/2": "3x2", "16/9": "16x9", "3/4": "3x4", "2/3": "2x3" } as const

/** The same picture at one more width: where it is, and how many pixels wide it is. */
export interface Source {
  readonly src: string
  readonly width: number
}

/** What the browser needs to choose a picture of the right size. */
export interface Sources {
  /**
   * The same picture at other widths. The browser loads the smallest one
   * that fills the place on a screen of its density. `src` is still loaded
   * by a browser that does not choose.
   */
  readonly srcset?: ReadonlyArray<Source>
  /**
   * How wide the picture is on the page, as the `sizes` of HTML gives it,
   * such as `"(min-width: 48rem) 50vw, 100vw"`. Left out, it is the width of
   * the window. A browser that can see the width for itself uses that first.
   */
  readonly sizes?: string
}

/**
 * The `srcset` and `sizes` of an `img`, or nothing when there are no other
 * widths. A picture is loaded only when it comes near the window, so
 * `sizes` starts with `auto`: the browser takes the width the picture is
 * laid out at, and a browser that does not know `auto` goes on to the next.
 */
export const sourcesOf = (sources: Sources): { readonly srcset?: string; readonly sizes?: string } =>
  sources.srcset === undefined || sources.srcset.length === 0
    ? {}
    : {
        srcset: sources.srcset.map((source) => `${source.src} ${Math.round(source.width)}w`).join(", "),
        sizes: `auto, ${sources.sizes ?? "100vw"}`
      }

export const image = <Msg>(h: Html.H<Msg>) => ({
  /**
   * An image, cropped to a ratio. With a `caption`, it is a figure: the
   * caption is set small under it, and belongs to it for a screen reader.
   * With `srcset`, the browser loads the width that fits.
   *
   * With `sample`, the picture has a say in the colour of the page. The
   * grounds and the surfaces take its colour by degrees, as much as it
   * counts; the accent takes it, turned a little towards the theme's own,
   * once it counts more than the theme. Both go back when it no longer
   * counts. `"visible"`: while it is in the window, for as much of the
   * window as it fills, from the first part of it that is seen.
   * `"mounted"`: for as long as it is on the page, as much as one that
   * fills the window. A picture
   * from another origin is sampled only if that origin lets it be read
   * (CORS); it is shown either way.
   */
  image: (
    options: {
      readonly src: string
      readonly alt: string
      readonly ratio?: Ratio
      readonly caption?: string
      /** Mix the colour of the picture into the colour of the page, and when. */
      readonly sample?: When
    } & Sources
  ): Node<"block", Msg> => {
    const { srcset, sizes } = sourcesOf(options)
    const img = h.img
      .class(
        styles.image,
        on(options.ratio, (ratio) => styles[`ratio-${ratios[ratio]}`])
      )
      .attr("src", options.src)
      .attr("srcset", srcset)
      .attr("sizes", sizes)
      .attr("alt", options.alt)
      .attr("loading", "lazy")
    const picture = options.sample === undefined ? img : img.onMount(SampleColour({ when: options.sample }))
    return node(
      options.caption === undefined
        ? picture
        : h.figure.class(styles.figure).children(picture, h.figcaption.children(options.caption))
    )
  }
})

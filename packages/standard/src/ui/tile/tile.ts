/**
 * `tile`: one large thing to press.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { ratio, tone } from "../../standard/tokens/classes.ts"
import type { Colour, Tone } from "../../standard/tokens/tokens.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import { type Actions, actions, line } from "../control/control.ts"
import { type Icon, iconOf } from "../../standard/icon/icon.ts"
import { type Sources, sourcesOf } from "../../standard/image/image.ts"
import styles from "./tile.module.css"

export const tile = <Msg>(h: Html.H<Msg>) => ({
  /** One large thing to press: a pictogram, a figure, a name and a note. With a colour, it is filled with it. */
  tile: (options: {
    readonly label: string
    /** What a press sends. Left out, give it an `href`: a tile that leads to a place is a link. */
    readonly onPress?: Msg
    /** Where it leads. */
    readonly href?: string
    readonly value?: string
    readonly note?: string
    readonly icon?: Icon
    /**
     * A picture across its top, edge to edge: what the tile leads to, when that is a thing to be seen. With
     * `srcset`, the browser loads the width that fits.
     */
    readonly image?: { readonly src: string; readonly alt: string } & Sources
    readonly colour?: Colour
    readonly tone?: Tone
    readonly disabled?: boolean
    /**
     * What can be done to the thing the tile shows, such as removing it from a list: large buttons across the
     * tile's foot, edge to edge, as the answers of a `dialog` are. A button set under a tile, with a gap between,
     * does not say what it acts on.
     */
    readonly actions?: Actions<Msg>
  }): Node<"block", Msg> => {
    const list = options.actions ?? []
    // The ground and the colour are those of the whole block: with an action they are set on what holds the two.
    const ground = [
      options.tone !== undefined && tone(options.tone),
      line(options.colour),
      // Given a colour, it is a block of it, edge to edge.
      options.colour !== undefined && tone("accent")
    ]
    const look = [control.control, styles.tile, ...(list.length === 0 ? ground : [])]
    const sources = options.image === undefined ? {} : sourcesOf(options.image)
    const body = [
      options.image !== undefined &&
        h.img
          .class(styles["tile-image"], ratio("3/2"))
          .attr("src", options.image.src)
          .attr("srcset", sources.srcset)
          .attr("sizes", sources.sizes)
          .attr("alt", options.image.alt)
          .attr("loading", "lazy"),
      options.icon !== undefined && h.span.class(styles["tile-icon"]).children(iconOf(h, options.icon)),
      options.value !== undefined &&
        h.span.class(styles["tile-value"], options.value.length > 8 && styles["tile-long"]).children(options.value),
      h.span.class(styles["tile-label"]).children(options.label),
      options.note !== undefined && h.span.class(styles["tile-note"], text["role-caption"]).children(options.note)
    ]
    const button = h.button
      .class(...look)
      .attr("type", "button")
      .disabled(options.disabled === true)
    const pressed =
      options.href !== undefined && options.disabled !== true
        ? h.a
            .class(...look)
            .attr("href", options.href)
            .children(body)
        : (options.onPress === undefined ? button : button.on("click", options.onPress)).children(body)
    if (list.length === 0) return node(pressed)
    return node(h.div.class(styles["tile-set"], ...ground).children(pressed, actions(h, styles["tile-actions"], list)))
  }
})

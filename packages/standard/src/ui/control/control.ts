/**
 * What the components share: a line's colour, native radio buttons, and the actions across the foot of a surface.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { accent } from "../../standard/tokens/classes.ts"
import type { Colour } from "../../standard/tokens/tokens.ts"
import { type Icon, leading } from "../../standard/icon/icon.ts"
import styles from "./control.module.css"

/** A colour of the language's, for telling things of one kind apart. It says which one, and nothing else. */
export const line = (colour: Colour | undefined): string | undefined =>
  colour === undefined ? undefined : `${accent(colour)} ${styles.lined}`

/** One of the values a `tabs`, a `choice` or an `options` offers. */
export interface Item<A extends string> {
  readonly value: A
  readonly label: string
  /** A pictogram before the label. */
  readonly icon?: Icon
  readonly disabled?: boolean
}

/**
 * An item of a list down the page, which may say how many there are of it:
 * how many results choosing it gives, for example. The app writes the
 * number, so it is written the way its language writes numbers.
 */
export interface Counted<A extends string> extends Item<A> {
  /** A number at the end of the row, such as `"1,204"`, in figures that are all as wide. */
  readonly count?: string
}

/** Native radio buttons under one name: the browser moves between them with the arrow keys. */
export const radios = <Msg, A extends string>(
  h: Html.H<Msg>,
  look: { readonly group: string; readonly item: string; readonly count?: string },
  options: {
    readonly name: string
    readonly value: A
    readonly onChange: (value: A) => Msg
    readonly items: ReadonlyArray<Counted<A>>
  }
) => {
  const name = h.id(`s-ui-${options.name}`)
  return h.div
    .class(look.group)
    .attr("role", "radiogroup")
    .children(
      options.items.map((item) =>
        h.label.class(styles.control, look.item).children(
          h.input
            .class(styles.native)
            .attr("type", "radio")
            .attr("name", name)
            .attr("value", item.value)
            .checked(item.value === options.value)
            .disabled(item.disabled === true)
            .on("change", () => options.onChange(item.value)),
          h.span.children(leading(h, item.icon), item.label),
          item.count !== undefined && h.span.class(look.count).children(item.count)
        )
      )
    )
}

/** One thing to do to what a surface shows or asks: an answer to a `dialog`, or what is done to the thing a `tile` shows. */
export interface Action<Msg> {
  readonly label: string
  /** What a press sends. Left out, the action submits the form it is in: a card or a sheet inside a `form` ends it this way. */
  readonly onPress?: Msg
  /** A pictogram before the label. */
  readonly icon?: Icon
  readonly disabled?: boolean
  /** The one that goes on: a block of the colour the surface's text is in. There is one at most, and it is last. */
  readonly primary?: boolean
}

/**
 * The actions of one surface: two at most, the one that goes on and the one
 * that doesn't. Alone, either may stand; together, the one that doesn't is
 * first and the `primary` one last. A third thing to do belongs in a `menu`.
 */
export type Actions<Msg> =
  | readonly []
  | readonly [Action<Msg>]
  | readonly [Action<Msg> & { readonly primary?: false }, Action<Msg> & { readonly primary: true }]

/**
 * The actions of a surface, across its foot: large buttons, edge to edge and
 * touching. One fills the foot; two share it, half each. They are part of
 * the surface, so there is no doubt what they act on; and each is a block of
 * its own, a step from the surface, so there is no doubt it can be pressed.
 */
export const actions = <Msg>(h: Html.H<Msg>, place: string, list: Actions<Msg>) =>
  h.div.class(styles.actions, place).children(
    list.map((action) => {
      const button = h.button
        .class(styles.control, styles.action, action.primary === true && styles["action-primary"])
        .attr("type", action.onPress === undefined ? "submit" : "button")
        .disabled(action.disabled === true)
      return (action.onPress === undefined ? button : button.on("click", action.onPress)).children(
        leading(h, action.icon),
        action.label
      )
    })
  )

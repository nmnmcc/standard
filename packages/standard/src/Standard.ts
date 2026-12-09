/**
 * Swiss Style, by construction, over `effect/ui`.
 *
 * A view written with this module gets `s` in place of `h`. `s` has no
 * class, no style and no attribute to reach for: every visual choice is a
 * token, and the stylesheet is the only place where a token gets a value. The
 * stylesheet is a typed CSS Module, so a token with no class in it doesn't
 * compile. Inside those limits the builders nest freely.
 *
 * @since 0.2.0
 */
// First, before any other stylesheet: it sets the order of the cascade layers.
import "./standard/tokens/tokens.module.css"
import type { Component, View } from "effect/ui"
import type { Html } from "effect/ui/html"
import { component as define, type Head, node, type Node } from "./Node.ts"
import { button } from "./standard/button/button.ts"
import { field } from "./standard/field/field.ts"
import { form } from "./standard/form/form.ts"
import { icon } from "./standard/icon/icon.ts"
import { image } from "./standard/image/image.ts"
import { layout } from "./standard/layout/layout.ts"
import { list } from "./standard/list/list.ts"
import { page } from "./standard/page/page.ts"
import { table } from "./standard/table/table.ts"
import { text } from "./standard/text/text.ts"

export { Icon } from "./standard/icon/icon.ts"
export { accent } from "./standard/tokens/accent.ts"
export * from "./standard/tokens/tokens.ts"

export type { Child, Head, Kind, Node } from "./Node.ts"

/**
 * The builders, bound to a view's `h`. A view gets them as `s`; a layer built
 * on top of this one adds its own builders to them. Each is in `src/standard`,
 * in the file named on its line.
 *
 * @since 0.3.0
 */
export const builders = <Msg, Props>(h: Html.H<Msg> & { readonly props: Props }) => ({
  /** The props of the component being rendered. */
  props: h.props,

  ...page(h), // `page`
  ...layout(h), // `section`, `grid`, `col`, `stack`, `row`, `rule`
  ...text(h), // `text`, `em`, `code`, `listing`, `quote`, `link`, `br`
  ...icon(h), // `icon`
  ...list(h), // `list`
  ...image(h), // `image`
  ...table(h), // `table`
  ...button(h), // `button`
  ...field(h), // `field`, `textarea`, `select`
  ...form(h), // `form`

  /**
   * Another component, placed by calling it with the helper passed in:
   * `s.child((h) => Counter(h, { props: { start: 1 } }))`. What it shows is
   * its own business, so this is where a chart or a map comes in.
   */
  child: <R = never>(place: (h: View.HelperBase<Msg, unknown>) => View.Child<Msg, R>): Node<"block", Msg, R> =>
    node(place(h))
})

/**
 * `s` in a view: the builders, bound to the component's messages and props.
 *
 * @since 0.2.0
 */
export type S<Msg, Props = unknown> = ReturnType<typeof builders<Msg, Props>>

/**
 * A component whose view is built with `s`.
 *
 * **Example** (A counter)
 *
 * ```ts
 * import { Standard } from "@nmnmcc/standard"
 * import { Schema } from "effect"
 * import { Component } from "effect/ui"
 *
 * const Logic = Component.define({
 *   name: "Counter",
 *   model: Schema.Number,
 *   message: Schema.Literal("ClickedAdd")
 * }).logic({
 *   init: () => 0,
 *   update: ($) => $.model + 1
 * })
 *
 * export const Counter = Standard.component(Logic, (s, count) =>
 *   s.page({},
 *     s.section({ as: "main", pad: 8 },
 *       s.grid({},
 *         s.col({ span: 8 },
 *           s.text("display", String(count)),
 *           s.button({ onClick: "ClickedAdd" }, "Add one")
 *         )
 *       )
 *     )
 *   )
 * )
 * ```
 *
 * @since 0.2.0
 */
export const component = <Name extends string, Props, Model, Msg, Events, R, L, Sl extends string, SR, Ch, RV>(
  logic: Component.Logic<Name, Props, Model, Msg, Events, R, L, Sl, SR, Ch>,
  view: (s: S<Msg, Props>, model: Model) => Node<"block", Msg, RV>,
  options: Head<Model, Props> = {}
) => define(logic, (h, model) => view(builders(h), model), options)

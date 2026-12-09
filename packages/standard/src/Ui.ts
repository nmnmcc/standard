/**
 * Interactive components in the language of `Standard`.
 *
 * The module is organised around what a person does to a component, not
 * around the screen: each builder is a thing to press, choose, switch,
 * follow or dismiss, and it behaves the same under a mouse, a finger and a
 * keyboard. What is on, selected or current is a block of colour, never a
 * line under or beside a word. An app has a `navigator`: everywhere one can
 * go, at the side of the page, along its top, or along its bottom.
 *
 * From the signage of public transport it takes how signs work, not how
 * they look: one thing said per sign, at a size read at a glance; direction
 * shown by position and by an arrow; colour telling things of one kind
 * apart, and never colour alone. It doesn't take lines, stations or maps:
 * an app isn't a network.
 *
 * `s` here is `Standard`'s `s` with these builders added.
 *
 * @since 0.1.0
 */
import type { Component } from "effect/ui"
import type { Html } from "effect/ui/html"
import { component as define, type Head, type Node } from "./Node.ts"
import * as Standard from "./Standard.ts"
import { arrow } from "./ui/arrow/arrow.ts"
import { avatar } from "./ui/avatar/avatar.ts"
import { bars } from "./ui/bars/bars.ts"
import { board } from "./ui/board/board.ts"
import { bullet } from "./ui/bullet/bullet.ts"
import { card } from "./ui/card/card.ts"
import { carousel } from "./ui/carousel/carousel.ts"
import { check } from "./ui/check/check.ts"
import { choice } from "./ui/choice/choice.ts"
import { dialog } from "./ui/dialog/dialog.ts"
import { disclosure } from "./ui/disclosure/disclosure.ts"
import { flap } from "./ui/flap/flap.ts"
import { fullscreen } from "./ui/fullscreen/fullscreen.ts"
import { item } from "./ui/item/item.ts"
import { key } from "./ui/key/key.ts"
import { lines } from "./ui/lines/lines.ts"
import { menu } from "./ui/menu/menu.ts"
import { navigator } from "./ui/navigator/navigator.ts"
import { notice } from "./ui/notice/notice.ts"
import { options } from "./ui/options/options.ts"
import { pager } from "./ui/pager/pager.ts"
import { pagination } from "./ui/pagination/pagination.ts"
import { pie } from "./ui/pie/pie.ts"
import { popover } from "./ui/popover/popover.ts"
import { progress } from "./ui/progress/progress.ts"
import { radar } from "./ui/radar/radar.ts"
import { radial } from "./ui/radial/radial.ts"
import { route } from "./ui/route/route.ts"
import { sheet } from "./ui/sheet/sheet.ts"
import { skeleton } from "./ui/skeleton/skeleton.ts"
import { slider } from "./ui/slider/slider.ts"
import { stepper } from "./ui/stepper/stepper.ts"
import { tabs } from "./ui/tabs/tabs.ts"
import { tag } from "./ui/tag/tag.ts"
import { tile } from "./ui/tile/tile.ts"
import { toasts } from "./ui/toasts/toasts.ts"
import { toggle } from "./ui/toggle/toggle.ts"
import { trail } from "./ui/trail/trail.ts"

export { Direction } from "./ui/arrow/arrow.ts"
export type { Action, Actions, Item } from "./ui/control/control.ts"
export { Hold, Place } from "./ui/navigator/navigator.ts"
export { Level } from "./ui/notice/notice.ts"
export type { Points, Series, UpToEight, UpToFive, UpToThree } from "./ui/plot/plot.ts"
export type { Part } from "./ui/pie/pie.ts"

/**
 * The language's builders and the components, bound to a view's `h`. Each
 * component is in `src/ui`, in the file of its name, with its stylesheet
 * beside it.
 *
 * @since 0.1.0
 */
export const builders = <Msg, Props>(h: Html.H<Msg> & { readonly props: Props }) => ({
  ...Standard.builders(h),

  // What the components are labelled with.
  ...bullet(h),
  ...arrow(h),
  ...flap(h),
  ...tag(h),
  ...avatar(h),
  ...key(h),

  // Things to press, choose and switch.
  ...tile(h),
  ...tabs(h),
  ...choice(h),
  ...options(h),
  ...toggle(h),
  ...check(h),
  ...slider(h),
  ...stepper(h),
  ...menu(h),

  // What is shown, and how far along it is.
  ...card(h),
  ...item(h),
  ...board(h),
  ...route(h),
  ...progress(h),
  ...skeleton(h),
  ...carousel(h),
  ...fullscreen(h),

  // What numbers look like: charts, each with its numbers as a table.
  ...lines(h),
  ...bars(h),
  ...pie(h),
  ...radial(h),
  ...radar(h),

  // More, on request, and what a person is told.
  ...disclosure(h),
  ...popover(h),
  ...sheet(h),
  ...dialog(h),
  ...notice(h),
  ...toasts(h),

  // Where one is, where one came from, where one can go.
  ...navigator(h),
  ...trail(h),
  ...pager(h),
  ...pagination(h)
})

/**
 * `s` in a view: the language's builders and the components.
 *
 * @since 0.1.0
 */
export type S<Msg, Props = unknown> = ReturnType<typeof builders<Msg, Props>>

/**
 * A component whose view is built with `s`.
 *
 * **Example** (A switch)
 *
 * ```ts
 * import { Ui } from "@nmnmcc/standard"
 * import { Schema } from "effect"
 * import { Component } from "effect/ui"
 *
 * const Logic = Component.define({
 *   name: "StepFree",
 *   model: Schema.Boolean,
 *   message: Schema.Literal("Switched")
 * }).logic({
 *   init: () => false,
 *   update: ($) => !$.model
 * })
 *
 * export const StepFree = Ui.component(Logic, (s, on) =>
 *   s.page({},
 *     s.section({ as: "main" },
 *       s.toggle({ label: "Step-free routes only", on, onChange: () => "Switched" })
 *     )
 *   )
 * )
 * ```
 *
 * @since 0.1.0
 */
export const component = <Name extends string, Props, Model, Msg, Events, R, L, Sl extends string, SR, Ch, RV>(
  logic: Component.Logic<Name, Props, Model, Msg, Events, R, L, Sl, SR, Ch>,
  view: (s: S<Msg, Props>, model: Model) => Node<"block", Msg, RV>,
  options: Head<Model, Props> = {}
) => define(logic, (h, model) => view(builders(h), model), options)

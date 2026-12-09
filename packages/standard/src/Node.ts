/**
 * What the builders make and take.
 *
 * @since 0.3.0
 */
import type { Component, View } from "effect/ui"
import { Html, type HtmlHead } from "effect/ui/html"

/**
 * The key a node keeps its content under. The package doesn't export it from
 * its main entry point, so a page can't make a node or open one.
 */
export const TypeId: unique symbol = Symbol("@nmnmcc/standard/Node")

/** Whether a node is a block of the layout or a run of text. */
export type Kind = "block" | "inline"

/** What a builder returns, and all a builder takes. */
export interface Node<K extends Kind, Msg, R = never> {
  readonly [TypeId]: View.Content<Msg, R>
  readonly "~K"?: K
}

/** A child of a builder: a node, text, or a hole that renders nothing. */
export type Child<K extends Kind, Msg, R = never> = Node<K, Msg, R> | string | false | null | undefined

/** Wraps what `h` built as a node. */
export const node = <K extends Kind, Msg, R>(content: View.Content<Msg, R>): Node<K, Msg, R> => ({ [TypeId]: content })

/** What a node holds, to pass to `h`. */
export const content = <K extends Kind, Msg, R>(self: Node<K, Msg, R>): View.Content<Msg, R> => self[TypeId]

/** What children hold, to pass to `.children(...)`. */
export const contents = <K extends Kind, Msg, R>(children: ReadonlyArray<Child<K, Msg, R>>) =>
  children.map((child) => (typeof child === "object" && child !== null ? child[TypeId] : child))

/** What a component may put in the document's head, from its model and props: such as `Standard.accent`. */
export interface Head<Model, Props> {
  readonly head?: ($: Component.Current<Model, Props, unknown>) => ReadonlyArray<HtmlHead.Entry>
}

/**
 * A component whose view returns a node. A layer wraps this with its own
 * builders in place of `h`.
 */
export const component = <Name extends string, Props, Model, Msg, Events, R, L, Sl extends string, SR, Ch, RV>(
  logic: Component.Logic<Name, Props, Model, Msg, Events, R, L, Sl, SR, Ch>,
  view: (h: Html.H<Msg> & { readonly props: Props }, model: Model) => Node<"block", Msg, RV>,
  options: Head<Model, Props> = {}
) => Html.component(logic).make({ view: (h, model) => content(view(h, model)), head: options.head })

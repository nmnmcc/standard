import { type Standard, Ui } from "@nmnmcc/standard"
import { Schema } from "effect"
import { UiSchema } from "effect/ui"
import { DocsRoute } from "./routes.ts"

export const Toast = Schema.Struct({ id: Schema.Number, text: Schema.String })

/** The route, and the state of every demo on the site, by name. */
export const Model = Schema.Struct({
  route: DocsRoute,
  /** How the navigator is held where its places are shown, if they are: docked at the side, as a sheet along the bottom, or as a menu hanging from the top. */
  pane: Schema.NullOr(Ui.Hold),
  /** How many pages of the site are behind this one in the tab's history. With none, there is nowhere of ours to go back to. */
  behind: Schema.Number,
  /** The page at each entry of the tab's history that has been seen, by the entry's index. The one before this entry is where back goes. */
  seen: Schema.Record(Schema.String, DocsRoute),
  /** The group whose name in the navigator was pressed, until the next change of page. If there is none, the navigator shows the group this page is in. */
  group: Schema.NullOr(Schema.Number),
  flags: Schema.Record(Schema.String, Schema.Boolean),
  texts: Schema.Record(Schema.String, Schema.String),
  numbers: Schema.Record(Schema.String, Schema.Number),
  toasts: Schema.Array(Toast),
  toasted: Schema.Number
})
export type Model = typeof Model.Type

export const Message = UiSchema.TaggedEnum({
  Navigated: { route: DocsRoute, at: Schema.Number },
  Placed: { behind: Schema.Number },
  WentBack: {},
  ToggledPane: { open: Schema.Boolean, as: Ui.Hold },
  ShowedGroup: { index: Schema.Number, as: Ui.Hold },
  LeftNavigator: { as: Ui.Hold },
  SetFlag: { key: Schema.String, on: Schema.Boolean },
  SetText: { key: Schema.String, value: Schema.String },
  SetNumber: { key: Schema.String, value: Schema.Number },
  Toasted: { text: Schema.String },
  DismissedToast: { id: Schema.Number }
})
export type Message = typeof Message.Type

export type S = Ui.S<Message, { readonly route: DocsRoute }>
export type Block = Standard.Child<"block", Message>

/** What a demo reads and sends: named values the site's Model keeps for it. */
export interface Demo {
  readonly flag: (key: string, initial?: boolean) => boolean
  readonly text: (key: string, initial?: string) => string
  readonly number: (key: string, initial?: number) => number
  readonly setFlag: (key: string) => (on: boolean) => Message
  readonly setText: (key: string) => (value: string) => Message
  readonly setNumber: (key: string) => (value: number) => Message
  readonly toast: (text: string) => Message
}

export const demo = (model: Model): Demo => ({
  flag: (key, initial = false) => model.flags[key] ?? initial,
  text: (key, initial = "") => model.texts[key] ?? initial,
  number: (key, initial = 0) => model.numbers[key] ?? initial,
  setFlag: (key) => (on) => Message.SetFlag({ key, on }),
  setText: (key) => (value) => Message.SetText({ key, value }),
  setNumber: (key) => (value) => Message.SetNumber({ key, value }),
  toast: (text) => Message.Toasted({ text })
})

export const Group = Schema.Literals(["Introduction", "Foundations", "Components", "Reference"])
export type Group = typeof Group.Type

export interface Page {
  readonly slug: string
  readonly group: Group
  readonly title: string
  readonly summary: string
  readonly body: (s: S, d: Demo) => ReadonlyArray<Block>
}

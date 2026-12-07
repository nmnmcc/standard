import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Option, pipe, Schema } from "effect"
import { UiSchema } from "effect/ui"
import * as Data from "./data.ts"
import { CafeRoute } from "./routes.ts"

export const Toast = Schema.Struct({ id: Schema.Number, text: Schema.String })

/** One thing in a basket, as it was asked for, and how many of it. */
export const Line = Schema.Struct({
  key: Schema.String,
  product: Schema.String,
  size: Data.Size,
  /** The id of a milk. Empty for what has none. */
  milk: Schema.String,
  extras: Schema.Array(Schema.String),
  note: Schema.String,
  count: Schema.Number
})
export type Line = typeof Line.Type

/** A thing from the menu while it is being made up: a line without its key. */
export const Custom = Schema.Struct({
  size: Data.Size,
  milk: Schema.String,
  extras: Schema.Array(Schema.String),
  note: Schema.String,
  count: Schema.Number
})
export type Custom = typeof Custom.Type

export const How = Schema.Literals(["away", "in"])
export type How = typeof How.Type
export const Pay = Schema.Literals(["card", "twint", "counter"])
export type Pay = typeof Pay.Type
export const pays: Record<Pay, string> = { card: "Card ending 4821", twint: "TWINT", counter: "At the counter" }

export const Checkout = Schema.Struct({
  how: How,
  shop: Schema.String,
  /** A time of day, or empty for as soon as it can be made. */
  when: Schema.String,
  name: Schema.String,
  table: Schema.String,
  code: Schema.String,
  /** A tip, in percent. */
  tip: Schema.Number,
  pay: Pay,
  /** A free drink from the stamp card is used. */
  free: Schema.Boolean
})
export type Checkout = typeof Checkout.Type
export const CheckoutField = Schema.Literals(["shop", "when", "name", "table", "code"])

export const Status = Schema.Literals(["received", "making", "ready", "collected", "cancelled"])
export type Status = typeof Status.Type

export const Order = Schema.Struct({
  id: Schema.String,
  lines: Schema.Array(Line),
  shop: Schema.String,
  how: How,
  table: Schema.String,
  when: Schema.String,
  name: Schema.String,
  /** The day it was placed, as `2026-12-06`, and the time. */
  date: Schema.String,
  time: Schema.String,
  pay: Pay,
  total: Schema.Number,
  /** A free drink from the stamp card went into it. */
  free: Schema.Boolean,
  status: Status
})
export type Order = typeof Order.Type

export const Model = Schema.Struct({
  route: CafeRoute,
  pane: Schema.NullOr(Ui.Hold),
  /** How many pages of the app are behind this one in the tab's history. With none, there is nowhere of ours to go back to. */
  behind: Schema.Number,
  /** The page at each entry of the tab's history that has been seen, by the entry's index. The one before this entry is where back goes. */
  seen: Schema.Record(Schema.String, CafeRoute),
  group: Schema.NullOr(Schema.Number),
  scheme: Standard.Scheme,
  place: Ui.Place,

  // The menu.
  category: Data.Category,
  search: Schema.String,
  /** A diet everything shown has to fit, or empty for any. */
  diet: Schema.String,

  // What is being made up, and the line of the basket it will replace, if it was opened from one.
  custom: Custom,
  editing: Schema.NullOr(Schema.Struct({ key: Schema.String, product: Schema.String })),

  basket: Schema.Array(Line),
  serial: Schema.Number,

  checkout: Checkout,
  /** The code that has been taken, if one has. */
  promo: Schema.NullOr(Schema.String),
  errors: Schema.Struct({
    name: Schema.NullOr(Schema.String),
    table: Schema.NullOr(Schema.String),
    code: Schema.NullOr(Schema.String),
    shop: Schema.NullOr(Schema.String)
  }),
  sending: Schema.Boolean,

  orders: Schema.Array(Order),
  cancelling: Schema.NullOr(Schema.String),

  // The stamp card: ten stamps make a free drink.
  stamps: Schema.Number,
  free: Schema.Number,

  profile: Schema.Struct({ name: Schema.String, phone: Schema.String }),
  profileErrors: Schema.Struct({ name: Schema.NullOr(Schema.String), phone: Schema.NullOr(Schema.String) }),
  alerts: Schema.Struct({ ready: Schema.Boolean, offers: Schema.Boolean }),

  toasts: Schema.Array(Toast),
  toasted: Schema.Number
})
export type Model = typeof Model.Type

export const Message = UiSchema.TaggedEnum({
  Navigated: { route: CafeRoute, at: Schema.Number },
  Placed: { behind: Schema.Number },
  WentBack: {},
  /** A button that leads somewhere: a link would, but this is the next step of what is being done. */
  Went: { to: Schema.Literals(["menu", "basket", "checkout", "orders"]) },
  ToggledPane: { open: Schema.Boolean, as: Ui.Hold },
  ShowedGroup: { index: Schema.Number, as: Ui.Hold },
  LeftNavigator: { as: Ui.Hold },
  ChoseScheme: { scheme: Standard.Scheme },
  ChosePlace: { place: Ui.Place },

  ChoseCategory: { category: Data.Category },
  TypedSearch: { value: Schema.String },
  ChoseDiet: { diet: Schema.String },

  ChoseSize: { size: Data.Size },
  ChoseMilk: { milk: Schema.String },
  CheckedExtra: { extra: Schema.String, on: Schema.Boolean },
  TypedNote: { value: Schema.String },
  CountedCustom: { count: Schema.Number },
  AddedToBasket: { product: Schema.String },

  CountedLine: { key: Schema.String, count: Schema.Number },
  RemovedLine: { key: Schema.String },
  EditedLine: { key: Schema.String },
  EmptiedBasket: {},

  ChoseHow: { how: How },
  TypedCheckout: { field: CheckoutField, value: Schema.String },
  ChoseTip: { tip: Schema.Number },
  ChosePay: { pay: Pay },
  CheckedFree: { on: Schema.Boolean },
  AppliedCode: {},
  RemovedCode: {},
  SubmittedOrder: {},
  CompletedSendOrder: {},

  AdvancedOrder: { id: Schema.String, from: Status },
  CollectedOrder: { id: Schema.String },
  AskedCancel: { id: Schema.String },
  KeptOrder: {},
  CancelledOrder: {},
  OrderedAgain: { id: Schema.String },

  ChoseShop: { shop: Schema.String },

  TypedProfile: { field: Schema.Literals(["name", "phone"]), value: Schema.String },
  SubmittedProfile: {},
  SwitchedAlert: { alert: Schema.Literals(["ready", "offers"]), on: Schema.Boolean },

  CopiedText: { what: Schema.String, text: Schema.String },
  Toasted: { text: Schema.String },
  DismissedToast: { id: Schema.Number }
})
export type Message = typeof Message.Type

export type S = Ui.S<Message, { readonly route: CafeRoute }>
export type Block = Standard.Child<"block", Message>

/** What a page gives the frame it is shown in. */
export interface Page {
  readonly title: string
  readonly lead?: string
  /** The way here, when the page is under another. */
  readonly trail?: ReadonlyArray<{ readonly label: string; readonly href: string }>
  readonly body: ReadonlyArray<Block>
}

/** The most of one thing an order takes. More than that is a call to the café. */
export const most = 9

/** How a thing is made when nothing has been chosen yet. */
export const plain = (product: Data.Product): Custom => ({
  size: "small",
  milk: product.milk ? "whole" : "",
  extras: [],
  note: "",
  count: 1
})

const adds = (all: ReadonlyArray<Data.Choice>, ids: ReadonlyArray<string>): number =>
  all.filter((choice) => ids.includes(choice.id)).reduce((sum, choice) => sum + choice.add, 0)

/** What one of a thing costs as it was asked for, in Rappen. */
export const each = (product: Data.Product, custom: Pick<Custom, "size" | "milk" | "extras">): number =>
  product.price +
  (product.sized ? Data.sizes[custom.size].add : 0) +
  adds(Data.milks, [custom.milk]) +
  adds(Data.extras, custom.extras)

/** How a thing was asked for, in words: `Medium · Oat drink · Extra shot`. Empty if it is as it comes. */
export const asked = (product: Data.Product, custom: Pick<Custom, "size" | "milk" | "extras" | "note">): string =>
  [
    ...(product.sized ? [Data.sizes[custom.size].label] : []),
    ...Data.milks.filter((milk) => milk.id === custom.milk && milk.id !== "whole").map((milk) => milk.label),
    ...Data.extras.filter((extra) => custom.extras.includes(extra.id)).map((extra) => extra.label),
    ...(custom.note.trim() === "" ? [] : [`“${custom.note.trim()}”`])
  ].join(" · ")

/** The lines of a basket with what each is and costs. A line whose product has gone from the menu is left out. */
export const priced = (lines: ReadonlyArray<Line>) =>
  lines.flatMap((line) =>
    pipe(
      Data.product(line.product),
      Option.map((product) => ({ line, product, each: each(product, line), sum: each(product, line) * line.count })),
      Array.fromOption
    )
  )

export const count = (lines: ReadonlyArray<Line>): number => lines.reduce((sum, line) => sum + line.count, 0)

/** How many stamps a basket earns: one for each drink. */
export const earned = (lines: ReadonlyArray<Line>): number =>
  priced(lines).reduce((sum, { line, product }) => sum + (product.drink ? line.count : 0), 0)

/** What an order comes to: everything in Rappen. */
export const totals = (model: Pick<Model, "basket" | "checkout" | "promo" | "free">) => {
  const lines = priced(model.basket)
  const subtotal = lines.reduce((sum, { sum: line }) => sum + line, 0)
  // A free drink is the dearest one in the basket.
  const drinks = lines.filter(({ product }) => product.drink).map((line) => line.each)
  const free = model.checkout.free && model.free > 0 && drinks.length > 0 ? Math.max(...drinks) : 0
  const percent = model.promo === null ? 0 : (Data.codes[model.promo] ?? 0)
  const discount = Data.fives(((subtotal - free) * percent) / 100)
  const goods = subtotal - free - discount
  const tip = Data.fives((goods * model.checkout.tip) / 100)
  const rate = Data.vat[model.checkout.how]
  // The prices on the menu have the tax in them. A tip has none.
  const tax = Math.round(goods - goods / (1 + rate / 100))
  return { subtotal, free, percent, discount, tip, rate, tax, total: goods + tip }
}

/** The orders that are still on their way. */
export const open = (orders: ReadonlyArray<Order>): ReadonlyArray<Order> =>
  orders.filter((order) => order.status === "received" || order.status === "making" || order.status === "ready")

export const statuses: Record<
  Status,
  { readonly label: string; readonly colour: Standard.Colour; readonly icon: Standard.Icon }
> = {
  received: { label: "Received", colour: "blue", icon: "receipt-long" },
  making: { label: "Being made", colour: "orange", icon: "local-cafe" },
  ready: { label: "Ready", colour: "green", icon: "check" },
  collected: { label: "Collected", colour: "grey", icon: "check" },
  cancelled: { label: "Cancelled", colour: "grey", icon: "close" }
}

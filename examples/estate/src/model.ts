import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Option, Order, pipe, Schema } from "effect"
import { UiSchema } from "effect/ui"
import * as Data from "./data.ts"
import { EstateRoute } from "./routes.ts"

export const Toast = Schema.Struct({ id: Schema.Number, text: Schema.String })

export const Sort = Schema.Literals(["newest", "cheapest", "dearest", "largest"])
export type Sort = typeof Sort.Type

/** What a search asks for. An empty city or kind is any. */
export const Filters = Schema.Struct({
  deal: Data.Deal,
  city: Schema.String,
  kind: Schema.String,
  /** The most to pay, as a step along the slider: 0 is no limit. */
  budget: Schema.Number,
  rooms: Schema.Number,
  features: Schema.Array(Data.Feature),
  sort: Sort
})
export type Filters = typeof Filters.Type

export const Booking = Schema.Struct({
  date: Schema.String,
  slot: Schema.String,
  name: Schema.String,
  phone: Schema.String
})
export const BookingField = Schema.Literals(["date", "slot", "name", "phone"])

export const Condition = Schema.Literals(["new", "good", "work"])
export const Valuation = Schema.Struct({
  kind: Schema.String,
  city: Schema.String,
  area: Schema.String,
  rooms: Schema.Number,
  built: Schema.String,
  condition: Condition,
  features: Schema.Array(Data.Feature),
  name: Schema.String,
  email: Schema.String,
  consent: Schema.Boolean
})
export type Valuation = typeof Valuation.Type
export const ValuationField = Schema.Literals(["kind", "city", "area", "built", "name", "email"])

export const AlertKind = Schema.Literals(["matches", "prices", "viewings", "news"])

export const Model = Schema.Struct({
  route: EstateRoute,
  pane: Schema.NullOr(Ui.Hold),
  /** How many pages of the app are behind this one in the tab's history. With none, there is nowhere of ours to go back to. */
  behind: Schema.Number,
  /** The page at each entry of the tab's history that has been seen, by the entry's index. The one before this entry is where back goes. */
  seen: Schema.Record(Schema.String, EstateRoute),
  group: Schema.NullOr(Schema.Number),
  scheme: Standard.Scheme,
  place: Ui.Place,

  filters: Filters,
  page: Schema.Number,
  /** The month chosen on the charts of a city's prices, from 0, the oldest, to 11, the last. */
  month: Schema.Number,
  /** The filters, in a sheet: how a narrow window shows them. */
  filtering: Schema.Boolean,

  saved: Schema.Array(Schema.String),

  /** The floor plan of the home shown, given the whole window. */
  plan: Schema.Boolean,

  viewings: Schema.Array(Data.Viewing),
  booking: Schema.Boolean,
  book: Booking,
  bookErrors: Schema.Struct({ name: Schema.NullOr(Schema.String), phone: Schema.NullOr(Schema.String) }),
  cancelling: Schema.NullOr(Schema.String),

  mortgage: Schema.Struct({ price: Schema.Number, deposit: Schema.Number, rate: Schema.Number, income: Schema.String }),

  valuation: Valuation,
  /** 0, 1 and 2 are the questions; 3 is the answer. */
  step: Schema.Number,
  valuationErrors: Schema.Struct({
    area: Schema.NullOr(Schema.String),
    built: Schema.NullOr(Schema.String),
    name: Schema.NullOr(Schema.String),
    email: Schema.NullOr(Schema.String),
    consent: Schema.NullOr(Schema.String)
  }),

  asking: Schema.NullOr(Schema.String),
  question: Schema.String,
  questionError: Schema.NullOr(Schema.String),

  alerts: Schema.Struct({
    matches: Schema.Boolean,
    prices: Schema.Boolean,
    viewings: Schema.Boolean,
    news: Schema.Boolean
  }),

  serial: Schema.Number,
  toasts: Schema.Array(Toast),
  toasted: Schema.Number
})
export type Model = typeof Model.Type

export const Message = UiSchema.TaggedEnum({
  Navigated: { route: EstateRoute, at: Schema.Number },
  Placed: { behind: Schema.Number },
  WentBackPage: {},
  ToggledPane: { open: Schema.Boolean, as: Ui.Hold },
  ShowedGroup: { index: Schema.Number, as: Ui.Hold },
  LeftNavigator: { as: Ui.Hold },
  ChoseScheme: { scheme: Standard.Scheme },
  ChosePlace: { place: Ui.Place },

  ChoseDeal: { deal: Data.Deal },
  ChoseFilter: { key: Schema.Literals(["city", "kind", "sort"]), value: Schema.String },
  SlidFilter: { key: Schema.Literals(["budget", "rooms"]), value: Schema.Number },
  CheckedFeature: { feature: Data.Feature, on: Schema.Boolean },
  ClearedFilters: {},
  ChosePage: { page: Schema.Number },
  ChoseMonth: { month: Schema.Number },
  ToggledFilters: { open: Schema.Boolean },

  ToggledSaved: { id: Schema.String, on: Schema.Boolean },

  ShowedPlan: { open: Schema.Boolean },

  OpenedBooking: {},
  ClosedBooking: {},
  TypedBooking: { field: BookingField, value: Schema.String },
  SubmittedBooking: { home: Schema.String },
  AskedCancel: { id: Schema.String },
  KeptViewing: {},
  CancelledViewing: {},

  SlidMortgage: { key: Schema.Literals(["price", "deposit", "rate"]), value: Schema.Number },
  TypedIncome: { value: Schema.String },
  CalculatedFor: { home: Schema.String },

  TypedValuation: { field: ValuationField, value: Schema.String },
  SlidValuationRooms: { value: Schema.Number },
  ChoseCondition: { condition: Condition },
  CheckedValuation: { feature: Data.Feature, on: Schema.Boolean },
  CheckedConsent: { on: Schema.Boolean },
  WentBack: {},
  WentOn: {},
  StartedOver: {},

  OpenedQuestion: { agent: Schema.String },
  ClosedQuestion: {},
  TypedQuestion: { value: Schema.String },
  SubmittedQuestion: {},

  SwitchedAlert: { alert: AlertKind, on: Schema.Boolean },
  CopiedText: { what: Schema.String, text: Schema.String },
  Toasted: { text: Schema.String },
  DismissedToast: { id: Schema.Number }
})
export type Message = typeof Message.Type

export type S = Ui.S<Message, { readonly route: EstateRoute }>
export type Block = Standard.Child<"block", Message>

/** What a page gives the frame it is shown in. */
export interface Page {
  readonly title: string
  readonly lead?: string
  /** The way here, when the page is under another. */
  readonly trail?: ReadonlyArray<{ readonly label: string; readonly href: string }>
  readonly body: ReadonlyArray<Block>
}

/** The most a search can ask to pay, and the size of a step along the slider, for each kind of deal. */
export const budgets = { buy: { step: 100000, steps: 30 }, rent: { step: 250, steps: 20 } } as const

/** The limit a budget stands for, in francs. None when the slider is at its far end. */
export const limit = (filters: Filters): number =>
  filters.budget === 0 ? Infinity : filters.budget * budgets[filters.deal].step

const sorts: Record<Sort, Order.Order<Data.Listing>> = {
  newest: Order.flip(Order.mapInput(Order.String, (home: Data.Listing) => home.listed)),
  cheapest: Order.mapInput(Order.Number, (home: Data.Listing) => home.price),
  dearest: Order.flip(Order.mapInput(Order.Number, (home: Data.Listing) => home.price)),
  largest: Order.flip(Order.mapInput(Order.Number, (home: Data.Listing) => home.area))
}

/** The homes a search finds, in the order it asks for. */
export const found = (filters: Filters): ReadonlyArray<Data.Listing> =>
  pipe(
    Data.listings,
    Array.filter(
      (home) =>
        home.deal === filters.deal &&
        (filters.city === "" || home.city === filters.city) &&
        (filters.kind === "" || home.kind === filters.kind) &&
        home.price <= limit(filters) &&
        home.rooms >= filters.rooms &&
        filters.features.every((feature) => home.features.includes(feature))
    ),
    Array.sortBy(sorts[filters.sort])
  )

/** How many filters are set, apart from the deal and the order. */
export const active = (filters: Filters): number =>
  [
    filters.city !== "",
    filters.kind !== "",
    filters.budget !== 0,
    filters.rooms > 1,
    ...filters.features.map(() => true)
  ].filter((set) => set).length

/** What a mortgage costs a month, by the rules Swiss banks lend by. */
export const costs = (mortgage: Model["mortgage"]) => {
  const own = (mortgage.price * mortgage.deposit) / 100
  const loan = mortgage.price - own
  // The rate is kept in tenths of a percent, so that the slider moves in whole steps.
  const interest = (loan * mortgage.rate) / 1000 / 12
  // What is lent beyond two thirds of the price is paid back within fifteen years.
  const repayment = Math.max(0, loan - mortgage.price * (2 / 3)) / 15 / 12
  const upkeep = (mortgage.price * 0.01) / 12
  // A bank asks whether you could still pay if the rate were 5%: that, the repayment and the upkeep may take a third of your income.
  const needed = ((loan * 0.05) / 12 + repayment + upkeep) * 3 * 12
  return { own, loan, interest, repayment, upkeep, monthly: interest + repayment + upkeep, needed }
}

/** What a home is likely to sell for: between these two sums. */
export const estimate = (
  valuation: Valuation,
  area: number,
  built: number
): { readonly low: number; readonly high: number } => {
  const base = pipe(
    Schema.decodeUnknownOption(Data.City)(valuation.city),
    Option.match({ onNone: () => 10000, onSome: (city) => Data.perSquareMetre[city] })
  )
  const kind = valuation.kind === "House" ? 1.08 : valuation.kind === "Loft" ? 1.12 : 1
  const condition = valuation.condition === "new" ? 1.1 : valuation.condition === "good" ? 1 : 0.84
  const age = built >= 2015 ? 1.06 : built >= 1980 ? 1 : 0.96
  const middle = area * base * kind * condition * age * (1 + 0.02 * valuation.features.length)
  const round = (sum: number) => Math.round(sum / 10000) * 10000
  return { low: round(middle * 0.93), high: round(middle * 1.07) }
}

/** Whether an agent is already showing a home at a time. This demo has no calendar behind it, so it makes one up, the same on every visit. */
export const taken = (date: string, slot: string): boolean =>
  [...`${date} ${slot}`].reduce((sum, letter) => sum + (letter.codePointAt(0) ?? 0), 0) % 3 === 0

/** The first time of a day that is still free, if any is. */
export const firstFree = (date: string): Option.Option<string> =>
  Array.findFirst(Data.slots, (slot) => !taken(date, slot))

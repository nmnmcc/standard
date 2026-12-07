import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Option, pipe, Schema } from "effect"
import { UiSchema } from "effect/ui"
import { Account, Card, Goal, Order, Payee, Rappen, Transaction } from "./data.ts"
import { BankRoute } from "./routes.ts"

export const Toast = Schema.Struct({ id: Schema.Number, text: Schema.String })

/** A payment being written: every field as it was typed. */
export const Draft = Schema.Struct({
  from: Schema.String,
  /** `account:` and the id of one of your own accounts, or `payee:` and the id of a payee. */
  to: Schema.String,
  amount: Schema.String,
  reference: Schema.String,
  date: Schema.String,
  repeat: Schema.Boolean
})
export type Draft = typeof Draft.Type

/** Where a payment is on its way out: being written, waiting for a yes, with the bank, and done. */
export const Step = Schema.Literals(["details", "confirm", "sending", "sent"])
export type Step = typeof Step.Type

export const Flow = Schema.Literals(["all", "in", "out"])
export const Tab = Schema.Literals(["transactions", "details"])
export const Period = Schema.Literals(["2026-12", "2026-11"])
export const CardSetting = Schema.Literals(["frozen", "online", "abroad", "contactless"])
export const Alert = Schema.Literals(["payments", "low", "news"])
export const DraftField = Schema.Literals(["from", "to", "amount", "reference", "date"])
export const ProfileField = Schema.Literals(["name", "email", "phone", "address"])

export const Model = Schema.Struct({
  route: BankRoute,

  // Who is here.
  signedIn: Schema.Boolean,
  customer: Schema.String,
  pin: Schema.String,
  signInError: Schema.NullOr(Schema.String),

  // The navigator, and how the app looks.
  pane: Schema.NullOr(Ui.Hold),
  /** How many pages of the app are behind this one in the tab's history. With none, there is nowhere of ours to go back to. */
  behind: Schema.Number,
  /** The page at each entry of the tab's history that has been seen, by the entry's index. The one before this entry is where back goes. */
  seen: Schema.Record(Schema.String, BankRoute),
  group: Schema.NullOr(Schema.Number),
  scheme: Standard.Scheme,
  place: Ui.Place,
  /** Balances are covered: for a screen someone else can see. */
  hidden: Schema.Boolean,

  // The bank.
  accounts: Schema.Array(Account),
  transactions: Schema.Array(Transaction),
  payees: Schema.Array(Payee),
  orders: Schema.Array(Order),
  cards: Schema.Array(Card),
  goals: Schema.Array(Goal),
  /** The number the next thing made here is named with. */
  serial: Schema.Number,

  // An account's page.
  tab: Tab,
  flow: Flow,
  search: Schema.String,
  page: Schema.Number,
  opened: Schema.NullOr(Schema.String),

  period: Period,

  // A payment.
  draft: Draft,
  step: Step,
  draftErrors: Schema.Struct({ to: Schema.NullOr(Schema.String), amount: Schema.NullOr(Schema.String) }),

  // Payees.
  adding: Schema.Boolean,
  payee: Schema.Struct({ name: Schema.String, iban: Schema.String }),
  payeeErrors: Schema.Struct({ name: Schema.NullOr(Schema.String), iban: Schema.NullOr(Schema.String) }),
  removing: Schema.NullOr(Schema.String),

  /** The card being reported lost, until the question is answered. */
  reporting: Schema.NullOr(Schema.String),

  // Settings.
  profile: Schema.Struct({ name: Schema.String, email: Schema.String, phone: Schema.String, address: Schema.String }),
  profileError: Schema.NullOr(Schema.String),
  alerts: Schema.Struct({ payments: Schema.Boolean, low: Schema.Boolean, news: Schema.Boolean }),
  biometrics: Schema.Boolean,
  messages: Schema.Literals(["unread", "loading", "loaded"]),

  toasts: Schema.Array(Toast),
  toasted: Schema.Number
})
export type Model = typeof Model.Type

export const Message = UiSchema.TaggedEnum({
  Navigated: { route: BankRoute, at: Schema.Number },
  Placed: { behind: Schema.Number },
  WentBack: {},
  ToggledPane: { open: Schema.Boolean, as: Ui.Hold },
  ShowedGroup: { index: Schema.Number, as: Ui.Hold },
  LeftNavigator: { as: Ui.Hold },

  TypedSignIn: { field: Schema.Literals(["customer", "pin"]), value: Schema.String },
  SubmittedSignIn: {},
  SignedOut: {},

  ChoseScheme: { scheme: Standard.Scheme },
  ChosePlace: { place: Ui.Place },
  SwitchedHidden: { on: Schema.Boolean },

  ChoseTab: { tab: Tab },
  ChoseFlow: { flow: Flow },
  TypedSearch: { value: Schema.String },
  ChosePage: { page: Schema.Number },
  OpenedTransaction: { id: Schema.String },
  ClosedTransaction: {},
  CopiedText: { what: Schema.String, text: Schema.String },

  ChosePeriod: { period: Period },

  TypedDraft: { field: DraftField, value: Schema.String },
  CheckedRepeat: { on: Schema.Boolean },
  SubmittedDraft: {},
  CancelledDraft: {},
  ConfirmedDraft: {},
  CompletedSendPayment: {},
  StartedAgain: {},
  PaidPayee: { id: Schema.String },
  RepeatedTransaction: { id: Schema.String },

  OpenedAddPayee: {},
  ClosedAddPayee: {},
  TypedPayee: { field: Schema.Literals(["name", "iban"]), value: Schema.String },
  SubmittedPayee: {},
  AskedRemovePayee: { id: Schema.String },
  CancelledRemovePayee: {},
  ConfirmedRemovePayee: {},

  SwitchedOrder: { id: Schema.String, on: Schema.Boolean },

  SwitchedCard: { id: Schema.String, setting: CardSetting, on: Schema.Boolean },
  SlidCardLimit: { id: Schema.String, value: Schema.Number },
  AskedReportCard: { id: Schema.String },
  CancelledReportCard: {},
  ConfirmedReportCard: {},

  AddedToGoal: { id: Schema.String, amount: Rappen },

  TypedProfile: { field: ProfileField, value: Schema.String },
  SubmittedProfile: {},
  SwitchedAlert: { alert: Alert, on: Schema.Boolean },
  SwitchedBiometrics: { on: Schema.Boolean },
  RequestedMessages: {},
  CompletedLoadMessages: {},

  Toasted: { text: Schema.String },
  DismissedToast: { id: Schema.Number }
})
export type Message = typeof Message.Type

export type S = Ui.S<Message, { readonly route: BankRoute }>
export type Block = Standard.Child<"block", Message>

/** An amount, or a cover over it when balances are hidden. */
export const shown = (model: Model, text: string): string => (model.hidden ? "CHF •••••" : text)

/** What a page gives the frame it is shown in. */
export interface Page {
  readonly title: string
  readonly lead?: string
  /** The way here, when the page is under another. */
  readonly trail?: ReadonlyArray<{ readonly label: string; readonly href: string }>
  readonly body: ReadonlyArray<Block>
}

/** Who a draft pays: one of your own accounts, or a payee. */
export const target = (
  model: Model,
  to: string
): Option.Option<{ readonly name: string; readonly iban: string; readonly own: Option.Option<string> }> =>
  to.startsWith("account:")
    ? pipe(
        Array.findFirst(model.accounts, (entry) => `account:${entry.id}` === to),
        Option.map((entry) => ({ name: entry.name, iban: entry.iban, own: Option.some(entry.id) }))
      )
    : pipe(
        Array.findFirst(model.payees, (entry) => `payee:${entry.id}` === to),
        Option.map((entry) => ({ name: entry.name, iban: entry.iban, own: Option.none() }))
      )

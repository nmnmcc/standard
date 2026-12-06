import { Standard } from "@nmnmcc/standard"
import { Array, DateTime, Option, pipe, Schema } from "effect"

/** Money is kept in rappen, as whole numbers: no sum of them is ever off by a fraction. */
export const Rappen = Schema.Int
export type Rappen = typeof Rappen.Type

/** The accounts there are, in the order they are listed. The route table has them in it, so a change of account moves the window down that list or up it. */
export const AccountId = Schema.Literals(["everyday", "savings", "household"])
export type AccountId = typeof AccountId.Type

/** And the cards. */
export const CardId = Schema.Literals(["debit", "credit", "joint"])
export type CardId = typeof CardId.Type

export const Account = Schema.Struct({
  id: AccountId,
  name: Schema.String,
  kind: Schema.Literals(["Current account", "Savings account", "Joint account"]),
  iban: Schema.String,
  colour: Standard.Colour,
  icon: Standard.Icon,
  balance: Rappen,
  /** What it pays a year, in hundredths of a percent. */
  interest: Schema.Number
})
export type Account = typeof Account.Type

export const Category = Schema.Literals([
  "Groceries",
  "Eating out",
  "Transport",
  "Housing",
  "Shopping",
  "Utilities",
  "Income",
  "Transfer"
])
export type Category = typeof Category.Type

export const Transaction = Schema.Struct({
  id: Schema.String,
  account: Schema.String,
  /** The day it was booked, as `2026-12-06`. */
  date: Schema.String,
  party: Schema.String,
  category: Category,
  /** Money in is above zero, and money out below it. */
  amount: Rappen,
  reference: Schema.String,
  pending: Schema.Boolean
})
export type Transaction = typeof Transaction.Type

export const Payee = Schema.Struct({ id: Schema.String, name: Schema.String, iban: Schema.String })
export type Payee = typeof Payee.Type

export const Order = Schema.Struct({
  id: Schema.String,
  payee: Schema.String,
  from: Schema.String,
  amount: Rappen,
  every: Schema.Literals(["Every month", "Every quarter", "Every year"]),
  next: Schema.String,
  active: Schema.Boolean
})
export type Order = typeof Order.Type

export const Card = Schema.Struct({
  id: CardId,
  name: Schema.String,
  kind: Schema.Literals(["Debit", "Credit"]),
  account: Schema.String,
  colour: Standard.Colour,
  last4: Schema.String,
  expires: Schema.String,
  frozen: Schema.Boolean,
  /** Reported lost: it is never used again, and a new one is on its way. */
  blocked: Schema.Boolean,
  online: Schema.Boolean,
  abroad: Schema.Boolean,
  contactless: Schema.Boolean,
  /** The most it can spend in a day, in francs. */
  limit: Schema.Number,
  spent: Rappen
})
export type Card = typeof Card.Type

export const Goal = Schema.Struct({
  id: Schema.String,
  name: Schema.String,
  colour: Standard.Colour,
  saved: Rappen,
  target: Rappen
})
export type Goal = typeof Goal.Type

/** The day this demo takes place: it has no clock, so every screen is the same on every visit. */
export const today = "2026-12-06"

const figures = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** An amount as a bank writes it: `CHF 1’234.50`. */
export const money = (amount: Rappen): string => `CHF ${amount < 0 ? "−" : ""}${figures.format(Math.abs(amount) / 100)}`

/** An amount with its direction: `+1’234.50` came in, `−80.00` went out. */
export const signed = (amount: Rappen): string => `${amount < 0 ? "−" : "+"}${figures.format(Math.abs(amount) / 100)}`

/** A day as it is read: `6 Dec 2026`. */
export const day = (date: string): string =>
  pipe(
    DateTime.make(date),
    Option.map((at) => DateTime.formatUtc(at, { locale: "en-GB", day: "numeric", month: "short", year: "numeric" })),
    Option.getOrElse(() => date)
  )

/** A day where there is little room: `6 Dec`. */
export const shortDay = (date: string): string =>
  pipe(
    DateTime.make(date),
    Option.map((at) => DateTime.formatUtc(at, { locale: "en-GB", day: "numeric", month: "short" })),
    Option.getOrElse(() => date)
  )

/** An amount as typed, in rappen: `120`, `120.5` and `120,50` are all amounts; anything else is not. */
export const parseAmount = (typed: string): Option.Option<Rappen> =>
  pipe(
    Schema.decodeUnknownOption(Schema.String.check(Schema.isPattern(/^\d{1,7}([.,]\d{1,2})?$/)))(
      typed.trim().replaceAll("’", "").replaceAll("'", "")
    ),
    Option.flatMap((text) => Schema.decodeUnknownOption(Schema.FiniteFromString)(text.replace(",", "."))),
    Option.map((francs) => Math.round(francs * 100))
  )

/** A Swiss IBAN as typed: `CH`, two digits, and seventeen more letters or digits, spaced however. */
export const parseIban = (typed: string): Option.Option<string> =>
  pipe(
    Schema.decodeUnknownOption(Schema.String.check(Schema.isPattern(/^CH\d{2}[0-9A-Z]{17}$/)))(
      typed.replaceAll(" ", "").toUpperCase()
    ),
    Option.map((iban) =>
      Array.fromIterable(iban.matchAll(/.{1,4}/g))
        .map((group) => group[0])
        .join(" ")
    )
  )

export const categoryColour: Record<Category, Standard.Colour> = {
  Groceries: "green",
  "Eating out": "orange",
  Transport: "blue",
  Housing: "purple",
  Shopping: "red",
  Utilities: "yellow",
  Income: "teal",
  Transfer: "grey"
}

export const categoryIcon: Record<Category, Standard.Icon> = {
  Groceries: "shopping-cart",
  "Eating out": "restaurant",
  Transport: "directions-bus",
  Housing: "home",
  Shopping: "storefront",
  Utilities: "bolt",
  Income: "work",
  Transfer: "swap-horiz"
}

export const accounts: ReadonlyArray<Account> = [
  {
    id: "everyday",
    name: "Everyday",
    kind: "Current account",
    iban: "CH93 0076 2011 6238 5295 7",
    colour: "blue",
    icon: "account-balance-wallet",
    balance: 481235,
    interest: 0
  },
  {
    id: "savings",
    name: "Savings",
    kind: "Savings account",
    iban: "CH56 0076 2011 6238 5296 4",
    colour: "green",
    icon: "savings",
    balance: 1825000,
    interest: 125
  },
  {
    id: "household",
    name: "Household",
    kind: "Joint account",
    iban: "CH21 0076 2011 6238 5301 2",
    colour: "purple",
    icon: "group",
    balance: 214080,
    interest: 0
  }
]

const entry = (
  id: number,
  account: string,
  date: string,
  party: string,
  category: Category,
  amount: Rappen,
  reference = "",
  pending = false
): Transaction => ({ id: `t${id}`, account, date, party, category, amount, reference, pending })

export const transactions: ReadonlyArray<Transaction> = [
  entry(1, "everyday", "2026-12-06", "Migros Limmatplatz", "Groceries", -6485, "Card ending 4821", true),
  entry(2, "everyday", "2026-12-05", "ZVV Ticket Shop", "Transport", -880, "Card ending 4821", true),
  entry(3, "everyday", "2026-12-05", "Kafi Freud", "Eating out", -1450, "Card ending 4821"),
  entry(4, "everyday", "2026-12-04", "Savings", "Transfer", -50000, "Monthly saving"),
  entry(5, "everyday", "2026-12-03", "Coop Bahnhofbrücke", "Groceries", -4210, "Card ending 4821"),
  entry(6, "everyday", "2026-12-02", "Transa Zürich", "Shopping", -18900, "Card ending 4821"),
  entry(7, "everyday", "2026-12-01", "Liegenschaften Keller AG", "Housing", -164000, "Rent December"),
  entry(8, "everyday", "2026-11-30", "ewz", "Utilities", -7340, "Invoice 2026-11"),
  entry(9, "everyday", "2026-11-28", "Brisket Southern BBQ", "Eating out", -5600, "Card ending 4821"),
  entry(10, "everyday", "2026-11-27", "SBB Mobile", "Transport", -3100, "Zürich HB – Bern"),
  entry(11, "everyday", "2026-11-25", "Atelier Nord GmbH", "Income", 642000, "Salary November"),
  entry(12, "everyday", "2026-11-24", "Migros Limmatplatz", "Groceries", -8125, "Card ending 4821"),
  entry(13, "everyday", "2026-11-22", "Orell Füssli", "Shopping", -4680, "Card ending 4821"),
  entry(14, "everyday", "2026-11-20", "Swisscom", "Utilities", -6900, "Invoice 2026-11"),
  entry(15, "everyday", "2026-11-18", "Hiltl", "Eating out", -3850, "Card ending 4821"),
  entry(16, "everyday", "2026-11-15", "Household", "Transfer", -60000, "Shared costs"),
  entry(17, "everyday", "2026-11-12", "Coop Bahnhofbrücke", "Groceries", -5330, "Card ending 4821"),
  entry(18, "everyday", "2026-11-09", "PubliBike", "Transport", -450, "Card ending 4821"),
  entry(19, "everyday", "2026-11-06", "Jelmoli", "Shopping", -12900, "Card ending 4821"),
  entry(20, "everyday", "2026-11-04", "Savings", "Transfer", -50000, "Monthly saving"),
  entry(21, "everyday", "2026-11-03", "Lena Baumann", "Transfer", 4500, "Dinner, thank you"),
  entry(22, "everyday", "2026-11-01", "Liegenschaften Keller AG", "Housing", -164000, "Rent November"),
  entry(23, "savings", "2026-12-04", "Everyday", "Transfer", 50000, "Monthly saving"),
  entry(24, "savings", "2026-11-04", "Everyday", "Transfer", 50000, "Monthly saving"),
  entry(25, "savings", "2026-10-04", "Everyday", "Transfer", 50000, "Monthly saving"),
  entry(26, "savings", "2026-09-30", "Quartier Bank", "Income", 5620, "Interest, third quarter"),
  entry(27, "household", "2026-12-02", "Migros Limmatplatz", "Groceries", -11240, "Card ending 7730"),
  entry(28, "household", "2026-11-29", "IKEA Spreitenbach", "Shopping", -23900, "Card ending 7730"),
  entry(29, "household", "2026-11-20", "Serafe", "Utilities", -8375, "Invoice"),
  entry(30, "household", "2026-11-15", "Everyday", "Transfer", 60000, "Shared costs"),
  entry(31, "household", "2026-11-15", "Jonas Keller", "Transfer", 60000, "Shared costs")
]

export const payees: ReadonlyArray<Payee> = [
  { id: "p1", name: "Lena Baumann", iban: "CH44 0483 5012 3456 7800 9" },
  { id: "p2", name: "Liegenschaften Keller AG", iban: "CH18 0900 0000 8744 2109 3" },
  { id: "p3", name: "Jonas Keller", iban: "CH72 0070 0110 0044 9871 5" },
  { id: "p4", name: "Velowerkstatt Kreis 5", iban: "CH39 0024 0240 5551 2201 Q" }
]

export const orders: ReadonlyArray<Order> = [
  {
    id: "o1",
    payee: "Liegenschaften Keller AG",
    from: "everyday",
    amount: 164000,
    every: "Every month",
    next: "2027-01-01",
    active: true
  },
  {
    id: "o2",
    payee: "Savings",
    from: "everyday",
    amount: 50000,
    every: "Every month",
    next: "2027-01-04",
    active: true
  },
  {
    id: "o3",
    payee: "Household",
    from: "everyday",
    amount: 60000,
    every: "Every month",
    next: "2026-12-15",
    active: true
  },
  {
    id: "o4",
    payee: "Velowerkstatt Kreis 5",
    from: "everyday",
    amount: 18000,
    every: "Every year",
    next: "2027-03-01",
    active: false
  }
]

export const cards: ReadonlyArray<Card> = [
  {
    id: "debit",
    name: "Debit card",
    kind: "Debit",
    account: "everyday",
    colour: "blue",
    last4: "4821",
    expires: "08/29",
    frozen: false,
    blocked: false,
    online: true,
    abroad: false,
    contactless: true,
    limit: 2000,
    spent: 24365
  },
  {
    id: "credit",
    name: "Credit card",
    kind: "Credit",
    account: "everyday",
    colour: "orange",
    last4: "0392",
    expires: "02/28",
    frozen: false,
    blocked: false,
    online: true,
    abroad: true,
    contactless: true,
    limit: 5000,
    spent: 81240
  },
  {
    id: "joint",
    name: "Household card",
    kind: "Debit",
    account: "household",
    colour: "purple",
    last4: "7730",
    expires: "11/27",
    frozen: true,
    blocked: false,
    online: false,
    abroad: false,
    contactless: true,
    limit: 1000,
    spent: 0
  }
]

export const goals: ReadonlyArray<Goal> = [
  { id: "g1", name: "Three months of rent", colour: "green", saved: 420000, target: 492000 },
  { id: "g2", name: "Bike trip to Ticino", colour: "orange", saved: 65000, target: 180000 },
  { id: "g3", name: "New laptop", colour: "blue", saved: 30000, target: 240000 }
]

/** The same day a month on, as `2027-01-06`. */
export const nextMonth = (date: string): string =>
  pipe(
    DateTime.make(date),
    Option.map((at) => DateTime.formatIsoDate(DateTime.add(at, { months: 1 }))),
    Option.getOrElse(() => date)
  )

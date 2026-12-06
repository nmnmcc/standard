import { Array, Option, pipe } from "effect"
import * as Data from "./data.ts"
import { type Block, Message, type Model, type S, shown } from "./model.ts"

/** Transactions as a board: one row each, and a press on a row opens it. */
export const ledger = (s: S, model: Model, label: string, rows: ReadonlyArray<Data.Transaction>): Block =>
  s.board({
    label,
    dense: true,
    // On a narrow page the date drops its year, and the category is in the sheet a press opens, not in the row.
    columns: [
      { title: "To or from" },
      { title: "Date", only: "wide" },
      { title: "Date", only: "narrow" },
      { title: "Category", only: "wide" },
      { title: "CHF", numeric: true }
    ],
    rows: rows.map((entry) => ({
      cells: [
        entry.party,
        Data.day(entry.date),
        Data.shortDay(entry.date),
        entry.pending
          ? s.tag({ icon: "schedule" }, "Pending")
          : s.tag({ colour: Data.categoryColour[entry.category], icon: Data.categoryIcon[entry.category] }, entry.category),
        model.hidden ? "•••••" : entry.amount > 0 ? s.em("accent", Data.signed(entry.amount)) : Data.signed(entry.amount)
      ],
      onSelect: Message.OpenedTransaction({ id: entry.id })
    }))
  })

/** One transaction, in the sheet beside the page: every fact the bank has about it, and what can be done with it. */
export const receipt = (s: S, model: Model): Block => {
  const open = pipe(
    Option.fromNullishOr(model.opened),
    Option.flatMap((id) => Array.findFirst(model.transactions, (entry) => entry.id === id))
  )
  return s.sheet(
    {
      open: Option.isSome(open),
      title: Option.match(open, { onNone: () => "", onSome: (entry) => entry.party }),
      close: { label: "Close", onPress: Message.ClosedTransaction() }
    },
    pipe(
      open,
      Option.map((entry) =>
        s.stack(
          { gap: 4, select: true },
          s.text("title", shown(model, Data.money(entry.amount))),
          s.facts(
            {},
            { name: entry.amount > 0 ? "Paid into" : "Paid from", value: Option.match(Array.findFirst(model.accounts, (a) => a.id === entry.account), { onNone: () => "", onSome: (a) => a.name }) },
            { name: "Date", value: Data.day(entry.date) },
            { name: "Category", value: s.tag({ colour: Data.categoryColour[entry.category], icon: Data.categoryIcon[entry.category] }, entry.category) },
            entry.reference !== "" && { name: "Reference", value: entry.reference },
            { name: "Status", value: entry.pending ? "Pending: booked by tomorrow morning" : "Booked" }
          ),
          s.row(
            { gap: 2 },
            entry.amount < 0 && entry.category !== "Groceries" && entry.category !== "Eating out" && entry.category !== "Shopping" && entry.category !== "Transport" &&
              s.button({ icon: "refresh", onClick: Message.RepeatedTransaction({ id: entry.id }) }, "Pay again"),
            entry.reference !== "" &&
              s.button({ kind: "secondary", icon: "content-copy", onClick: Message.CopiedText({ what: "reference", text: entry.reference }) }, "Copy reference")
          )
        )
      ),
      Option.getOrNull
    )
  )
}

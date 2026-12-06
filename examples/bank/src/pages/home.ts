import { Array, Option, Order, pipe } from "effect"
import * as Data from "../data.ts"
import { Message, type Model, type Page, type S, shown } from "../model.ts"
import { ledger, receipt } from "../parts.ts"
import { BankRoute } from "../routes.ts"

export const overview = (s: S, model: Model): Page => {
  const total = model.accounts.reduce((sum, entry) => sum + entry.balance, 0)
  const next = pipe(
    model.orders.filter((entry) => entry.active),
    Array.sortBy(Order.mapInput(Order.String, (entry: Data.Order) => entry.next)),
    Array.head
  )
  const recent = pipe(
    model.transactions,
    Array.sortBy(Order.flip(Order.mapInput(Order.String, (entry: Data.Transaction) => entry.date))),
    Array.take(6)
  )
  return {
    title: "Overview",
    lead: `${shown(model, Data.money(total))} in ${model.accounts.length} accounts.`,
    body: [
      pipe(
        next,
        Option.map((entry) =>
          s.notice(
            {
              title: `${Data.money(entry.amount)} to ${entry.payee} leaves on ${Data.day(entry.next)}`,
              icon: "schedule"
            },
            s.text(
              "body",
              "It is the next of your scheduled payments. ",
              s.link({ href: BankRoute.Scheduled.href() }, "See them all")
            )
          )
        ),
        Option.getOrNull
      ),
      s.stack(
        { gap: 3 },
        s.text("heading", "Accounts"),
        s.grid(
          {},
          ...model.accounts.map((entry) =>
            s.col(
              { span: 4, fill: true },
              s.tile({
                label: entry.name,
                value: shown(model, Data.money(entry.balance)),
                note: `${entry.kind} · ${entry.iban.slice(-6)}`,
                icon: entry.icon,
                colour: entry.colour,
                href: BankRoute.Account.href({ params: { id: entry.id } })
              })
            )
          )
        )
      ),
      s.stack(
        { gap: 3 },
        s.text("heading", "Do something"),
        s.grid(
          {},
          s.col(
            { span: 3, fill: true },
            s.tile({
              label: "Transfer",
              note: "Pay someone, or move money",
              icon: "send",
              href: BankRoute.Transfer.href()
            })
          ),
          s.col(
            { span: 3, fill: true },
            s.tile({
              label: "Cards",
              note: "Freeze, limits, lost card",
              icon: "credit-card",
              href: BankRoute.Card.href({ params: { id: "debit" } })
            })
          ),
          s.col(
            { span: 3, fill: true },
            s.tile({ label: "Goals", note: "What you are saving for", icon: "flag", href: BankRoute.Goals.href() })
          ),
          s.col(
            { span: 3, fill: true },
            s.tile({
              label: "Insights",
              note: "Where the money went",
              icon: "bar-chart",
              href: BankRoute.Insights.href()
            })
          )
        )
      ),
      s.stack(
        { gap: 3 },
        s.text("heading", "Latest"),
        ledger(s, model, "Latest transactions", recent),
        s.text("caption", "Press a transaction to see all of it.")
      ),
      receipt(s, model)
    ]
  }
}

const periods = [
  { value: "2026-12", label: "December" },
  { value: "2026-11", label: "November" }
] as const

export const insights = (s: S, model: Model): Page => {
  const spent = model.transactions.filter(
    (entry) => entry.date.startsWith(model.period) && entry.amount < 0 && entry.category !== "Transfer"
  )
  const total = spent.reduce((sum, entry) => sum - entry.amount, 0)
  const income = model.transactions
    .filter((entry) => entry.date.startsWith(model.period) && entry.amount > 0 && entry.category === "Income")
    .reduce((sum, entry) => sum + entry.amount, 0)
  const byCategory = pipe(
    Data.Category.literals.map((category) => ({
      category,
      amount: spent.filter((entry) => entry.category === category).reduce((sum, entry) => sum - entry.amount, 0)
    })),
    Array.filter((entry) => entry.amount > 0),
    Array.sortBy(Order.flip(Order.mapInput(Order.Number, (entry: { readonly amount: number }) => entry.amount)))
  )
  const largest = pipe(Array.head(byCategory), Option.match({ onNone: () => 1, onSome: (entry) => entry.amount }))
  return {
    title: "Insights",
    lead: "Where the money went, by category. Transfers between accounts are left out.",
    body: [
      s.choice({
        name: "period",
        label: "Month",
        value: model.period,
        onChange: (period) => Message.ChosePeriod({ period }),
        items: periods
      }),
      s.grid(
        {},
        s.col(
          { span: 5, gap: 3 },
          s.card(
            { tone: "ink", gap: 2 },
            s.text("label", "Spent"),
            s.text("title", model.hidden ? "•••••" : s.flap((total / 100).toFixed(2))),
            s.text("caption", "Swiss francs, on all accounts")
          ),
          s.facts(
            { beside: true },
            { name: "Income", value: shown(model, Data.money(income)) },
            { name: "Spent", value: shown(model, Data.money(total)) },
            { name: "Left over", value: shown(model, Data.money(income - total)) }
          )
        ),
        s.col(
          { span: 7, gap: 4 },
          s.text("heading", "By category"),
          byCategory.length === 0 && s.text("body", "Nothing was spent this month."),
          ...byCategory.map((entry) =>
            s.stack(
              { gap: 1 },
              s.text(
                "body",
                s.tag(
                  { colour: Data.categoryColour[entry.category], icon: Data.categoryIcon[entry.category] },
                  entry.category
                ),
                " ",
                s.em("strong", shown(model, Data.money(entry.amount))),
                " ",
                s.em("muted", `${Math.round((entry.amount / total) * 100)}%`)
              ),
              s.progress({
                label: `${entry.category}, as a share of the largest category`,
                value: entry.amount / largest,
                colour: Data.categoryColour[entry.category]
              })
            )
          )
        )
      )
    ]
  }
}

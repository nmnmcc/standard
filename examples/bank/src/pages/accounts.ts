import { Array, Option, Order, pipe } from "effect"
import * as Data from "../data.ts"
import { Message, type Model, type Page, type S, shown } from "../model.ts"
import { ledger, receipt } from "../parts.ts"
import { BankRoute } from "../routes.ts"

/** How many transactions a page of the ledger holds. */
const perPage = 8

export const account = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    Array.findFirst(model.accounts, (entry) => entry.id === id),
    Option.map((entry): Page => {
      const all = pipe(
        model.transactions.filter((row) => row.account === entry.id),
        Array.sortBy(Order.flip(Order.mapInput(Order.String, (row: Data.Transaction) => row.date)))
      )
      const search = model.search.trim().toLowerCase()
      const found = all.filter(
        (row) =>
          (model.flow === "all" || (model.flow === "in") === row.amount > 0) &&
          (search === "" || `${row.party} ${row.reference} ${row.category}`.toLowerCase().includes(search))
      )
      const count = Math.max(1, Math.ceil(found.length / perPage))
      const page = Math.min(model.page, count)
      const month = all.filter((row) => row.date.startsWith(Data.today.slice(0, 7)))
      return {
        title: entry.name,
        lead: `${shown(model, Data.money(entry.balance))} available.`,
        trail: [{ label: "Overview", href: BankRoute.Overview.href() }],
        body: [
          s.tabs({
            name: "account-tab",
            label: "What to show",
            value: model.tab,
            onChange: (tab) => Message.ChoseTab({ tab }),
            items: [
              { value: "transactions", label: "Transactions", icon: "receipt-long" },
              { value: "details", label: "Details", icon: "info" }
            ]
          }),
          model.tab === "transactions" &&
            s.grid(
              {},
              s.col(
                { span: 8, gap: 4 },
                s.field({
                  name: "search",
                  label: "Search",
                  type: "search",
                  value: model.search,
                  onInput: (value) => Message.TypedSearch({ value }),
                  placeholder: "A name, a reference or a category"
                }),
                found.length === 0
                  ? s.notice(
                      { title: "Nothing matches" },
                      s.text("body", "No transaction in this account matches what you asked for.")
                    )
                  : ledger(
                      s,
                      model,
                      `Transactions in ${entry.name}`,
                      found.slice((page - 1) * perPage, page * perPage)
                    ),
                count > 1 &&
                  s.pagination({
                    label: "Pages of transactions",
                    page,
                    count,
                    onChange: (to) => Message.ChosePage({ page: to }),
                    previous: "Previous page",
                    next: "Next page"
                  })
              ),
              s.col(
                { span: 4, gap: 6 },
                s.choice({
                  name: "flow",
                  label: "Direction",
                  value: model.flow,
                  onChange: (flow) => Message.ChoseFlow({ flow }),
                  items: [
                    { value: "all", label: "All" },
                    { value: "in", label: "In" },
                    { value: "out", label: "Out" }
                  ]
                }),
                s.stack(
                  { gap: 2 },
                  s.text("label", "This month"),
                  s.facts(
                    { beside: true },
                    {
                      name: "In",
                      value: shown(
                        model,
                        Data.money(month.filter((row) => row.amount > 0).reduce((sum, row) => sum + row.amount, 0))
                      )
                    },
                    {
                      name: "Out",
                      value: shown(
                        model,
                        Data.money(month.filter((row) => row.amount < 0).reduce((sum, row) => sum + row.amount, 0))
                      )
                    }
                  )
                ),
                s.menu({
                  name: "statement",
                  label: "Statement",
                  items: [
                    {
                      label: "Download as PDF",
                      icon: "download",
                      onPress: Message.Toasted({ text: `Statement for ${entry.name} downloaded` })
                    },
                    {
                      label: "Export as CSV",
                      icon: "description",
                      onPress: Message.Toasted({ text: `${found.length} transactions exported` })
                    },
                    { label: "Print", icon: "print", onPress: Message.Toasted({ text: "Sent to the printer" }) }
                  ]
                })
              )
            ),
          model.tab === "details" &&
            s.grid(
              {},
              s.col(
                { span: 6, gap: 4 },
                s.stack(
                  { select: true },
                  s.facts(
                    {},
                    { name: "Account", value: `${entry.name}, ${entry.kind.toLowerCase()}` },
                    {
                      name: "Held by",
                      value:
                        entry.kind === "Joint account" ? `${model.profile.name} and Jonas Keller` : model.profile.name
                    },
                    { name: "IBAN", value: s.code(entry.iban) },
                    { name: "BIC", value: s.code("QRTRCHZZ80A") },
                    {
                      name: "Interest",
                      value: entry.interest === 0 ? "None" : `${(entry.interest / 100).toFixed(2)}% a year`
                    }
                  )
                ),
                s.row(
                  { gap: 2 },
                  s.button(
                    { icon: "content-copy", onClick: Message.CopiedText({ what: "IBAN", text: entry.iban }) },
                    "Copy IBAN"
                  ),
                  s.button(
                    { kind: "secondary", icon: "share", onClick: Message.Toasted({ text: "Account details shared" }) },
                    "Share details"
                  )
                )
              ),
              s.col(
                { span: 5, start: 8, gap: 3 },
                s.notice(
                  { title: "Paying in from abroad" },
                  s.text(
                    "body",
                    "Give the sender the IBAN and the BIC. Payments in euro arrive within one working day."
                  )
                )
              )
            ),
          receipt(s, model)
        ]
      }
    })
  )

export const goals = (s: S, model: Model): Page => {
  const savings = pipe(
    Array.findFirst(model.accounts, (entry) => entry.id === "savings"),
    Option.match({ onNone: () => 0, onSome: (entry) => entry.balance })
  )
  const free = savings - model.goals.reduce((sum, entry) => sum + entry.saved, 0)
  return {
    title: "Goals",
    lead: "Parts of your Savings account, set aside for something.",
    body: [
      s.facts(
        { beside: true },
        { name: "In Savings", value: shown(model, Data.money(savings)) },
        { name: "Not set aside", value: shown(model, Data.money(free)) }
      ),
      s.grid(
        {},
        ...model.goals.map((entry) => {
          const left = entry.target - entry.saved
          return s.col(
            { span: 4, fill: true },
            s.card(
              {
                gap: 3,
                actions:
                  left === 0
                    ? []
                    : [
                        {
                          label: "Add 100",
                          icon: "add",
                          disabled: free < 10000,
                          onPress: Message.AddedToGoal({ id: entry.id, amount: Math.min(left, 10000) })
                        },
                        {
                          primary: true,
                          label: "Add 500",
                          icon: "add",
                          disabled: free < 50000,
                          onPress: Message.AddedToGoal({ id: entry.id, amount: Math.min(left, 50000) })
                        }
                      ]
              },
              s.text("heading", entry.name),
              s.progress({
                label: `${entry.name}: how much is saved`,
                value: entry.saved / entry.target,
                colour: entry.colour
              }),
              s.text(
                "body",
                s.em("strong", shown(model, Data.money(entry.saved))),
                " of ",
                shown(model, Data.money(entry.target))
              ),
              left === 0 && s.text("body", s.tag({ colour: "green", icon: "check" }, "Reached"))
            )
          )
        })
      ),
      s.text("caption", "Setting money aside moves nothing: it stays in Savings and earns the same interest.")
    ]
  }
}

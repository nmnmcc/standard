import { Array, Option, pipe } from "effect"
import * as Data from "../data.ts"
import { Message, type Model, type Page, type S, shown, target } from "../model.ts"
import { BankRoute } from "../routes.ts"

export const transfer = (s: S, model: Model): Page => {
  const { draft } = model
  const from = Array.findFirst(model.accounts, (entry) => entry.id === draft.from)
  const to = target(model, draft.to)
  const amount = Option.getOrElse(Data.parseAmount(draft.amount), () => 0)
  const typed = (field: "from" | "to" | "amount" | "reference" | "date") => (value: string) =>
    Message.TypedDraft({ field, value })
  const summary = s.facts(
    { beside: true },
    { name: "From", value: Option.match(from, { onNone: () => "", onSome: (entry) => entry.name }) },
    { name: "To", value: Option.match(to, { onNone: () => "", onSome: (entry) => entry.name }) },
    { name: "IBAN", value: Option.match(to, { onNone: () => "", onSome: (entry) => s.code(entry.iban) }) },
    { name: "Amount", value: s.em("strong", Data.money(amount)) },
    draft.reference !== "" && { name: "Reference", value: draft.reference },
    { name: "On", value: Data.day(draft.date) },
    draft.repeat && { name: "Repeats", value: "Every month" }
  )
  return {
    title: "Transfer",
    lead: "Pay someone, or move money between your accounts.",
    body: [
      s.route({
        label: "Steps of a payment",
        axis: "horizontal",
        colour: "green",
        at: model.step === "details" ? 0 : model.step === "sent" ? 2 : 1,
        stops: [{ name: "Details" }, { name: "Confirm" }, { name: "Sent" }]
      }),
      model.step === "sent"
        ? s.grid(
            {},
            s.col(
              { span: 7, gap: 4 },
              s.notice(
                { title: "Payment sent", icon: "check-circle" },
                s.text(
                  "body",
                  Option.match(to, {
                    onNone: () => "It is on its way.",
                    onSome: (entry) =>
                      Option.isSome(entry.own)
                        ? `The money is in ${entry.name} now.`
                        : `${entry.name} has it by tomorrow morning.`
                  })
                )
              ),
              summary,
              s.row(
                { gap: 2 },
                s.button({ icon: "add", onClick: Message.StartedAgain() }, "Make another payment"),
                ...Option.match(from, {
                  onNone: () => [],
                  onSome: (entry) => [
                    s.text(
                      "body",
                      s.link({ href: BankRoute.Account.href({ params: { id: entry.id } }) }, "See it in the account")
                    )
                  ]
                })
              )
            )
          )
        : s.grid(
            {},
            s.col(
              { span: 7 },
              s.form(
                { onSubmit: Message.SubmittedDraft(), gap: 4 },
                s.select({
                  name: "from",
                  label: "From",
                  value: draft.from,
                  onChange: typed("from"),
                  options: model.accounts.map((entry) => ({
                    value: entry.id,
                    label: `${entry.name} · ${shown(model, Data.money(entry.balance))}`
                  }))
                }),
                s.select({
                  name: "to",
                  label: "To",
                  value: draft.to,
                  onChange: typed("to"),
                  error: model.draftErrors.to,
                  options: [
                    { value: "", label: "Choose an account or a payee" },
                    ...model.accounts
                      .filter((entry) => entry.id !== draft.from)
                      .map((entry) => ({ value: `account:${entry.id}`, label: `Your ${entry.name} account` })),
                    ...model.payees.map((entry) => ({ value: `payee:${entry.id}`, label: entry.name }))
                  ]
                }),
                s.field({
                  name: "amount",
                  label: "Amount in CHF",
                  value: draft.amount,
                  onInput: typed("amount"),
                  inputMode: "decimal",
                  autoComplete: "off",
                  placeholder: "0.00",
                  error: model.draftErrors.amount
                }),
                s.field({
                  name: "reference",
                  label: "Reference",
                  value: draft.reference,
                  onInput: typed("reference"),
                  hint: "Optional. The person you pay sees it.",
                  suggestions: ["Rent", "Shared costs", "Thank you"]
                }),
                s.field({ name: "date", label: "On", type: "date", value: draft.date, onInput: typed("date") }),
                s.check({
                  name: "repeat",
                  label: "Repeat every month",
                  checked: draft.repeat,
                  onChange: (on) => Message.CheckedRepeat({ on })
                }),
                s.button({ type: "submit", icon: "send" }, "Continue")
              )
            ),
            s.col(
              { span: 4, start: 9, gap: 4, sticky: true },
              pipe(
                from,
                Option.map((entry) =>
                  s.card(
                    { colour: entry.colour, gap: 2 },
                    s.text("label", s.icon(entry.icon), ` ${entry.name}`),
                    s.text("heading", shown(model, Data.money(entry.balance))),
                    s.text(
                      "caption",
                      amount > 0 && amount <= entry.balance
                        ? `${shown(model, Data.money(entry.balance - amount))} after this payment`
                        : "Available now"
                    )
                  )
                ),
                Option.getOrNull
              ),
              s.text(
                "caption",
                "Need someone new? ",
                s.link({ href: BankRoute.Payees.href() }, "Add a payee"),
                " first."
              )
            )
          ),
      // The last question before money leaves: it can't be dismissed by a press beside it.
      s.dialog(
        {
          open: model.step === "confirm" || model.step === "sending",
          alert: true,
          title: `Send ${Data.money(amount)}?`,
          close: { label: "Back", onPress: Message.CancelledDraft() },
          actions: [
            { label: "Change it", disabled: model.step === "sending", onPress: Message.CancelledDraft() },
            {
              primary: true,
              label: model.step === "sending" ? "Sending" : "Send it",
              icon: "send",
              disabled: model.step === "sending",
              onPress: Message.ConfirmedDraft()
            }
          ]
        },
        summary,
        model.step === "sending" && s.progress({ label: "Sending the payment" })
      )
    ]
  }
}

export const payees = (s: S, model: Model): Page => {
  const removing = pipe(
    Option.fromNullishOr(model.removing),
    Option.flatMap((id) => Array.findFirst(model.payees, (entry) => entry.id === id))
  )
  return {
    title: "Payees",
    lead: "The people and companies you pay.",
    body: [
      s.row({}, s.button({ icon: "add", onClick: Message.OpenedAddPayee() }, "Add a payee")),
      model.payees.length === 0
        ? s.notice(
            { title: "No payees yet" },
            s.text("body", "Add one, and it is there to choose whenever you make a transfer.")
          )
        : s.list(
            { marker: "none", ruled: true },
            ...model.payees.map((entry) =>
              s.item(
                {
                  actions: [
                    { label: "Remove", icon: "delete", onPress: Message.AskedRemovePayee({ id: entry.id }) },
                    { primary: true, label: "Pay", icon: "send", onPress: Message.PaidPayee({ id: entry.id }) }
                  ]
                },
                s.text("body", s.avatar({ name: entry.name }), " ", s.em("strong", entry.name)),
                s.text("caption", s.code(entry.iban))
              )
            )
          ),
      s.sheet(
        { open: model.adding, title: "Add a payee", close: { label: "Close", onPress: Message.ClosedAddPayee() } },
        s.form(
          { onSubmit: Message.SubmittedPayee(), gap: 4 },
          s.field({
            name: "payee-name",
            label: "Name on the account",
            value: model.payee.name,
            onInput: (value) => Message.TypedPayee({ field: "name", value }),
            autoComplete: "off",
            autoFocus: true,
            error: model.payeeErrors.name
          }),
          s.field({
            name: "payee-iban",
            label: "IBAN",
            value: model.payee.iban,
            onInput: (value) => Message.TypedPayee({ field: "iban", value }),
            autoComplete: "off",
            placeholder: "CH00 0000 0000 0000 0000 0",
            hint: "A Swiss IBAN: 21 letters and digits, starting with CH.",
            error: model.payeeErrors.iban
          }),
          s.button({ type: "submit", icon: "add" }, "Add payee")
        )
      ),
      s.dialog(
        {
          open: Option.isSome(removing),
          alert: true,
          title: Option.match(removing, { onNone: () => "", onSome: (entry) => `Remove ${entry.name}?` }),
          close: { label: "Close", onPress: Message.CancelledRemovePayee() },
          actions: [
            { label: "Keep", onPress: Message.CancelledRemovePayee() },
            { primary: true, label: "Remove", icon: "delete", onPress: Message.ConfirmedRemovePayee() }
          ]
        },
        s.text(
          "body",
          "Payments you have already made to them stay in your accounts. Scheduled payments to them carry on."
        )
      )
    ]
  }
}

export const scheduled = (s: S, model: Model): Page => {
  const monthly = model.orders
    .filter((entry) => entry.active && entry.every === "Every month")
    .reduce((sum, entry) => sum + entry.amount, 0)
  return {
    title: "Scheduled",
    lead: `${shown(model, Data.money(monthly))} leaves your accounts every month.`,
    body: [
      s.list(
        { marker: "none", ruled: true },
        ...model.orders.map((entry) =>
          s.grid(
            { align: "start" },
            s.col(
              { span: 5, gap: 0 },
              s.text("body", s.em("strong", entry.payee)),
              s.text(
                "caption",
                "From ",
                Option.match(
                  Array.findFirst(model.accounts, (other) => other.id === entry.from),
                  { onNone: () => "", onSome: (other) => other.name }
                )
              )
            ),
            s.col(
              { span: 4, gap: 0 },
              s.text(
                "body",
                s.em("strong", shown(model, Data.money(entry.amount))),
                " ",
                s.em("muted", entry.every.toLowerCase())
              ),
              s.text("caption", entry.active ? `Next on ${Data.day(entry.next)}` : "Paused")
            ),
            s.col(
              { span: 3 },
              s.toggle({
                label: "Active",
                on: entry.active,
                onChange: (on) => Message.SwitchedOrder({ id: entry.id, on })
              })
            )
          )
        )
      ),
      s.text(
        "caption",
        "To set up a new one, make a ",
        s.link({ href: BankRoute.Transfer.href() }, "transfer"),
        " and tick “Repeat every month”."
      )
    ]
  }
}

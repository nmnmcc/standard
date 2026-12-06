import { Array, Option, pipe } from "effect"
import * as Data from "../data.ts"
import { Message, type Model, type Page, type S, shown } from "../model.ts"
import { BankRoute } from "../routes.ts"

export const card = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    Array.findFirst(model.cards, (entry) => entry.id === id),
    Option.map((entry): Page => {
      const from = pipe(
        Array.findFirst(model.accounts, (other) => other.id === entry.account),
        Option.match({ onNone: () => "", onSome: (other) => other.name })
      )
      const off = entry.frozen || entry.blocked
      const flip = (setting: "frozen" | "online" | "abroad" | "contactless") => (on: boolean) =>
        Message.SwitchedCard({ id: entry.id, setting, on })
      return {
        title: entry.name,
        lead: entry.blocked
          ? "Blocked. A new card is on its way."
          : entry.frozen
            ? "Frozen. It can't be used until you unfreeze it."
            : "Ready to use.",
        trail: [{ label: "Overview", href: BankRoute.Overview.href() }],
        body: [
          entry.blocked &&
            s.notice(
              { title: "This card is blocked", level: "caution" },
              s.text(
                "body",
                "It was reported lost or stolen and will never work again. Its replacement arrives by post in three to five working days."
              )
            ),
          s.grid(
            {},
            s.col(
              { span: 5, gap: 4 },
              s.card(
                { colour: entry.colour, gap: 6 },
                s.text("label", s.icon("credit-card"), ` Quartier ${entry.kind}`),
                s.text("title", `•••• ${entry.last4}`),
                s.text("body", model.profile.name, s.br, s.em("muted", `Expires ${entry.expires}`))
              ),
              s.text(
                "body",
                entry.blocked
                  ? s.tag({ colour: "red", icon: "block" }, "Blocked")
                  : entry.frozen
                    ? s.tag({ colour: "blue", icon: "ac-unit" }, "Frozen")
                    : s.tag({ colour: "green", icon: "check" }, "Active")
              ),
              s.stack(
                { gap: 1 },
                s.text("label", "Spent today"),
                s.progress({
                  label: "Spent today, as a share of the daily limit",
                  value: entry.spent / (entry.limit * 100),
                  colour: entry.colour
                }),
                s.text(
                  "body",
                  s.em("strong", shown(model, Data.money(entry.spent))),
                  ` of ${Data.money(entry.limit * 100)}`
                )
              ),
              s.facts(
                { beside: true },
                { name: "Paid from", value: from },
                { name: "Kind", value: `${entry.kind} card` }
              )
            ),
            s.col(
              { span: 6, start: 7, gap: 4 },
              s.text("heading", "Controls"),
              s.toggle({
                label: "Freeze this card",
                on: entry.frozen,
                onChange: flip("frozen"),
                disabled: entry.blocked
              }),
              s.toggle({ label: "Online payments", on: entry.online, onChange: flip("online"), disabled: off }),
              s.toggle({ label: "Payments abroad", on: entry.abroad, onChange: flip("abroad"), disabled: off }),
              s.toggle({ label: "Contactless", on: entry.contactless, onChange: flip("contactless"), disabled: off }),
              s.slider({
                name: "limit",
                label: "Daily limit",
                value: entry.limit,
                min: 500,
                max: 10000,
                step: 500,
                shown: Data.money(entry.limit * 100),
                onInput: (value) => Message.SlidCardLimit({ id: entry.id, value }),
                disabled: off
              }),
              s.row(
                { gap: 2 },
                s.popover(
                  { name: "pin", label: "Forgotten the PIN?" },
                  s.text(
                    "body",
                    "We never show a PIN on a screen. Order a new one and it arrives by post, in a sealed letter, within three working days."
                  ),
                  s.button(
                    {
                      icon: "mail",
                      onClick: Message.Toasted({ text: "A new PIN is on its way by post" }),
                      disabled: entry.blocked
                    },
                    "Order a new PIN"
                  )
                ),
                s.button(
                  {
                    kind: "secondary",
                    icon: "block",
                    disabled: entry.blocked,
                    onClick: Message.AskedReportCard({ id: entry.id })
                  },
                  "Report lost or stolen"
                )
              )
            )
          ),
          s.dialog(
            {
              open: model.reporting === entry.id,
              alert: true,
              title: "Block this card for good?",
              close: { label: "Close", onPress: Message.CancelledReportCard() },
              actions: [
                { label: "Keep the card", onPress: Message.CancelledReportCard() },
                { primary: true, label: "Block it", icon: "block", onPress: Message.ConfirmedReportCard() }
              ]
            },
            s.text(
              "body",
              `The card ending ${entry.last4} stops working at once and can't be turned back on. We send you a new one. If you have only mislaid it, freeze it instead.`
            )
          )
        ]
      }
    })
  )

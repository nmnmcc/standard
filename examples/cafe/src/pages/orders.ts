import { Array, Option, pipe } from "effect"
import * as Data from "../data.ts"
import { asked, count, Message, type Model, type Order, type Page, pays, priced, type S, statuses } from "../model.ts"
import { CafeRoute } from "../routes.ts"

const hrefOf = (entry: Order): string => CafeRoute.Order.href({ params: { id: entry.id } })
const shopName = (id: string): string =>
  Option.match(Data.shop(id), { onNone: () => "Bohne", onSome: (shop) => shop.name })

/** What is in an order, in a few words: `Flat white, Buttergipfeli and 1 more`. */
const summary = (entry: Order): string => {
  const names = priced(entry.lines).map(({ line, product }) =>
    line.count > 1 ? `${line.count} × ${product.name}` : product.name
  )
  return names.length > 2 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(", ")
}

export const orders = (s: S, model: Model): Page => {
  const going = model.orders.filter(
    (entry) => entry.status === "received" || entry.status === "making" || entry.status === "ready"
  )
  const done = model.orders.filter((entry) => !going.includes(entry))
  return {
    title: "Your orders",
    lead:
      going.length === 0
        ? "Nothing on its way just now."
        : `${going.length} on ${going.length === 1 ? "its" : "their"} way.`,
    body: [
      going.length > 0 &&
        s.grid(
          {},
          ...going.map((entry) =>
            s.col(
              { span: 4, fill: true },
              s.tile({
                colour: statuses[entry.status].colour,
                icon: statuses[entry.status].icon,
                value: entry.id,
                label: statuses[entry.status].label,
                note: `${summary(entry)} · ${shopName(entry.shop)}`,
                href: hrefOf(entry)
              })
            )
          )
        ),
      s.stack(
        { gap: 3 },
        s.text("heading", "Before"),
        done.length === 0
          ? s.text("body", s.em("muted", "No earlier orders."))
          : s.list(
              { marker: "none", ruled: true },
              ...done.map((entry) =>
                s.item(
                  { actions: [{ label: "Again", icon: "refresh", onPress: Message.OrderedAgain({ id: entry.id }) }] },
                  s.grid(
                    { align: "start" },
                    s.col(
                      { span: 6, gap: 0 },
                      s.text(
                        "body",
                        s.link({ href: hrefOf(entry) }, `${entry.id} · ${Data.day(entry.date)}, ${entry.time}`)
                      ),
                      s.text("caption", summary(entry))
                    ),
                    s.col(
                      { span: 4, gap: 0 },
                      s.text(
                        "body",
                        entry.status === "cancelled"
                          ? s.tag({ icon: "close" }, "Cancelled")
                          : s.tag({ colour: "green", icon: "check" }, "Collected")
                      ),
                      s.text("caption", shopName(entry.shop))
                    ),
                    s.col({ span: 2 }, s.text("body", s.em("strong", Data.francs(entry.total))))
                  )
                )
              )
            )
      )
    ]
  }
}

/** How far along an order is: the stop it is at, of four. */
const steps: ReadonlyArray<Order["status"]> = ["received", "making", "ready", "collected"]

export const order = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    Array.findFirst(model.orders, (entry) => entry.id === id),
    Option.map((entry): Page => {
      const shop = Data.shop(entry.shop)
      const at = steps.indexOf(entry.status)
      const here = entry.how === "in"
      const leads: Record<Order["status"], string> = {
        received: "The café has your order, and starts on it in a moment.",
        making: "It is being made.",
        ready: here ? `On its way to table ${entry.table}.` : `Ready at the counter. Ask for ${entry.name}.`,
        collected: here ? "Brought to your table." : "Collected.",
        cancelled: "Cancelled. Nothing was made."
      }
      return {
        title: `Order ${entry.id}`,
        lead: leads[entry.status],
        trail: [{ label: "Your orders", href: CafeRoute.Orders.href() }],
        body: [
          s.grid(
            {},
            s.col(
              { span: 7, gap: 6 },
              entry.status === "cancelled"
                ? s.notice(
                    { title: "This order was cancelled", icon: "close" },
                    s.text(
                      "body",
                      entry.pay === "counter"
                        ? "Nothing was paid."
                        : `${Data.francs(entry.total)} goes back to ${pays[entry.pay]} within three working days.`
                    )
                  )
                : s.stack(
                    { gap: 4 },
                    // The number on the screen above the counter, as that screen shows it.
                    s.text("title", s.flap(entry.id)),
                    s.route({
                      label: "How far along the order is",
                      axis: "horizontal",
                      colour: statuses[entry.status].colour,
                      at,
                      stops: [
                        { name: "Received", note: entry.time },
                        { name: "Being made" },
                        entry.when === "" ? { name: "Ready" } : { name: "Ready", note: entry.when },
                        { name: here ? "At your table" : "Collected" }
                      ]
                    }),
                    (entry.status === "received" || entry.status === "making") &&
                      s.progress({
                        label: entry.status === "received" ? "Waiting for the barista" : "Being made",
                        colour: statuses[entry.status].colour
                      }),
                    entry.status === "ready" &&
                      s.notice(
                        {
                          title: here
                            ? `We are bringing it to table ${entry.table}`
                            : `Ready: collect it at ${shopName(entry.shop)}`,
                          icon: "check-circle",
                          actions: [
                            {
                              primary: true,
                              label: here ? "It is here" : "I have it",
                              icon: "check",
                              onPress: Message.CollectedOrder({ id: entry.id })
                            }
                          ]
                        },
                        s.text("body", here ? "Stay where you are." : "It stays warm on the counter for ten minutes.")
                      )
                  ),
              s.stack(
                { gap: 3 },
                s.text("heading", "In it"),
                s.list(
                  { marker: "none", ruled: true },
                  ...priced(entry.lines).map(({ line, product, sum }) =>
                    s.grid(
                      { align: "start" },
                      s.col(
                        { span: 9, gap: 0 },
                        s.text("body", s.em("strong", `${line.count} × ${product.name}`)),
                        asked(product, line) !== "" && s.text("caption", asked(product, line))
                      ),
                      s.col({ span: 3 }, s.text("body", Data.francs(sum)))
                    )
                  )
                )
              )
            ),
            s.col(
              { span: 4, start: 9, gap: 4, sticky: true },
              s.card(
                { gap: 3 },
                s.facts(
                  { beside: true },
                  { name: "Café", value: shopName(entry.shop) },
                  {
                    name: here ? "Table" : "Collect",
                    value: here ? entry.table : entry.when === "" ? "As soon as it is ready" : `At ${entry.when}`
                  },
                  { name: "Name", value: entry.name },
                  { name: "Placed", value: `${Data.day(entry.date)}, ${entry.time}` },
                  { name: "Things", value: String(count(entry.lines)) },
                  {
                    name: entry.pay === "counter" ? "To pay" : "Paid",
                    value: `${Data.francs(entry.total)} · ${pays[entry.pay]}`
                  }
                )
              ),
              pipe(
                shop,
                Option.map((place) => s.text("caption", place.address)),
                Option.getOrNull
              ),
              s.row(
                { gap: 2 },
                entry.status === "received" &&
                  s.button(
                    { kind: "secondary", icon: "close", onClick: Message.AskedCancel({ id: entry.id }) },
                    "Cancel the order"
                  ),
                (entry.status === "collected" || entry.status === "cancelled") &&
                  s.button({ icon: "refresh", onClick: Message.OrderedAgain({ id: entry.id }) }, "Order this again"),
                s.button(
                  {
                    kind: "secondary",
                    icon: "content-copy",
                    onClick: Message.CopiedText({ what: "order number", text: entry.id })
                  },
                  "Copy the number"
                )
              ),
              entry.status === "making" &&
                s.text("caption", "The barista has started, so it can no longer be cancelled here. Ask at the counter.")
            )
          ),
          s.dialog(
            {
              open: model.cancelling === entry.id,
              alert: true,
              title: `Cancel order ${entry.id}?`,
              close: { label: "Close", onPress: Message.KeptOrder() },
              actions: [
                { label: "Keep it", onPress: Message.KeptOrder() },
                {
                  primary: true,
                  label: "Cancel the order",
                  icon: "close",
                  onPress: Message.CancelledOrder(),
                  disabled: entry.status !== "received"
                }
              ]
            },
            s.text(
              "body",
              entry.status !== "received"
                ? "The barista has started on it, so it is too late to cancel."
                : entry.pay === "counter"
                  ? "Nothing has been paid, and nothing will be made."
                  : `Nothing will be made, and ${Data.francs(entry.total)} goes back to ${pays[entry.pay]}.`
            )
          )
        ]
      }
    })
  )

import { Option, pipe } from "effect"
import * as Data from "../data.ts"
import { asked, type Block, count, earned, Message, type Model, most, type Page, pays, priced, type S, totals } from "../model.ts"
import { CafeRoute } from "../routes.ts"

/** What an order comes to, line by line. */
const sums = (s: S, model: Model, tipped: boolean): Block => {
  const all = totals(model)
  return s.facts(
    { beside: true },
    { name: "Subtotal", value: Data.francs(all.subtotal) },
    all.free > 0 && { name: "Free drink", value: `− ${Data.francs(all.free)}` },
    all.discount > 0 && { name: `${model.promo ?? "Code"}, ${all.percent}% off`, value: `− ${Data.francs(all.discount)}` },
    tipped && all.tip > 0 && { name: "Tip", value: Data.francs(all.tip) },
    { name: "Total", value: s.em("strong", Data.francs(tipped ? all.total : all.total - all.tip)) }
  )
}

const empty = (s: S): Block =>
  s.notice(
    { title: "Your basket is empty" },
    s.text("body", "Choose something from the menu and it is kept here until you order."),
    s.row({}, s.button({ icon: "menu-book", onClick: Message.Went({ to: "menu" }) }, "Go to the menu"))
  )

export const basket = (s: S, model: Model): Page => {
  const lines = priced(model.basket)
  const things = count(model.basket)
  return {
    title: "Basket",
    lead: lines.length === 0 ? "Nothing in it yet." : `${things} ${things === 1 ? "thing" : "things"}, for ${pipe(Data.shop(model.checkout.shop), Option.match({ onNone: () => "a café", onSome: (shop) => shop.name }))}.`,
    body: lines.length === 0 ? [empty(s)] : [
      s.grid(
        {},
        s.col(
          { span: 8, gap: 4 },
          s.list(
            { marker: "none", ruled: true },
            ...lines.map(({ each, line, product, sum }) =>
              s.grid(
                { align: "start" },
                s.col(
                  { span: 4, gap: 0 },
                  s.text("body", s.em("strong", product.name)),
                  s.text("caption", asked(product, line) === "" ? "As it comes" : asked(product, line))
                ),
                s.col(
                  { span: 3 },
                  s.stepper({
                    label: `How many: ${product.name}`,
                    value: line.count,
                    min: 1,
                    max: most,
                    onChange: (to) => Message.CountedLine({ key: line.key, count: to }),
                    less: "One less",
                    more: "One more"
                  })
                ),
                s.col(
                  { span: 2, gap: 0 },
                  s.text("body", s.em("strong", Data.francs(sum))),
                  line.count > 1 && s.text("caption", `${Data.francs(each)} each`)
                ),
                s.col(
                  { span: 3 },
                  s.menu({
                    name: `line-${line.key}`,
                    label: "Change",
                    items: [
                      { label: "Change how it is made", icon: "edit", onPress: Message.EditedLine({ key: line.key }) },
                      { label: "Take it out", icon: "delete", onPress: Message.RemovedLine({ key: line.key }) }
                    ]
                  })
                )
              )
            )
          ),
          s.row(
            { gap: 2 },
            s.button({ kind: "secondary", icon: "add", onClick: Message.Went({ to: "menu" }) }, "Add something else"),
            s.button({ kind: "secondary", icon: "delete", onClick: Message.EmptiedBasket() }, "Empty the basket")
          )
        ),
        s.col(
          { span: 4, gap: 3, sticky: true },
          s.card(
            { tone: "ink", gap: 3, actions: [{ primary: true, label: "Check out", icon: "payments", onPress: Message.Went({ to: "checkout" }) }] },
            s.text("label", "Your order"),
            sums(s, model, false),
            earned(model.basket) > 0 && s.text("caption", `Earns ${earned(model.basket)} ${earned(model.basket) === 1 ? "stamp" : "stamps"} on your card.`)
          )
        )
      )
    ]
  }
}

export const checkout = (s: S, model: Model): Page => {
  const { checkout: form, errors } = model
  const all = totals(model)
  const typed = (field: "shop" | "when" | "name" | "table" | "code") => (value: string) => Message.TypedCheckout({ field, value })
  const shop = Data.shop(form.shop)
  const wait = Option.match(shop, { onNone: () => 6, onSome: (at) => at.wait })
  const drinks = priced(model.basket).some(({ product }) => product.drink)
  return {
    title: "Check out",
    lead: "Where, when, and how you pay.",
    trail: [{ label: "Basket", href: CafeRoute.Basket.href() }],
    body: model.basket.length === 0 ? [empty(s)] : [
      s.form(
        { onSubmit: Message.SubmittedOrder(), gap: 8 },
        s.grid(
          {},
          s.col(
            { span: 7, gap: 6 },
            s.choice({
              name: "how",
              label: "Where you have it",
              value: form.how,
              onChange: (how) => Message.ChoseHow({ how }),
              items: [{ value: "away", label: "Take away", icon: "takeout-dining" }, { value: "in", label: "Have it here", icon: "table-restaurant" }]
            }),
            s.select({
              name: "shop",
              label: "Café",
              icon: "storefront",
              value: form.shop,
              onChange: typed("shop"),
              options: Data.shops.map((entry) => ({ value: entry.id, label: entry.open ? entry.name : `${entry.name} · closed just now`, disabled: !entry.open })),
              error: errors.shop
            }),
            form.how === "in" && s.field({
              name: "table",
              label: "Table number",
              value: form.table,
              onInput: typed("table"),
              inputMode: "numeric",
              autoComplete: "off",
              hint: "It is on a block at the edge of the table. We bring the order to you.",
              error: errors.table
            }),
            s.options({
              name: "when",
              label: form.how === "in" ? "When we bring it" : "When you collect it",
              value: form.when,
              onChange: typed("when"),
              items: [
                { value: "", label: `As soon as it can be made · about ${wait} min` },
                ...Data.slots.map((slot) => ({ value: slot.time, label: slot.full === true ? `${slot.time} · full` : slot.time, disabled: slot.full === true }))
              ]
            }),
            s.field({
              name: "name",
              label: "Name for the order",
              value: form.name,
              onInput: typed("name"),
              autoComplete: "given-name",
              hint: "We call it out when the order is ready.",
              error: errors.name
            }),
            s.options({
              name: "pay",
              label: "Pay with",
              value: form.pay,
              onChange: (pay) => Message.ChosePay({ pay }),
              items: [
                { value: "card", label: pays.card, icon: "credit-card" },
                { value: "twint", label: pays.twint, icon: "contactless" },
                { value: "counter", label: "At the counter, when you collect", icon: "storefront" }
              ]
            }),
            s.choice({
              name: "tip",
              label: "A tip for the people who make it",
              value: String(form.tip),
              onChange: (tip) => Message.ChoseTip({ tip: Number(tip) }),
              items: [{ value: "0", label: "None" }, { value: "5", label: "5%" }, { value: "10", label: "10%" }, { value: "15", label: "15%" }]
            })
          ),
          s.col(
            { span: 4, start: 9, gap: 4, sticky: true },
            model.free > 0 && drinks && s.check({
              name: "free",
              label: `Use a free drink from my stamp card (${model.free} left)`,
              checked: form.free,
              onChange: (on) => Message.CheckedFree({ on })
            }),
            model.promo === null
              ? s.field({
                name: "code",
                label: "Code",
                value: form.code,
                onInput: typed("code"),
                autoComplete: "off",
                icon: "loyalty",
                hint: "If you have one. Try BOHNE10.",
                action: { icon: "check", label: "Use this code", onPress: Message.AppliedCode() },
                error: errors.code
              })
              : s.notice(
                { title: `${model.promo}: ${all.percent}% off`, icon: "loyalty", dismiss: { label: "Remove", onPress: Message.RemovedCode() } }
              ),
            s.card(
              { tone: "ink", gap: 3 },
              s.text("label", "To pay"),
              sums(s, model, true),
              s.text("caption", `Includes ${Data.francs(all.tax)} VAT at ${all.rate}%: the rate for what you ${form.how === "in" ? "have here" : "take away"}.`)
            ),
            s.button({ type: "submit", icon: form.pay === "counter" ? "send" : "payments", disabled: model.sending }, form.pay === "counter" ? `Order · ${Data.francs(all.total)}` : `Pay ${Data.francs(all.total)} and order`),
            model.sending && s.progress({ label: "Sending the order to the café" })
          )
        )
      )
    ]
  }
}

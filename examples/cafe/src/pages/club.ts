import * as Data from "../data.ts"
import { Message, type Model, type Page, type S } from "../model.ts"
import { card, front } from "../pictures.ts"
import { CafeRoute } from "../routes.ts"

export const rewards = (s: S, model: Model): Page => {
  const left = 10 - model.stamps
  return {
    title: "Stamp card",
    lead: `${left} more ${left === 1 ? "drink" : "drinks"}, and the next one is free.`,
    body: [
      s.grid(
        {},
        s.col(
          { span: 6, gap: 4 },
          s.image({
            src: card(model.stamps, "green"),
            alt: `A card with ten places, ${model.stamps} of them stamped`,
            ratio: "3/2"
          }),
          s.progress({ label: `${model.stamps} of 10 stamps`, value: model.stamps / 10, colour: "green" })
        ),
        s.col(
          { span: 6, gap: 4 },
          s.grid(
            {},
            s.col(
              { span: 3, fill: true },
              s.tile({
                icon: "redeem",
                value: String(model.free),
                label: model.free === 1 ? "Free drink" : "Free drinks",
                note: model.free === 0 ? "Fill the card for one" : "Use one when you check out",
                colour: "green",
                href: CafeRoute.Menu.href()
              })
            ),
            s.col(
              { span: 3, fill: true },
              s.tile({
                icon: "local-cafe",
                value: String(model.stamps),
                label: "Stamps",
                note: "One for every drink",
                href: CafeRoute.Orders.href()
              })
            )
          ),
          s.stack(
            { gap: 3 },
            s.text("heading", "How it works"),
            s.list(
              { marker: "number" },
              s.text("body", "Every drink you collect is a stamp. Food is not."),
              s.text("body", "Ten stamps are a free drink, of any size and made any way."),
              s.text(
                "body",
                "At the checkout, tick “Use a free drink”. The dearest drink in the basket is the free one."
              )
            )
          )
        )
      ),
      s.stack(
        { gap: 3 },
        s.text("heading", "Codes"),
        s.list(
          { marker: "none", ruled: true },
          ...[
            { code: "BOHNE10", what: "10% off any order", when: "Until 31 December" },
            { code: "MONTAG", what: "15% off, to start the week", when: "Mondays" }
          ].map((offer) =>
            s.item(
              {
                actions: [
                  {
                    label: "Copy",
                    icon: "content-copy",
                    onPress: Message.CopiedText({ what: "code", text: offer.code })
                  }
                ]
              },
              s.grid(
                { align: "start" },
                s.col({ span: 4 }, s.text("body", s.code(offer.code))),
                s.col({ span: 8, gap: 0 }, s.text("body", s.em("strong", offer.what)), s.text("caption", offer.when))
              )
            )
          )
        )
      )
    ]
  }
}

export const cafes = (s: S, model: Model): Page => ({
  title: "Cafés",
  lead: "Three in Zürich. Sunday, 6 December: two are open.",
  body: [
    s.grid(
      {},
      ...Data.shops.map((shop) => {
        const yours = model.checkout.shop === shop.id
        return s.col(
          { span: 4, fill: true },
          s.card(
            {
              gap: 3,
              actions: [
                {
                  primary: !yours,
                  label: yours ? "Your orders go here" : "Order from here",
                  icon: "storefront",
                  disabled: yours || !shop.open,
                  onPress: Message.ChoseShop({ shop: shop.id })
                }
              ]
            },
            s.image({ src: front(shop.colour), alt: `The front of ${shop.name}`, ratio: "3/2" }),
            s.text("heading", shop.name),
            s.text(
              "body",
              shop.open ? s.tag({ colour: "green", icon: "check" }, "Open") : s.tag({ icon: "close" }, "Closed today"),
              " ",
              yours && s.tag({ colour: shop.colour, icon: "favorite" }, "Your café")
            ),
            s.facts(
              {},
              { name: "Address", value: shop.address },
              { name: "Open", value: shop.hours },
              { name: "Seats", value: shop.seats === 0 ? "None: take away only" : String(shop.seats) },
              shop.open && { name: "An order takes", value: `About ${shop.wait} min just now` }
            ),
            s.text(
              "body",
              ...shop.stops.flatMap((stop) => [s.bullet({ colour: stop.colour }, stop.line), " ", stop.name, "  "])
            ),
            s.text("caption", shop.has.join(" · "))
          )
        )
      })
    )
  ]
})

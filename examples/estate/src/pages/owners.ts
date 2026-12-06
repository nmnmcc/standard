import { Option, pipe } from "effect"
import * as Data from "../data.ts"
import { costs, estimate, Message, type Model, type Page, type S } from "../model.ts"
import { EstateRoute } from "../routes.ts"

export const valuation = (s: S, model: Model): Page => {
  const { step, valuation: answers, valuationErrors: errors } = model
  const typed = (field: "kind" | "city" | "area" | "built" | "name" | "email") => (value: string) =>
    Message.TypedValuation({ field, value })
  const area = Option.getOrElse(Data.parseFrancs(answers.area), () => 0)
  const built = Option.getOrElse(Data.parseFrancs(answers.built), () => 2000)
  const worth = estimate(answers, area, built)
  const questions = [
    [
      s.select({
        name: "kind",
        label: "Kind of home",
        value: answers.kind,
        onChange: typed("kind"),
        options: Data.Kind.literals.map((kind) => ({ value: kind, label: kind }))
      }),
      s.select({
        name: "city",
        label: "City",
        value: answers.city,
        onChange: typed("city"),
        options: Data.City.literals.map((city) => ({ value: city, label: city }))
      }),
      s.field({
        name: "area",
        label: "Living area in m²",
        value: answers.area,
        onInput: typed("area"),
        inputMode: "numeric",
        autoComplete: "off",
        error: errors.area
      }),
      s.slider({
        name: "rooms",
        label: "Rooms",
        value: answers.rooms,
        min: 1,
        max: 8,
        step: 0.5,
        onInput: (value) => Message.SlidValuationRooms({ value })
      })
    ],
    [
      s.options({
        name: "condition",
        label: "Condition",
        value: answers.condition,
        onChange: (condition) => Message.ChoseCondition({ condition }),
        items: [
          { value: "new", label: "New, or renovated in the last five years" },
          { value: "good", label: "Lived in, and looked after" },
          { value: "work", label: "Needs work" }
        ]
      }),
      s.field({
        name: "built",
        label: "Year it was built",
        value: answers.built,
        onInput: typed("built"),
        inputMode: "numeric",
        autoComplete: "off",
        error: errors.built
      }),
      s.stack(
        { gap: 0 },
        s.text("label", "It has"),
        ...Data.Feature.literals
          .filter((feature) => feature !== "Pets welcome")
          .map((feature) =>
            s.check({
              name: `has-${feature}`,
              label: feature,
              checked: answers.features.includes(feature),
              onChange: (on) => Message.CheckedValuation({ feature, on })
            })
          )
      )
    ],
    [
      s.field({
        name: "name",
        label: "Your name",
        value: answers.name,
        onInput: typed("name"),
        autoComplete: "name",
        error: errors.name
      }),
      s.field({
        name: "email",
        label: "Email",
        type: "email",
        value: answers.email,
        onInput: typed("email"),
        autoComplete: "email",
        hint: "The estimate is sent here too.",
        error: errors.email
      }),
      s.check({
        name: "consent",
        label: "Ufer may write to me about this valuation",
        checked: answers.consent,
        onChange: (on) => Message.CheckedConsent({ on }),
        error: errors.consent
      })
    ]
  ]
  return {
    title: "Valuation",
    lead: "What your home would sell for, in three steps.",
    body: [
      s.route({
        label: "Steps of a valuation",
        axis: "horizontal",
        colour: "orange",
        at: step,
        stops: [{ name: "The home" }, { name: "Its condition" }, { name: "You" }, { name: "Estimate" }]
      }),
      step < 3
        ? s.grid(
            {},
            s.col(
              { span: 6 },
              s.form(
                { onSubmit: Message.WentOn(), gap: 4 },
                ...(questions[step] ?? []),
                s.row(
                  { gap: 2 },
                  step > 0 && s.button({ kind: "secondary", onClick: Message.WentBack() }, "Back"),
                  step === 2
                    ? s.button({ type: "submit", icon: "verified" }, "Get the estimate")
                    : s.button({ type: "submit" }, "Continue")
                )
              )
            ),
            s.col(
              { span: 4, start: 8, gap: 3 },
              s.notice(
                { title: "It costs nothing" },
                s.text(
                  "body",
                  "The estimate is worked out from what homes like yours sold for nearby. For an exact price, an agent comes to see it."
                )
              )
            )
          )
        : s.grid(
            {},
            s.col(
              { span: 7, gap: 4 },
              s.card(
                { tone: "accent", gap: 2 },
                s.text("label", "It would sell for about"),
                s.text("title", `${Data.francs(worth.low)} to ${Data.francs(worth.high)}`),
                s.text(
                  "body",
                  `${answers.kind} in ${answers.city}, ${area} m², ${answers.rooms} rooms, built in ${built}.`
                )
              ),
              s.text(
                "body",
                `We have sent this to ${answers.email}. An agent will ask you for a time to see the home, and then gives you a price to list it at.`
              ),
              s.row(
                { gap: 2 },
                s.button({ kind: "secondary", icon: "refresh", onClick: Message.StartedOver() }, "Value another home"),
                s.text("body", s.link({ href: EstateRoute.Agents.href() }, "Meet the agents"))
              )
            )
          )
    ]
  }
}

export const mortgage = (s: S, model: Model): Page => {
  const { mortgage: terms } = model
  const sums = costs(terms)
  const income = Data.parseFrancs(terms.income)
  const slid = (key: "price" | "deposit" | "rate") => (value: number) => Message.SlidMortgage({ key, value })
  return {
    title: "Mortgage",
    lead: "What a home costs a month, and what you need to earn for a bank to lend.",
    body: [
      s.grid(
        {},
        s.col(
          { span: 6, gap: 6 },
          s.slider({
            name: "price",
            label: "Price of the home",
            value: terms.price,
            min: 200000,
            max: 4000000,
            step: 10000,
            shown: Data.francs(terms.price),
            onInput: slid("price")
          }),
          s.slider({
            name: "deposit",
            label: "Your own money",
            value: terms.deposit,
            min: 10,
            max: 60,
            shown: `${terms.deposit}% · ${Data.francs(sums.own)}`,
            onInput: slid("deposit")
          }),
          s.slider({
            name: "rate",
            label: "Interest rate",
            value: terms.rate,
            min: 5,
            max: 50,
            shown: `${(terms.rate / 10).toFixed(1)}%`,
            onInput: slid("rate")
          }),
          s.field({
            name: "income",
            label: "Household income a year, in CHF",
            value: terms.income,
            onInput: (value) => Message.TypedIncome({ value }),
            inputMode: "numeric",
            autoComplete: "off",
            hint: "Optional. With it, we can say whether a bank would lend."
          }),
          terms.deposit < 20 &&
            s.notice(
              { title: "Under a fifth of the price", level: "caution" },
              s.text(
                "body",
                "Swiss banks lend at most 80% of the price. You would need a further ",
                s.em("strong", Data.francs(terms.price * 0.2 - sums.own)),
                " of your own."
              )
            )
        ),
        s.col(
          { span: 5, start: 8, gap: 4, sticky: true },
          s.card(
            { tone: "ink", gap: 2 },
            s.text("label", "A month"),
            s.text("title", Data.francs(sums.monthly)),
            s.text("caption", "Interest, repayment and upkeep")
          ),
          s.facts(
            { beside: true },
            { name: "Mortgage", value: Data.francs(sums.loan) },
            { name: "Interest", value: `${Data.francs(sums.interest)} a month` },
            {
              name: "Repayment",
              value: sums.repayment === 0 ? "None needed" : `${Data.francs(sums.repayment)} a month`
            },
            { name: "Upkeep", value: `${Data.francs(sums.upkeep)} a month` },
            { name: "Income needed", value: s.em("strong", `${Data.francs(sums.needed)} a year`) }
          ),
          pipe(
            income,
            Option.filter((earned) => earned > 0),
            Option.map((earned) =>
              s.stack(
                { gap: 1 },
                s.text("label", "Of your income"),
                s.progress({
                  label: "The income a bank asks for, as a share of yours",
                  value: sums.needed / earned,
                  colour: sums.needed <= earned ? "green" : "red"
                }),
                s.text(
                  "body",
                  sums.needed <= earned
                    ? s.tag({ colour: "green", icon: "check" }, "A bank would lend")
                    : s.tag({ colour: "red", icon: "block" }, "Not enough income"),
                  " ",
                  sums.needed <= earned
                    ? `${Data.francs(earned - sums.needed)} a year to spare.`
                    : `${Data.francs(sums.needed - earned)} a year short.`
                )
              )
            ),
            Option.getOrNull
          )
        )
      )
    ]
  }
}

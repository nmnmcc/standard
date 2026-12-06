import * as Data from "../data.ts"
import { Message, type Model, type Page, type S } from "../model.ts"
import { BlogRoute } from "../routes.ts"

/** Words in a row, as they are said: `type, grids and colour`. */
const listed = (words: ReadonlyArray<string>): string =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1) ?? ""}`

export const newsletter = (s: S, model: Model): Page => ({
  title: "The letter",
  lead: "The new articles by post, and nothing else. Lena sets every one herself.",
  body: [
    s.grid(
      { align: "start" },
      s.col(
        { span: 6, gap: 6 },
        model.subscribed === null
          ? s.form(
              { onSubmit: Message.SubmittedLetter(), gap: 6 },
              s.field({
                name: "email",
                label: "Your address",
                type: "email",
                icon: "mail",
                value: model.letter.email,
                onInput: (value) => Message.TypedEmail({ value }),
                placeholder: "noa@example.com",
                autoComplete: "email",
                inputMode: "email",
                error: model.letterError,
                disabled: model.subscribing
              }),
              s.choice({
                name: "often",
                label: "How often",
                value: model.letter.often,
                onChange: (often) => Message.ChoseOften({ often }),
                items: [
                  { value: "weekly", label: "Every Friday" },
                  { value: "monthly", label: "Once a month" }
                ]
              }),
              s.stack(
                { gap: 0 },
                s.text("label", "Mostly about"),
                ...Data.Topic.literals.map((id) =>
                  s.check({
                    name: `topic-${id}`,
                    label: Data.topics[id].label,
                    checked: model.letter.topics.includes(id),
                    onChange: (on) => Message.CheckedInterest({ topic: id, on })
                  })
                ),
                model.letter.topics.length === 0 && s.text("caption", "With none chosen, you get everything.")
              ),
              model.subscribing && s.progress({ label: "Putting you on the list" }),
              s.row(
                {},
                s.button(
                  { type: "submit", icon: "send", disabled: model.subscribing },
                  model.subscribing ? "One moment" : "Send me the letter"
                )
              )
            )
          : s.notice(
              {
                title: `The letter goes to ${model.subscribed}`,
                icon: "check-circle",
                actions: [{ label: "Stop the letter", icon: "close", onPress: Message.Unsubscribed() }]
              },
              s.text(
                "body",
                model.letter.often === "weekly" ? "Every Friday morning" : "On the first Friday of the month",
                model.letter.topics.length === 0
                  ? ", about everything."
                  : `, mostly about ${listed(model.letter.topics.map((id) => Data.topics[id].label.toLowerCase()))}.`
              )
            )
      ),
      s.col(
        { span: 4, start: 8, gap: 4 },
        s.card(
          { gap: 3 },
          s.facts(
            { beside: true },
            { name: "Readers", value: "4,812" },
            { name: "Since", value: "March 2021" },
            { name: "Last letter", value: Data.day("2026-12-04") },
            { name: "Costs", value: "Nothing" }
          )
        ),
        s.notice(
          { title: "This is a demo" },
          s.text(
            "body",
            "There is no journal behind it and no list of addresses. Nothing is sent, and what you write is gone when the page is loaded again."
          )
        ),
        s.text(
          "caption",
          "Looking for an older one? ",
          s.link({ href: BlogRoute.Archive.href() }, "Everything is in the archive"),
          "."
        )
      )
    )
  ]
})

export const display = (s: S, model: Model): Page => ({
  title: "Display",
  lead: "How the journal looks on this device.",
  body: [
    s.grid(
      {},
      s.col(
        { span: 6, gap: 6 },
        s.choice({
          name: "scheme",
          label: "Scheme",
          value: model.scheme,
          onChange: (scheme) => Message.ChoseScheme({ scheme }),
          items: [
            { value: "auto", label: "Same as the system" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" }
          ]
        })
      ),
      s.col(
        { span: 5, start: 8, gap: 3 },
        s.options({
          name: "place",
          label: "Navigator",
          value: model.place,
          onChange: (place) => Message.ChosePlace({ place }),
          items: [
            { value: "side", label: "At the side" },
            { value: "top", label: "Along the top" },
            { value: "bottom", label: "Along the bottom" }
          ]
        }),
        s.text("caption", "In a narrow window it is always along the bottom.")
      )
    )
  ]
})

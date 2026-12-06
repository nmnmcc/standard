import { Message, type Model, type Page, type S } from "../model.ts"

export const profile = (s: S, model: Model): Page => {
  const typed = (field: "name" | "email" | "phone" | "address") => (value: string) =>
    Message.TypedProfile({ field, value })
  return {
    title: "Profile",
    lead: "How we reach you.",
    body: [
      s.grid(
        {},
        s.col(
          { span: 6 },
          s.form(
            { onSubmit: Message.SubmittedProfile(), gap: 4 },
            s.field({
              name: "name",
              label: "Name",
              value: model.profile.name,
              onInput: typed("name"),
              disabled: true,
              hint: "To change your name, bring your passport to a branch."
            }),
            s.field({
              name: "email",
              label: "Email",
              type: "email",
              value: model.profile.email,
              onInput: typed("email"),
              autoComplete: "email",
              error: model.profileError
            }),
            s.field({
              name: "phone",
              label: "Mobile",
              type: "tel",
              value: model.profile.phone,
              onInput: typed("phone"),
              autoComplete: "tel"
            }),
            s.textarea({
              name: "address",
              label: "Address",
              value: model.profile.address,
              onInput: typed("address"),
              hint: "Cards and letters are sent here."
            }),
            s.button({ type: "submit", icon: "save" }, "Save")
          )
        ),
        s.col(
          { span: 4, start: 8, gap: 3 },
          s.text("body", s.avatar({ name: model.profile.name }), " ", s.em("strong", model.profile.name)),
          s.facts(
            {},
            { name: "Customer number", value: "204 117 93" },
            { name: "Customer since", value: "March 2019" },
            { name: "Branch", value: "Zürich Limmatplatz" }
          )
        )
      )
    ]
  }
}

export const security = (s: S, model: Model): Page => ({
  title: "Security",
  lead: "Who can get in, and what we tell you.",
  body: [
    s.grid(
      {},
      s.col(
        { span: 6, gap: 4 },
        s.text("heading", "Signing in"),
        s.toggle({
          label: "Fingerprint or face on this device",
          on: model.biometrics,
          onChange: (on) => Message.SwitchedBiometrics({ on })
        }),
        s.toggle({
          label: "A code by text message for new devices",
          on: true,
          onChange: () => Message.Toasted({ text: "This one can’t be turned off" }),
          disabled: true
        }),
        s.row({}, s.button({ kind: "secondary", icon: "logout", onClick: Message.SignedOut() }, "Sign out"))
      ),
      s.col(
        { span: 6, gap: 4 },
        s.text("heading", "Alerts"),
        s.toggle({
          label: "Every payment out",
          on: model.alerts.payments,
          onChange: (on) => Message.SwitchedAlert({ alert: "payments", on })
        }),
        s.toggle({
          label: "A balance under CHF 500",
          on: model.alerts.low,
          onChange: (on) => Message.SwitchedAlert({ alert: "low", on })
        }),
        s.toggle({
          label: "News from the bank",
          on: model.alerts.news,
          onChange: (on) => Message.SwitchedAlert({ alert: "news", on })
        })
      )
    ),
    s.stack(
      { gap: 3 },
      s.text("heading", "Devices signed in"),
      s.table({
        columns: [{ title: "Device" }, { title: "Where" }, { title: "Last used" }],
        rows: [
          ["This browser", "Zürich", "Now"],
          ["Phone", "Zürich", "Today, 08:14"],
          ["Tablet", "Lugano", "21 Nov 2026"]
        ]
      })
    )
  ]
})

export const display = (s: S, model: Model): Page => ({
  title: "Display",
  lead: "How the bank looks on this device.",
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
        }),
        s.toggle({ label: "Hide balances", on: model.hidden, onChange: (on) => Message.SwitchedHidden({ on }) }),
        s.text(
          "caption",
          "For when someone else can see your screen. Amounts are covered everywhere until you turn it off."
        )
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

const questions = [
  [
    "How long does a payment take?",
    "Between your own accounts, no time at all. To another Swiss bank, it is there by the next working morning. Abroad, allow up to three working days."
  ],
  [
    "What is the difference between freezing and blocking a card?",
    "A frozen card is switched off until you switch it on again. A blocked card is cancelled for good and replaced. Freeze a card you have mislaid; block one you know is lost or stolen."
  ],
  [
    "Is my money protected?",
    "Deposits are protected up to CHF 100,000 for each customer by the Swiss deposit insurance scheme."
  ],
  [
    "How do I close an account?",
    "Move what is in it to another account, then write to us from Messages. We close it within two working days."
  ]
] as const

export const help = (s: S, model: Model): Page => ({
  title: "Help",
  lead: "Answers, and people to ask.",
  body: [
    s.grid(
      {},
      s.col(
        { span: 7, gap: 3 },
        s.text("heading", "Common questions"),
        s.stack(
          { gap: 1, select: true },
          ...questions.map(([title, answer]) => s.disclosure({ title, name: "questions" }, s.text("body", answer)))
        )
      ),
      s.col(
        { span: 4, start: 9, gap: 4 },
        s.card(
          { tone: "ink", gap: 2 },
          s.text("label", s.icon("call"), " Lost a card?"),
          s.text("heading", "+41 44 555 01 00"),
          s.text("caption", "Day and night, every day of the year.")
        ),
        s.text("heading", "Messages"),
        model.messages === "unread" &&
          s.button({ icon: "mail", onClick: Message.RequestedMessages() }, "Open messages"),
        model.messages === "loading" && s.skeleton({ label: "Loading your messages", lines: 3 }),
        model.messages === "loaded" &&
          s.list(
            { marker: "none", ruled: true },
            s.text("body", s.em("strong", "Your statement for November is ready"), s.br, s.em("muted", "1 Dec 2026")),
            s.text("body", s.em("strong", "New: goals in Savings"), s.br, s.em("muted", "12 Nov 2026"))
          ),
        s.text(
          "caption",
          "More at ",
          s.link({ href: "https://example.ch/help", external: true }, "the help centre"),
          "."
        )
      )
    )
  ]
})

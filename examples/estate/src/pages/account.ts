import { Message, type Model, type Page, type S } from "../model.ts"

export const alerts = (s: S, model: Model): Page => ({
  title: "Alerts",
  lead: "What we tell you, and nothing else.",
  body: [
    s.grid(
      {},
      s.col(
        { span: 6, gap: 4 },
        s.toggle({
          label: "New homes that match my search",
          on: model.alerts.matches,
          onChange: (on) => Message.SwitchedAlert({ alert: "matches", on })
        }),
        s.toggle({
          label: "A saved home changes its price",
          on: model.alerts.prices,
          onChange: (on) => Message.SwitchedAlert({ alert: "prices", on })
        }),
        s.toggle({
          label: "An agent confirms or moves a viewing",
          on: model.alerts.viewings,
          onChange: (on) => Message.SwitchedAlert({ alert: "viewings", on })
        }),
        s.toggle({
          label: "News from Ufer",
          on: model.alerts.news,
          onChange: (on) => Message.SwitchedAlert({ alert: "news", on })
        })
      ),
      s.col(
        { span: 4, start: 8 },
        s.notice(
          { title: "This is a demo" },
          s.text(
            "body",
            "There is no agency behind it. The homes are made up, and nothing you send here reaches anyone."
          )
        )
      )
    )
  ]
})

export const display = (s: S, model: Model): Page => ({
  title: "Display",
  lead: "How the app looks on this device.",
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

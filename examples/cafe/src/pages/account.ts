import { Message, type Model, type Page, type S } from "../model.ts"

export const details = (s: S, model: Model): Page => ({
  title: "Your details",
  lead: "Who the order is for, and what we tell you.",
  body: [
    s.grid(
      {},
      s.col(
        { span: 6, gap: 8 },
        s.form(
          { onSubmit: Message.SubmittedProfile(), gap: 4 },
          s.field({
            name: "name",
            label: "Name",
            value: model.profile.name,
            onInput: (value) => Message.TypedProfile({ field: "name", value }),
            autoComplete: "name",
            error: model.profileErrors.name
          }),
          s.field({
            name: "phone",
            label: "Phone",
            type: "tel",
            value: model.profile.phone,
            onInput: (value) => Message.TypedProfile({ field: "phone", value }),
            autoComplete: "tel",
            hint: "Only for a call if something on your order has run out.",
            error: model.profileErrors.phone
          }),
          s.row({}, s.button({ type: "submit", icon: "save" }, "Save"))
        ),
        s.stack(
          { gap: 4 },
          s.text("heading", "Tell me"),
          s.toggle({
            label: "When my order is ready",
            on: model.alerts.ready,
            onChange: (on) => Message.SwitchedAlert({ alert: "ready", on })
          }),
          s.toggle({
            label: "About new codes and the coffee of the month",
            on: model.alerts.offers,
            onChange: (on) => Message.SwitchedAlert({ alert: "offers", on })
          })
        )
      ),
      s.col(
        { span: 4, start: 8 },
        s.notice(
          { title: "This is a demo" },
          s.text(
            "body",
            "There is no café behind it. Nothing is made, nothing is paid, and an order moves along by itself after a few seconds."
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

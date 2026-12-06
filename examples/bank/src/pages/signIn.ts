import { type Block, Message, type Model, type S } from "../model.ts"

/** The door. Nothing of the bank is shown until someone is through it. */
export const signIn = (s: S, model: Model): ReadonlyArray<Block> => [
  s.section(
    { as: "header", tone: "accent", pad: 8, gap: 4 },
    s.text("label", s.icon("account-balance"), " Quartier Bank"),
    s.text("display", "Sign in"),
    s.text("lead", "Your accounts, payments and cards, in one place.")
  ),
  s.section(
    { as: "main", pad: 8, gap: 6 },
    s.grid(
      {},
      s.col(
        { span: 5, gap: 6 },
        s.form(
          { onSubmit: Message.SubmittedSignIn(), gap: 4 },
          s.field({
            name: "customer",
            label: "Customer number",
            value: model.customer,
            onInput: (value) => Message.TypedSignIn({ field: "customer", value }),
            inputMode: "numeric",
            autoComplete: "username",
            autoFocus: true,
            placeholder: "For example 204 117 93"
          }),
          s.field({
            name: "pin",
            label: "PIN",
            type: "password",
            value: model.pin,
            onInput: (value) => Message.TypedSignIn({ field: "pin", value }),
            inputMode: "numeric",
            autoComplete: "current-password",
            hint: "Six digits.",
            error: model.signInError
          }),
          s.button({ type: "submit", icon: "lock" }, "Sign in")
        )
      ),
      s.col(
        { span: 5, start: 7, gap: 4 },
        s.notice(
          { title: "This is a demo" },
          s.text(
            "body",
            "There is no bank behind it. Any customer number and any six digits will sign you in, and nothing you do here moves real money."
          )
        ),
        s.text("caption", "Quartier Bank never asks for your PIN by phone or by email.")
      )
    )
  )
]

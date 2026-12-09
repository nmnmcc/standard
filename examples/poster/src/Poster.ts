import { Standard } from "@nmnmcc/standard"
import { Schema } from "effect"
import { Component, Head, UiSchema } from "effect/ui"

/** The themes the poster can be in. A theme is one colour, as a hex code: any colour at all. */
const themes = [
  { name: "Red", code: "#e02421" },
  { name: "Blue", code: "#236af5" },
  { name: "Moss", code: "#5a7d2a" },
  { name: "Plum", code: "#7b2d5b" }
] as const

const PosterMessage = UiSchema.TaggedEnum({
  ChoseTheme: { theme: Standard.Hex },
  UpdatedEmail: { email: Schema.String },
  SubmittedOrder: {}
})

// The logic is plain Effect UI: Schemas, `init`, `update`.
const PosterLogic = Component.define({
  name: "Poster",
  model: Schema.Struct({
    theme: Standard.Hex,
    email: Schema.String,
    error: Schema.NullOr(Schema.String),
    orders: Schema.Number
  }),
  message: PosterMessage
}).logic({
  init: () => ({ theme: "#e02421", email: "", error: null, orders: 0 }),
  update: {
    ChoseTheme: ($, { theme }) => $.evolve({ theme }),
    UpdatedEmail: ($, { email }) => $.evolve({ email, error: null }),
    SubmittedOrder: ($) =>
      $.model.email.includes("@")
        ? $.evolve({ orders: (n) => n + 1, email: "", error: null })
        : $.evolve({ error: "Enter an address with an @" })
  },
  head: () => [Head.title("Standard — Swiss Style by construction")]
})

const principles = [
  ["Grid", "Twelve columns. Content sits on them, and never between."],
  ["Type", "One grotesque family, two weights, a fixed scale."],
  ["Alignment", "Flush left, ragged right. Nothing is centred."],
  ["Colour", "Flat, and there to mean something."],
  ["Ornament", "None. No rounded corners, no shadows."]
] as const

// The view is not: `s` is all it gets.
export const Poster = Standard.component(
  PosterLogic,
  (s, model) =>
    s.page(
      {},
      s.section(
        { as: "header", pad: 8, gap: 12 },
        s.grid(
          {},
          s.col({ span: 3 }, s.text("label", "@nmnmcc/standard")),
          s.col({ span: 3 }, s.text("label", "effect/ui 4")),
          s.col({ span: 3, start: 10 }, s.text("label", "No. 02"))
        ),
        s.text("display", "Die neue", s.br, "Ordnung"),
        s.grid(
          { align: "end" },
          s.col(
            { span: 5, start: 4 },
            s.text(
              "lead",
              "A page built here follows the International Typographic Style: the builders have no other values to give."
            )
          ),
          s.col({ span: 2, start: 11 }, s.text("caption", "Zürich", s.br, "Basel", s.br, "1958 – today"))
        )
      ),
      s.section(
        { as: "main", gap: 8 },
        s.grid(
          {},
          s.col({ span: 3 }, s.text("label", "01"), s.text("title", "Rules")),
          s.col(
            { span: 9 },
            s.text(
              "lead",
              "Five rules. The tokens are the only vocabulary, and the stylesheet is the only place they mean anything."
            ),
            // A grid in a column continues the twelve columns of the grid above it.
            s.grid(
              {},
              s.col(
                { span: 5 },
                s.list(
                  { marker: "number", ruled: true },
                  ...principles.map(([name, rule]) =>
                    s.stack({ gap: 0 }, s.text("body", s.em("strong", name)), s.text("body", rule))
                  )
                )
              ),
              s.col(
                { span: 3, start: 7 },
                s.image({
                  src: "https://picsum.photos/seed/standard/600/900?grayscale",
                  alt: "A photograph, cropped two to three",
                  ratio: "2/3"
                }),
                s.text("caption", "Fig. 1 — Objective photography")
              )
            )
          )
        ),
        s.rule({ weight: "bold" }),
        s.grid(
          {},
          s.col({ span: 3 }, s.text("label", "02"), s.text("title", "Scale")),
          s.col(
            { span: 9 },
            s.table({
              columns: [
                { title: "Role" },
                { title: "Element" },
                { title: "Size", numeric: true },
                { title: "Leading", numeric: true }
              ],
              rows: [
                ["Display", "h1", "48 – 160 px", "0.92"],
                ["Title", "h2", "32 – 64 px", "1"],
                ["Heading", "h3", "24 px", "32 px"],
                ["Lead", "p", "20 px", "32 px"],
                ["Body", "p", "16 px", "24 px"],
                ["Caption", "p", "14 px", "24 px"]
              ]
            })
          )
        ),
        s.rule(),
        s.grid(
          {},
          s.col({ span: 3 }, s.text("label", "03"), s.text("title", "Order")),
          s.col(
            { span: 5 },
            s.form(
              { onSubmit: PosterMessage.SubmittedOrder(), gap: 4 },
              s.field({
                name: "email",
                label: "Address",
                type: "email",
                value: model.email,
                placeholder: "josef@example.ch",
                error: model.error,
                onInput: (email) => PosterMessage.UpdatedEmail({ email })
              }),
              s.stack(
                { gap: 1 },
                s.text("label", "Theme"),
                s.row(
                  {},
                  ...themes.map((theme) =>
                    s.button(
                      {
                        kind: "secondary",
                        disabled: theme.code === model.theme,
                        onClick: PosterMessage.ChoseTheme({ theme: theme.code })
                      },
                      theme.name
                    )
                  )
                )
              ),
              s.button({ type: "submit" }, "Order the poster")
            )
          ),
          s.col(
            { span: 3, start: 10 },
            s.text("label", "Orders"),
            s.text("display", String(model.orders).padStart(2, "0")),
            s.text("caption", "Counted in the Model, drawn on the grid.")
          )
        )
      ),
      s.section(
        { as: "footer", tone: "ink" },
        s.grid(
          {},
          s.col(
            { span: 6 },
            s.text("heading", "Standard"),
            s.text("caption", "Swiss Style on effect/ui, by construction.")
          ),
          s.col(
            { span: 3, start: 10 },
            s.text("body", s.link({ href: "https://effect.website", external: true }, "effect.website"))
          )
        )
      )
    ),
  // The theme is a stylesheet in the head, and changes with the model.
  { head: ($) => [Standard.theme($.model.theme)] }
)

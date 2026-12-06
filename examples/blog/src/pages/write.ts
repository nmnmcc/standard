import * as Data from "../data.ts"
import { minutes, parts, words } from "../markup.ts"
import { begun, Message, type Model, type Page, type S } from "../model.ts"
import { article } from "./shared.ts"

/** The marks an article is written with, each beside what it makes. */
const marks: ReadonlyArray<readonly [string, string]> = [
  ["## A heading", "A heading"],
  ["*strong*", "Strong words"],
  ["`code`", "A run of code"],
  ["[words](https://…)", "A link"],
  ["> Words", "A quotation"],
  ["-- Who | Where", "Who said it, under a quotation"],
  ["- An item", "A list"],
  ["1. An item", "A numbered list"],
  ["| A | B |", "A row of a table; the first is its head"],
  ["``` A label", "A listing of code, up to the next ```"],
  ["!grid red | What it shows | A caption", "A drawing"]
]

export const write = (s: S, model: Model): Page => {
  const { draft } = model
  const count = words(draft.source)
  const read = parts(draft.source)
  const busy = model.publishing
  return {
    title: "Write",
    lead: "An article for Raster, written as plain text with a few marks in it.",
    body: [
      s.tabs({
        name: "draft",
        label: "The draft",
        value: model.draftTab,
        onChange: (tab) => Message.ChoseDraftTab({ tab }),
        items: [
          { value: "write", label: "Write", icon: "edit" },
          { value: "preview", label: "Preview", icon: "visibility" }
        ]
      }),
      model.draftTab === "write"
        ? s.grid(
            { align: "start" },
            s.col(
              { span: 7 },
              s.form(
                { onSubmit: Message.SubmittedDraft(), gap: 4 },
                s.field({
                  name: "title",
                  label: "Title",
                  value: draft.title,
                  onInput: (value) => Message.TypedDraft({ field: "title", value }),
                  maxLength: 80,
                  error: model.draftErrors.title,
                  disabled: busy
                }),
                s.textarea({
                  name: "summary",
                  label: "What it is about",
                  value: draft.summary,
                  onInput: (value) => Message.TypedDraft({ field: "summary", value }),
                  rows: 2,
                  maxLength: 160,
                  hint: "One sentence. It is shown under the title in every list.",
                  error: model.draftErrors.summary,
                  disabled: busy
                }),
                s.grid(
                  {},
                  s.col(
                    { span: 3 },
                    s.select({
                      name: "topic",
                      label: "Topic",
                      value: draft.topic,
                      onChange: (topic) => Message.ChoseDraftTopic({ topic }),
                      options: Data.Topic.literals.map((id) => ({ value: id, label: Data.topics[id].label })),
                      disabled: busy
                    })
                  ),
                  s.col(
                    { span: 4 },
                    s.field({
                      name: "name",
                      label: "Signed",
                      value: model.name,
                      onInput: (value) => Message.TypedName({ value }),
                      autoComplete: "name",
                      disabled: busy
                    })
                  )
                ),
                s.textarea({
                  name: "source",
                  label: "The article",
                  value: draft.source,
                  onInput: (value) => Message.TypedDraft({ field: "source", value }),
                  rows: 16,
                  hint:
                    count === 0
                      ? "A blank line ends a paragraph."
                      : `${count} ${count === 1 ? "word" : "words"} · ${minutes(draft.source)} min read`,
                  error: model.draftErrors.source,
                  disabled: busy
                }),
                busy && s.progress({ label: "Publishing the article" }),
                s.row(
                  { gap: 2 },
                  s.button({ type: "submit", icon: "send", disabled: busy }, busy ? "Publishing" : "Publish"),
                  s.button(
                    {
                      kind: "secondary",
                      icon: "delete",
                      onClick: Message.AskedDiscard(),
                      disabled: busy || !begun(draft)
                    },
                    "Discard"
                  ),
                  !begun(draft) &&
                    s.button(
                      { kind: "secondary", icon: "description", onClick: Message.FilledDraft() },
                      "Start from an example"
                    )
                )
              )
            ),
            s.col(
              { span: 4, start: 9, gap: 3 },
              s.text("label", "The marks"),
              s.list(
                { marker: "none", ruled: true },
                ...marks.map(([mark, makes]) => s.text("body", s.code(mark), s.br, s.em("muted", makes)))
              ),
              s.text(
                "caption",
                "A drawing is one of grid, letters, circles, diagonal, clock, stripes, arrow or steps, in a colour of the palette."
              )
            )
          )
        : s.grid(
            { align: "start" },
            s.col(
              { span: 7, gap: 4 },
              read.length === 0 && draft.title.trim() === ""
                ? s.notice(
                    { title: "Nothing to show yet" },
                    s.text("body", "Write something, and it is set here as it will be read.")
                  )
                : s.stack(
                    { as: "article", gap: 4 },
                    s.text("title", draft.title.trim() === "" ? "No title yet" : draft.title.trim()),
                    draft.summary.trim() !== "" && s.text("lead", s.em("muted", draft.summary.trim())),
                    s.rule({}),
                    ...article(s, read)
                  )
            ),
            s.col(
              { span: 4, start: 9, gap: 3 },
              s.card(
                {
                  actions: [
                    {
                      primary: true,
                      label: busy ? "Publishing" : "Publish",
                      icon: "send",
                      disabled: busy,
                      onPress: Message.SubmittedDraft()
                    }
                  ]
                },
                s.facts(
                  { beside: true },
                  { name: "Topic", value: Data.topics[draft.topic].label },
                  { name: "Signed", value: model.name.trim() === "" ? "A reader" : model.name.trim() },
                  { name: "Words", value: String(count) },
                  { name: "Reading", value: `${minutes(draft.source)} min` }
                )
              ),
              busy && s.progress({ label: "Publishing the article" })
            )
          ),
      s.dialog(
        {
          open: model.discarding,
          alert: true,
          title: "Discard the draft?",
          close: { label: "Close", onPress: Message.KeptDraft() },
          actions: [
            { label: "Keep writing", onPress: Message.KeptDraft() },
            { primary: true, label: "Discard it", icon: "delete", onPress: Message.DiscardedDraft() }
          ]
        },
        s.text(
          "body",
          count === 0
            ? "What you have typed will be gone, and cannot be brought back."
            : `${count} ${count === 1 ? "word" : "words"} will be gone, and cannot be brought back.`
        )
      )
    ]
  }
}

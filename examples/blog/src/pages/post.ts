import { Array, Option, pipe } from "effect"
import * as Data from "../data.ts"
import { parts } from "../markup.ts"
import { all, authorOf, commentsOf, find, likes, Message, type Model, type Page, type S } from "../model.ts"
import { BlogRoute } from "../routes.ts"
import { article, hrefOf, reading, tile } from "./shared.ts"

export const post = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    find(model, id),
    Option.map((open): Page => {
      const posts = all(model)
      const at = posts.findIndex((entry) => entry.id === open.id)
      // The list runs from the newest: the one before this in time is the next in the list.
      const newer = Option.fromNullishOr(posts[at - 1])
      const older = Option.fromNullishOr(posts[at + 1])
      const by = authorOf(model, open.author)
      const topic = Data.topics[open.topic]
      const liked = model.liked.includes(open.id)
      const kept = model.saved.includes(open.id)
      const comments = commentsOf(model, open.id)
      const related = posts.filter((entry) => entry.topic === open.topic && entry.id !== open.id).slice(0, 3)
      const removing = Array.findFirst(model.comments, (comment) => comment.id === model.removing)
      return {
        title: open.title,
        lead: open.summary,
        trail: [
          { label: "Latest", href: BlogRoute.Latest.href() },
          { label: topic.label, href: BlogRoute.Topic.href({ params: { id: open.topic } }) }
        ],
        body: [
          s.grid(
            { align: "start" },
            // The text of an article can be selected and copied: it is there to be quoted.
            s.col({ span: 7 }, s.stack({ as: "article", gap: 4, select: true }, ...article(s, parts(open.source)))),
            s.col(
              { span: 4, start: 9, gap: 4, sticky: true },
              s.card(
                {
                  gap: 3,
                  // Two things to do with an article, the one most readers do last. Copying its address is rarer, and is in the card.
                  actions: [
                    {
                      label: kept ? "Saved" : "Save",
                      icon: kept ? "check" : "bookmark",
                      onPress: Message.ToggledSaved({ id: open.id, on: !kept })
                    },
                    {
                      primary: true,
                      label: liked ? "Liked" : "Like",
                      icon: liked ? "check" : "favorite",
                      onPress: Message.ToggledLiked({ id: open.id, on: !liked })
                    }
                  ]
                },
                s.text(
                  "body",
                  s.avatar({ name: by.name }),
                  " ",
                  open.author === Data.you
                    ? s.em("strong", by.name)
                    : s.link({ href: BlogRoute.Author.href({ params: { id: by.id } }) }, by.name)
                ),
                s.facts(
                  { beside: true },
                  { name: "Published", value: Data.day(open.date) },
                  { name: "Reading", value: reading(open) },
                  {
                    name: "Topic",
                    value: s.link({ href: BlogRoute.Topic.href({ params: { id: open.topic } }) }, topic.label)
                  },
                  { name: "Liked by", value: String(likes(model, open)) },
                  { name: "Comments", value: String(comments.length) }
                ),
                s.row(
                  {},
                  s.button(
                    {
                      kind: "secondary",
                      icon: "link",
                      onClick: Message.CopiedText({ what: "address", text: `https://raster.example/${hrefOf(open)}` })
                    },
                    "Copy the address"
                  )
                )
              )
            )
          ),
          s.pager({
            label: "More articles",
            ...Option.match(older, {
              onNone: () => ({}),
              onSome: (entry) => ({ previous: { label: "Older", title: entry.title, href: hrefOf(entry) } })
            }),
            ...Option.match(newer, {
              onNone: () => ({}),
              onSome: (entry) => ({ next: { label: "Newer", title: entry.title, href: hrefOf(entry) } })
            })
          }),
          s.grid(
            { align: "start" },
            s.col(
              { span: 7, gap: 4 },
              s.row(
                { gap: 4, align: "baseline" },
                s.text(
                  "heading",
                  comments.length === 0
                    ? "Comments"
                    : `${comments.length} ${comments.length === 1 ? "comment" : "comments"}`
                ),
                comments.length > 1 &&
                  s.choice({
                    name: "order",
                    label: "Order of the comments",
                    value: model.order,
                    onChange: (order) => Message.ChoseOrder({ order }),
                    items: [
                      { value: "oldest", label: "Oldest first" },
                      { value: "newest", label: "Newest first" }
                    ]
                  })
              ),
              comments.length === 0
                ? s.text("body", s.em("muted", "Nobody has written anything yet. Be the first."))
                : s.list(
                    { marker: "none", ruled: true },
                    ...comments.map((comment) =>
                      s.item(
                        {
                          actions: comment.mine
                            ? [{ label: "Remove", icon: "delete", onPress: Message.AskedRemove({ id: comment.id }) }]
                            : []
                        },
                        s.text(
                          "body",
                          s.avatar({ name: comment.name }),
                          " ",
                          s.em("strong", comment.name),
                          s.em("muted", ` · ${Data.short(comment.date)}`),
                          comment.mine && " ",
                          comment.mine && s.tag({ colour: topic.colour }, "You")
                        ),
                        s.text("body", comment.text)
                      )
                    )
                  ),
              s.form(
                { onSubmit: Message.SubmittedComment({ post: open.id }), gap: 3 },
                s.text("label", "Write a comment"),
                s.field({
                  name: "name",
                  label: "Your name",
                  value: model.name,
                  onInput: (value) => Message.TypedName({ value }),
                  autoComplete: "name",
                  error: model.commentErrors.name,
                  disabled: model.commenting
                }),
                s.textarea({
                  name: "comment",
                  label: "Comment",
                  value: model.comment,
                  onInput: (value) => Message.TypedComment({ value }),
                  rows: 4,
                  maxLength: 500,
                  hint: "Plain text. Be kind, and stay on the article.",
                  error: model.commentErrors.text,
                  disabled: model.commenting
                }),
                model.commenting && s.progress({ label: "Sending the comment" }),
                s.row(
                  {},
                  s.button(
                    { type: "submit", icon: "send", disabled: model.commenting },
                    model.commenting ? "Sending" : "Send the comment"
                  )
                )
              )
            ),
            related.length > 0 &&
              s.col(
                { span: 4, start: 9, gap: 3 },
                s.text("heading", `More on ${topic.label.toLowerCase()}`),
                ...related.map((entry) => tile(s, model, entry))
              )
          ),
          s.dialog(
            {
              open: model.removing !== null,
              alert: true,
              title: "Remove your comment?",
              close: { label: "Close", onPress: Message.KeptComment() },
              actions: [
                { label: "Keep it", onPress: Message.KeptComment() },
                { primary: true, label: "Remove it", icon: "delete", onPress: Message.RemovedComment() }
              ]
            },
            s.quote({}, Option.match(removing, { onNone: () => "", onSome: (comment) => comment.text })),
            s.text("body", "It cannot be brought back.")
          )
        ]
      }
    })
  )

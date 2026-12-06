import { Array, Option, pipe } from "effect"
import { minutes } from "../markup.ts"
import { find, Message, type Model, type Page, type S } from "../model.ts"
import { BlogRoute } from "../routes.ts"
import { rows } from "./shared.ts"

export const saved = (s: S, model: Model): Page => {
  // In the order they were saved, the last one first.
  const posts = pipe(
    model.saved,
    Array.flatMap((id) => Array.fromOption(find(model, id))),
    Array.reverse
  )
  const unread = posts.filter((post) => !model.read.includes(post.id))
  const left = unread.reduce((sum, post) => sum + minutes(post.source), 0)
  return {
    title: "Reading list",
    lead:
      posts.length === 0
        ? "Nothing on it."
        : unread.length === 0
          ? "You have read everything on it."
          : `${unread.length} to read: about ${left} ${left === 1 ? "minute" : "minutes"}.`,
    body: [
      posts.length === 0
        ? s.grid(
            {},
            s.col(
              { span: 7 },
              s.notice(
                { title: "Your reading list is empty", icon: "bookmark" },
                s.text("body", "Press “Save” on an article, and it waits here until you have time for it."),
                s.text("body", s.link({ href: BlogRoute.Latest.href() }, "See the latest articles"))
              )
            )
          )
        : s.stack(
            { gap: 4 },
            rows(s, model, posts),
            posts.length > unread.length &&
              s.row(
                {},
                s.button(
                  { kind: "secondary", icon: "check", onClick: Message.ClearedRead() },
                  "Take off what I have read"
                )
              )
          ),
      pipe(
        Option.fromNullishOr(unread[0]),
        Option.map((next) => s.text("caption", `Next up: ${next.title}.`)),
        Option.getOrNull
      )
    ]
  }
}

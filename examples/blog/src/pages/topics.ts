import { Option, pipe } from "effect"
import * as Data from "../data.ts"
import { all, type Model, type Page, type S } from "../model.ts"
import { BlogRoute } from "../routes.ts"
import { rows } from "./shared.ts"

export const topics = (s: S, model: Model): Page => {
  const posts = all(model)
  return {
    title: "Topics",
    lead: "Five things this journal keeps coming back to.",
    body: [
      s.grid(
        {},
        ...Data.Topic.literals.map((id) => {
          const count = posts.filter((post) => post.topic === id).length
          return s.col(
            { span: 4, fill: true },
            s.tile({
              colour: Data.topics[id].colour,
              icon: Data.topics[id].icon,
              value: String(count),
              label: Data.topics[id].label,
              note: Data.topics[id].about,
              href: BlogRoute.Topic.href({ params: { id } })
            })
          )
        })
      )
    ]
  }
}

export const topic = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    Data.topic(id),
    Option.map((known): Page => {
      const posts = all(model).filter((post) => post.topic === known)
      const others = Data.Topic.literals.filter((other) => other !== known)
      return {
        title: Data.topics[known].label,
        lead: Data.topics[known].about,
        trail: [{ label: "Topics", href: BlogRoute.Topics.href() }],
        body: [
          s.stack(
            { gap: 3 },
            s.text("heading", `${posts.length} ${posts.length === 1 ? "article" : "articles"}`),
            rows(s, model, posts)
          ),
          s.stack(
            { gap: 2 },
            s.text("label", "Other topics"),
            s.text(
              "body",
              ...others.flatMap((other, index) => [
                index > 0 && " · ",
                s.link({ href: BlogRoute.Topic.href({ params: { id: other } }) }, Data.topics[other].label)
              ])
            )
          )
        ]
      }
    })
  )

import { Option, pipe } from "effect"
import * as Data from "../data.ts"
import { all, likes, type Model, type Page, type S } from "../model.ts"
import { BlogRoute } from "../routes.ts"
import { rows } from "./shared.ts"

export const authors = (s: S, model: Model): Page => {
  const posts = all(model)
  return {
    title: "Authors",
    lead: "Raster is written by three people in three cities, and now and then by a reader.",
    body: [
      s.grid(
        {},
        ...Data.authors.map((by) => {
          const count = posts.filter((post) => post.author === by.id).length
          return s.col(
            { span: 4, fill: true },
            s.card(
              { gap: 3 },
              s.text("heading", s.avatar({ name: by.name }), " ", by.name),
              s.text("label", `${by.role} · ${by.city}`),
              s.text("body", by.about),
              s.text(
                "body",
                s.link(
                  { href: BlogRoute.Author.href({ params: { id: by.id } }) },
                  `${count} ${count === 1 ? "article" : "articles"}`
                )
              )
            )
          )
        })
      ),
      s.grid(
        {},
        s.col(
          { span: 7 },
          s.notice(
            { title: "Write for Raster", icon: "edit-note" },
            s.text(
              "body",
              "Readers write here too. An article needs a title, a sentence that says what it is about, and at least thirty words."
            ),
            s.text("body", s.link({ href: BlogRoute.Write.href() }, "Start an article"))
          )
        )
      )
    ]
  }
}

export const author = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    Data.author(id),
    Option.map((by): Page => {
      const posts = all(model).filter((post) => post.author === by.id)
      return {
        title: by.name,
        lead: `${by.role}, in ${by.city}.`,
        trail: [{ label: "Authors", href: BlogRoute.Authors.href() }],
        body: [
          s.grid(
            { align: "start" },
            s.col({ span: 7, gap: 3 }, s.text("lead", by.about)),
            s.col(
              { span: 4, start: 9 },
              s.card(
                {},
                s.facts(
                  { beside: true },
                  { name: "Articles", value: String(posts.length) },
                  { name: "Liked", value: `${posts.reduce((sum, post) => sum + likes(model, post), 0)} times` },
                  {
                    name: "Writes on",
                    value: [...new Set(posts.map((post) => Data.topics[post.topic].label))].join(", ")
                  },
                  { name: "First article", value: Data.day(posts.at(-1)?.date ?? Data.today) }
                )
              )
            )
          ),
          s.stack({ gap: 3 }, s.text("heading", "Articles"), rows(s, model, posts))
        ]
      }
    })
  )

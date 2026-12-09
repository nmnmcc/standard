import { Array, Option, pipe } from "effect"
import * as Data from "../data.ts"
import { all, authorOf, type Model, type Page, type S } from "../model.ts"
import { BlogRoute } from "../routes.ts"
import { hrefOf, pictureOf, reading, tile } from "./shared.ts"

export const latest = (s: S, model: Model): Page => {
  const posts = all(model)
  const rest = posts.slice(1, 7)
  return {
    title: "Raster",
    lead: "A journal about type, grids, colour and signs. A new article most weeks.",
    body: [
      pipe(
        Array.head(posts),
        Option.map((first) =>
          s.grid(
            { align: "start" },
            s.col({ span: 7 }, s.image({ ...pictureOf(first), ratio: "16/9", sample: "visible" })),
            s.col(
              { span: 5, gap: 3 },
              s.text("label", `Latest · ${Data.day(first.date)}`),
              s.text("title", s.link({ href: hrefOf(first) }, first.title)),
              s.text("lead", first.summary),
              s.text(
                "body",
                s.avatar({ name: authorOf(model, first.author).name }),
                " ",
                s.em("strong", authorOf(model, first.author).name),
                s.em("muted", ` · ${reading(first)}`)
              ),
              s.text(
                "body",
                s.tag(
                  { colour: Data.topics[first.topic].colour, icon: Data.topics[first.topic].icon },
                  Data.topics[first.topic].label
                ),
                model.read.includes(first.id) && " ",
                model.read.includes(first.id) && s.tag({ icon: "check" }, "Read")
              )
            )
          )
        ),
        Option.getOrNull
      ),
      s.stack(
        { gap: 3 },
        s.text("heading", "Before that"),
        s.grid({}, ...rest.map((post) => s.col({ span: 4, fill: true }, tile(s, model, post)))),
        s.text("body", s.link({ href: BlogRoute.Archive.href() }, `All ${posts.length} articles are in the archive`))
      ),
      s.stack(
        { gap: 3 },
        s.text("heading", "By topic"),
        s.grid(
          {},
          ...Data.Topic.literals.map((id) =>
            s.col(
              { span: 3, fill: true },
              s.tile({
                colour: Data.topics[id].colour,
                icon: Data.topics[id].icon,
                value: String(posts.filter((post) => post.topic === id).length),
                label: Data.topics[id].label,
                href: BlogRoute.Topic.href({ params: { id } })
              })
            )
          ),
          s.col(
            { span: 3, fill: true },
            s.tile({
              tone: "ink",
              icon: "mail",
              label: model.subscribed === null ? "Get the letter" : "You get the letter",
              note: model.subscribed === null ? "The new articles, by post" : model.subscribed,
              href: BlogRoute.Newsletter.href()
            })
          )
        )
      )
    ]
  }
}

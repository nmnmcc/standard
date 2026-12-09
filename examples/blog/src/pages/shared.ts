import type { Standard } from "@nmnmcc/standard"
import * as Data from "../data.ts"
import { type Inline, minutes, type Part } from "../markup.ts"
import { authorOf, type Block, Message, type Model, type S } from "../model.ts"
import { drawn } from "../pictures.ts"
import { BlogRoute } from "../routes.ts"

export const hrefOf = (post: Data.Post): string => BlogRoute.Post.href({ params: { id: post.id } })

export const pictureOf = (post: Data.Post) => ({ src: drawn(post.shape, Data.topics[post.topic].colour), alt: "" })

export const reading = (post: Data.Post): string => `${minutes(post.source)} min read`

/** An article as a tile: its picture, its title, and a line about it. */
export const tile = (s: S, model: Model, post: Data.Post): Block =>
  s.tile({
    image: pictureOf(post),
    label: post.title,
    note: `${Data.topics[post.topic].label} · ${authorOf(model, post.author).name} · ${reading(post)}`,
    href: hrefOf(post)
  })

/** A link may lead to a page of this app, to the web, or to a mailbox. Anything else that was typed is not made into one. */
const safe = (href: string): boolean => /^(https?:\/\/|mailto:|#\/)/.test(href)

const inline = (s: S, pieces: ReadonlyArray<Inline>): ReadonlyArray<Standard.Child<"inline", Message>> =>
  pieces.map((piece) =>
    piece._tag === "Strong"
      ? s.em("strong", piece.text)
      : piece._tag === "Code"
        ? s.code(piece.text)
        : piece._tag === "Link" && safe(piece.href)
          ? s.link({ href: piece.href, external: piece.href.startsWith("http") }, piece.text)
          : piece.text
  )

/** The parts of an article, each set with the builder that is made for it. */
export const article = (s: S, parts: ReadonlyArray<Part>): ReadonlyArray<Block> =>
  parts.map((part, index): Block => {
    switch (part._tag) {
      case "Paragraph":
        // The first paragraph leads into the text, and is set a step larger.
        return s.text(index === 0 ? "lead" : "body", ...inline(s, part.text))
      case "Heading":
        return s.text("heading", part.text)
      case "Quote":
        return s.quote(
          {
            ...(part.by._tag === "Some" ? { by: part.by.value } : {}),
            ...(part.from._tag === "Some" ? { from: part.from.value } : {})
          },
          ...inline(s, part.text)
        )
      case "Listing":
        return s.listing({ label: part.label, select: true }, part.text)
      case "List":
        return s.list(
          { marker: part.numbered ? "number" : "dash" },
          ...part.items.map((item) => s.text("body", ...inline(s, item)))
        )
      case "Table":
        return s.table({
          columns: part.head.map((title) => ({
            title,
            numeric:
              part.rows.length > 0 && part.rows.every((row) => /^[\d.,]+$/.test(row[part.head.indexOf(title)] ?? ""))
          })),
          rows: part.rows
        })
      case "Figure":
        return s.image({
          src: drawn(part.shape, part.colour),
          alt: part.alt,
          ratio: "3/2",
          // A figure gives the page its colour while it fills enough of the window: the journal reads in the colour of what is being read.
          sample: "visible",
          ...(part.caption === "" ? {} : { caption: part.caption })
        })
    }
  })

/** Articles one under the other: what each is, who wrote it and when, and a button to keep it for later. */
export const rows = (s: S, model: Model, posts: ReadonlyArray<Data.Post>): Block =>
  s.list(
    { marker: "none", ruled: true },
    ...posts.map((post) => {
      const kept = model.saved.includes(post.id)
      return s.item(
        {
          actions: [
            {
              label: kept ? "Saved" : "Save",
              icon: kept ? "check" : "bookmark",
              onPress: Message.ToggledSaved({ id: post.id, on: !kept })
            }
          ]
        },
        s.grid(
          { align: "start" },
          s.col(
            { span: 8, gap: 0 },
            s.text("body", s.link({ href: hrefOf(post) }, post.title)),
            s.text("caption", post.summary)
          ),
          s.col(
            { span: 4, gap: 0 },
            s.text(
              "body",
              s.tag(
                { colour: Data.topics[post.topic].colour, icon: Data.topics[post.topic].icon },
                Data.topics[post.topic].label
              ),
              model.read.includes(post.id) && " ",
              model.read.includes(post.id) && s.tag({ icon: "check" }, "Read")
            ),
            s.text("caption", `${authorOf(model, post.author).name} · ${Data.short(post.date)} · ${reading(post)}`)
          )
        )
      )
    })
  )

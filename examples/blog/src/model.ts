import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Option, Order, pipe, Schema } from "effect"
import { UiSchema } from "effect/ui"
import * as Data from "./data.ts"
import type { Shape } from "./pictures.ts"
import { BlogRoute } from "./routes.ts"

export const Toast = Schema.Struct({ id: Schema.Number, text: Schema.String })

export const Sort = Schema.Literals(["newest", "oldest", "liked"])
export type Sort = typeof Sort.Type

export const Comment = Schema.Struct({
  id: Schema.Number,
  post: Schema.String,
  name: Schema.String,
  text: Schema.String,
  /** The day it was written, as `2026-12-02`. */
  date: Schema.String,
  /** You wrote it, so you may take it away again. */
  mine: Schema.Boolean
})
export type Comment = typeof Comment.Type

export const Draft = Schema.Struct({
  title: Schema.String,
  summary: Schema.String,
  topic: Data.Topic,
  source: Schema.String
})
export type Draft = typeof Draft.Type
export const DraftField = Schema.Literals(["title", "summary", "source"])

export const Often = Schema.Literals(["weekly", "monthly"])
export type Often = typeof Often.Type

export const Model = Schema.Struct({
  route: BlogRoute,
  pane: Schema.NullOr(Ui.Hold),
  /** How many pages of the app are behind this one in the tab's history. With none, there is nowhere of ours to go back to. */
  behind: Schema.Number,
  /** The page at each entry of the tab's history that has been seen, by the entry's index. The one before this entry is where back goes. */
  seen: Schema.Record(Schema.String, BlogRoute),
  group: Schema.NullOr(Schema.Number),
  scheme: Standard.Scheme,
  place: Ui.Place,

  /** Who reads here, and signs what is written here. */
  name: Schema.String,

  // The archive: what is looked for, and the page of what was found.
  search: Schema.String,
  /** A topic and a year everything shown has to be of, or empty for any. */
  topic: Schema.String,
  year: Schema.String,
  sort: Sort,
  page: Schema.Number,

  // The ids of articles: on the reading list, liked, and opened at least once.
  saved: Schema.Array(Schema.String),
  liked: Schema.Array(Schema.String),
  read: Schema.Array(Schema.String),

  comments: Schema.Array(Comment),
  comment: Schema.String,
  commentErrors: Schema.Struct({ name: Schema.NullOr(Schema.String), text: Schema.NullOr(Schema.String) }),
  commenting: Schema.Boolean,
  /** Comments are shown with the newest first, or the oldest. */
  order: Schema.Literals(["newest", "oldest"]),
  removing: Schema.NullOr(Schema.Number),

  // The article being written, and the ones that have come out.
  draft: Draft,
  draftErrors: Schema.Struct({
    title: Schema.NullOr(Schema.String),
    summary: Schema.NullOr(Schema.String),
    source: Schema.NullOr(Schema.String)
  }),
  draftTab: Schema.Literals(["write", "preview"]),
  publishing: Schema.Boolean,
  discarding: Schema.Boolean,
  written: Schema.Array(Data.Post),

  letter: Schema.Struct({ email: Schema.String, often: Often, topics: Schema.Array(Data.Topic) }),
  letterError: Schema.NullOr(Schema.String),
  subscribing: Schema.Boolean,
  /** The address the letter goes to, once it has been asked for. */
  subscribed: Schema.NullOr(Schema.String),

  serial: Schema.Number,
  toasts: Schema.Array(Toast),
  toasted: Schema.Number
})
export type Model = typeof Model.Type

export const Message = UiSchema.TaggedEnum({
  Navigated: { route: BlogRoute, at: Schema.Number },
  Placed: { behind: Schema.Number },
  WentBack: {},
  ToggledPane: { open: Schema.Boolean, as: Ui.Hold },
  ShowedGroup: { index: Schema.Number, as: Ui.Hold },
  LeftNavigator: { as: Ui.Hold },
  ChoseScheme: { scheme: Standard.Scheme },
  ChosePlace: { place: Ui.Place },

  TypedName: { value: Schema.String },

  TypedSearch: { value: Schema.String },
  ChoseFilter: { key: Schema.Literals(["topic", "year", "sort"]), value: Schema.String },
  ClearedFilters: {},
  ChosePage: { page: Schema.Number },

  ToggledSaved: { id: Schema.String, on: Schema.Boolean },
  ToggledLiked: { id: Schema.String, on: Schema.Boolean },
  /** Takes what has been read off the reading list. */
  ClearedRead: {},

  TypedComment: { value: Schema.String },
  ChoseOrder: { order: Schema.Literals(["newest", "oldest"]) },
  SubmittedComment: { post: Schema.String },
  CompletedSendComment: { post: Schema.String },
  AskedRemove: { id: Schema.Number },
  KeptComment: {},
  RemovedComment: {},

  TypedDraft: { field: DraftField, value: Schema.String },
  ChoseDraftTopic: { topic: Schema.String },
  ChoseDraftTab: { tab: Schema.Literals(["write", "preview"]) },
  FilledDraft: {},
  SubmittedDraft: {},
  CompletedPublish: {},
  AskedDiscard: {},
  KeptDraft: {},
  DiscardedDraft: {},

  TypedEmail: { value: Schema.String },
  ChoseOften: { often: Often },
  CheckedInterest: { topic: Data.Topic, on: Schema.Boolean },
  SubmittedLetter: {},
  CompletedSubscribe: {},
  Unsubscribed: {},

  CopiedText: { what: Schema.String, text: Schema.String },
  Toasted: { text: Schema.String },
  DismissedToast: { id: Schema.Number }
})
export type Message = typeof Message.Type

export type S = Ui.S<Message, { readonly route: BlogRoute }>
export type Block = Standard.Child<"block", Message>

/** What a page gives the frame it is shown in. */
export interface Page {
  readonly title: string
  readonly lead?: string
  /** The way here, when the page is under another. */
  readonly trail?: ReadonlyArray<{ readonly label: string; readonly href: string }>
  readonly body: ReadonlyArray<Block>
}

const newest = Order.flip(Order.mapInput(Order.String, (post: Data.Post) => post.date))

/** Every article there is, the newest first: what has been written here, and what came with the demo. */
export const all = (model: Pick<Model, "written">): ReadonlyArray<Data.Post> =>
  Array.sort([...model.written, ...Data.posts], newest)

export const find = (model: Pick<Model, "written">, id: string): Option.Option<Data.Post> =>
  Array.findFirst(all(model), (post) => post.id === id)

/** Who wrote something. An article written here is by you, under the name you gave. */
export const authorOf = (model: Pick<Model, "name">, id: string): Data.Author =>
  id === Data.you
    ? {
        id: Data.you,
        name: model.name.trim() === "" ? "A reader" : model.name.trim(),
        role: "Reader and guest writer",
        city: "",
        about: "You. What you publish from the page “Write” appears under this name."
      }
    : Option.getOrElse(Data.author(id), () => ({ id, name: "Raster", role: "", city: "", about: "" }))

export const likes = (model: Pick<Model, "liked">, post: Data.Post): number =>
  post.likes + (model.liked.includes(post.id) ? 1 : 0)

/** How many articles the archive shows on a page. */
export const perPage = 5

const sorts: Record<Sort, Order.Order<Data.Post>> = {
  newest,
  oldest: Order.flip(newest),
  liked: Order.flip(Order.mapInput(Order.Number, (post: Data.Post) => post.likes))
}

/** What the archive finds: every word that was typed has to be in the title, the summary or the text. */
export const found = (
  model: Pick<Model, "written" | "search" | "topic" | "year" | "sort" | "name">
): ReadonlyArray<Data.Post> => {
  const asked = model.search
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word !== "")
  return pipe(
    all(model),
    Array.filter((post) => {
      const text = `${post.title} ${post.summary} ${authorOf(model, post.author).name} ${post.source}`.toLowerCase()
      return (
        asked.every((word) => text.includes(word)) &&
        (model.topic === "" || post.topic === model.topic) &&
        (model.year === "" || Data.year(post.date) === model.year)
      )
    }),
    Array.sort(sorts[model.sort])
  )
}

/** The years there are articles from, the latest first. */
export const years = (model: Pick<Model, "written">): ReadonlyArray<string> =>
  pipe(
    all(model),
    Array.map((post) => Data.year(post.date)),
    Array.dedupe
  )

export const commentsOf = (model: Pick<Model, "comments" | "order">, post: string): ReadonlyArray<Comment> => {
  const theirs = model.comments.filter((comment) => comment.post === post)
  // They are kept in the order they were written.
  return model.order === "newest" ? Array.reverse(theirs) : theirs
}

/** The picture that stands for a topic, for an article that has none of its own. */
export const shapes: Record<Data.Topic, Shape> = {
  type: "letters",
  grids: "grid",
  colour: "circles",
  signs: "arrow",
  craft: "steps"
}

/** An address made from a title: `The grid is not a cage` is `the-grid-is-not-a-cage`. */
export const slug = (title: string): string =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")

export const emptyDraft: Draft = { title: "", summary: "", topic: "type", source: "" }

/** Whether anything has been typed into the draft. */
export const begun = (draft: Draft): boolean =>
  draft.title.trim() !== "" || draft.summary.trim() !== "" || draft.source.trim() !== ""

/** An example of everything the marks can do, to start from. */
export const sample: Draft = {
  title: "Numbers want their own figures",
  summary: "In a table, every digit should be as wide as every other. Most typefaces can do it, if you ask.",
  topic: "type",
  source: `A column of prices looks wrong, and it takes a while to see why: the digits are not under each other. A *1* is narrower than an *8*, so the columns drift.

## Tabular figures

Most typefaces carry a second set of digits, all of one width. In CSS it is one line:

\`\`\`Ask for them
font-variant-numeric: tabular-nums;
\`\`\`

!steps blue | Bars rising in even steps | Digits of one width stand in columns.

## Where to use them

- In tables, always.
- In anything that counts while you watch: a clock, a price, a progress.
- Not in running text, where the usual digits sit better between letters.

| Set | A 1 is | Use it for |
| Proportional | Narrow | Text |
| Tabular | As wide as an 8 | Tables |

> Align numbers on the right, and words on the left.
-- An old rule of the table

More about this in the [article on type scales](#/posts/a-scale-of-seven).`
}

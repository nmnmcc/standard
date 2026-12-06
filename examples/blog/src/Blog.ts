import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Effect, Option, pipe, Schema, Stream } from "effect"
import { Command, Component, Head, Router, Subscription } from "effect/ui"
import * as Data from "./data.ts"
import { words } from "./markup.ts"
import { all, begun, emptyDraft, find, Message, Model, type Page, type S, sample, shapes, slug } from "./model.ts"
import { author, authors } from "./pages/authors.ts"
import { latest } from "./pages/latest.ts"
import { archive } from "./pages/archive.ts"
import { post } from "./pages/post.ts"
import { saved } from "./pages/saved.ts"
import { display, newsletter } from "./pages/settings.ts"
import { topic, topics } from "./pages/topics.ts"
import { write } from "./pages/write.ts"
import { BlogRoute } from "./routes.ts"

const Navigation = Router.navigable(BlogRoute)

/**
 * Where the tab's history is, counted from the entry the app was opened
 * in: the Router numbers its entries from there. It says so at the start
 * as well, which matters after a reload in the middle of the history.
 */
const place = Subscription.make(
  "blog/place",
  Stream.unwrap(
    Effect.map(Router.Router, (router) =>
      router.changes.pipe(Stream.map((location) => Message.Placed({ behind: location.index })))
    )
  )
)

/**
 * Everywhere there is to go: the groups of the navigator and their places,
 * top to bottom. The canvas runs the same way. It is worked out when asked
 * for and not once at the start: an address is written with the router's
 * base, and the router sets that after this file is read.
 */
const groups = (
  model: Model
): ReadonlyArray<{
  readonly label: string
  readonly icon: Standard.Icon
  readonly colour: Standard.Colour
  readonly links: ReadonlyArray<{ readonly label: string; readonly icon: Standard.Icon; readonly href: string }>
}> => [
  {
    label: "Read",
    icon: "article",
    colour: "red",
    links: [
      { label: "Latest", icon: "article", href: BlogRoute.Latest.href() },
      { label: "Archive", icon: "inventory-2", href: BlogRoute.Archive.href() },
      { label: "Topics", icon: "sell", href: BlogRoute.Topics.href() }
    ]
  },
  {
    label: "Yours",
    icon: "bookmark",
    colour: "blue",
    links: [
      // How many are on it is said where you would go to see them.
      {
        label: model.saved.length === 0 ? "Reading list" : `Reading list · ${model.saved.length}`,
        icon: "bookmark",
        href: BlogRoute.Saved.href()
      },
      { label: "Write", icon: "edit-note", href: BlogRoute.Write.href() }
    ]
  },
  {
    label: "Raster",
    icon: "group",
    colour: "green",
    links: [
      { label: "Authors", icon: "group", href: BlogRoute.Authors.href() },
      { label: "The letter", icon: "mail", href: BlogRoute.Newsletter.href() }
    ]
  },
  {
    label: "Settings",
    icon: "settings",
    colour: "teal",
    links: [{ label: "Display", icon: "palette", href: BlogRoute.Display.href() }]
  }
]

/** The place in the navigator a route belongs to: an article to the latest, a topic to the topics, an author to the authors. */
const hrefOf = (route: BlogRoute): Option.Option<string> =>
  BlogRoute.match(route, {
    Latest: () => Option.some(BlogRoute.Latest.href()),
    Post: () => Option.some(BlogRoute.Latest.href()),
    Archive: () => Option.some(BlogRoute.Archive.href()),
    Topics: () => Option.some(BlogRoute.Topics.href()),
    Topic: () => Option.some(BlogRoute.Topics.href()),
    Authors: () => Option.some(BlogRoute.Authors.href()),
    Author: () => Option.some(BlogRoute.Authors.href()),
    Saved: () => Option.some(BlogRoute.Saved.href()),
    Write: () => Option.some(BlogRoute.Write.href()),
    Newsletter: () => Option.some(BlogRoute.Newsletter.href()),
    Display: () => Option.some(BlogRoute.Display.href()),
    NotFound: () => Option.none()
  })

/**
 * The canvas, drawn the way the navigator is: its groups along the line,
 * and the places of each from the top down. An article is a step along
 * from the latest, a topic from the topics and an author from the authors,
 * each in the order its list has it. The addresses are the ones people
 * expect, and say none of this, so it is said here: in `update`, because
 * the articles there are is the Model's to say.
 */
const canvasOf = (model: Model) =>
  Standard.canvas(BlogRoute, [
    [
      { at: "Latest", under: [...all(model).map((post) => BlogRoute.Post({ params: { id: post.id } })), "Post"] },
      "Archive",
      { at: "Topics", under: [...Data.Topic.literals.map((id) => BlogRoute.Topic({ params: { id } })), "Topic"] }
    ],
    ["Saved", "Write"],
    [
      {
        at: "Authors",
        under: [...Data.authors.map((author) => BlogRoute.Author({ params: { id: author.id } })), "Author"]
      },
      "Newsletter"
    ],
    ["Display"]
  ])

/** The way the window will move when back is pressed: to the page before this one in the tab's history, if it has been seen. */
const wayBack = (model: Model): ReadonlyArray<Standard.Travel> => {
  const before = model.seen[model.behind - 1]
  return before === undefined ? [] : canvasOf(model).travel(model.route, before)
}

const CopyText = Command.make("CopyText", { args: { what: Schema.String, text: Schema.String } }, ({ text, what }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(
    Effect.match({
      onFailure: () => Message.Toasted({ text: `Couldn’t copy the ${what}` }),
      onSuccess: () => Message.Toasted({ text: `Copied the ${what}` })
    })
  )
)

/** A toast confirms one thing and then leaves. */
const ExpireToast = Command.make("ExpireToast", { args: { id: Schema.Number } }, ({ id }) =>
  Effect.sleep("5 seconds").pipe(Effect.as(Message.DismissedToast({ id })))
)

// There is no server behind this demo, so each of these only takes a moment.
const SendComment = Command.make("SendComment", { args: { post: Schema.String } }, ({ post: id }) =>
  Effect.sleep("800 millis").pipe(Effect.as(Message.CompletedSendComment({ post: id })))
)
const Publish = Command.make("Publish", {}, () =>
  Effect.sleep("1200 millis").pipe(Effect.as(Message.CompletedPublish()))
)
const Subscribe = Command.make("Subscribe", {}, () =>
  Effect.sleep("1000 millis").pipe(Effect.as(Message.CompletedSubscribe()))
)

/** The Model with one more toast in it. The last three stay. */
const toasting = (model: Model, text: string) => ({
  toasted: model.toasted + 1,
  toasts: Array.takeRight([...model.toasts, { id: model.toasted, text }], 3)
})

const toggled = (ids: ReadonlyArray<string>, id: string, on: boolean): ReadonlyArray<string> =>
  on ? (ids.includes(id) ? ids : [...ids, id]) : ids.filter((other) => other !== id)

const noDraftErrors = { title: null, summary: null, source: null }

const BlogLogic = Component.define({
  name: "Blog",
  props: Schema.Struct({ route: BlogRoute }),
  model: Model,
  message: Message
}).logic({
  init: ($) => ({
    route: $.props.route,
    pane: null,
    behind: 0,
    seen: {},
    group: null,
    scheme: "auto",
    place: "side",
    name: "Noa Frei",
    search: "",
    topic: "",
    year: "",
    sort: "newest",
    page: 1,
    saved: ["the-clock-that-waits", "what-a-contrast-ratio-says"],
    liked: [],
    // An article opened straight from its address is read from the start.
    read:
      $.props.route._tag === "Post"
        ? ["what-a-contrast-ratio-says", $.props.route.params.id]
        : ["what-a-contrast-ratio-says"],
    comments: [
      {
        id: 1,
        post: "the-grid-is-not-a-cage",
        name: "Timo Keller",
        text: "“It is the floor” goes on the wall of our studio.",
        date: "2026-12-02",
        mine: false
      },
      {
        id: 2,
        post: "the-grid-is-not-a-cage",
        name: "Ines Roth",
        text: "The hardest part is the fourth point. Everyone on a team has a few pixels they want to move.",
        date: "2026-12-03",
        mine: false
      },
      {
        id: 3,
        post: "the-grid-is-not-a-cage",
        name: "Paul Meier",
        text: "Would you use the same twelve columns on a phone? I end up with four.",
        date: "2026-12-05",
        mine: false
      },
      {
        id: 4,
        post: "the-clock-that-waits",
        name: "Sofia Lang",
        text: "I have stood under that clock a thousand times and never noticed that it waits.",
        date: "2026-11-12",
        mine: false
      },
      {
        id: 5,
        post: "the-clock-that-waits",
        name: "Timo Keller",
        text: "The disc on the hand is the best detail. A sign made of another sign.",
        date: "2026-11-15",
        mine: false
      },
      {
        id: 6,
        post: "one-typeface-is-enough",
        name: "Ines Roth",
        text: "Sent this to a client who asked for “something more playful for the headings”.",
        date: "2026-11-25",
        mine: false
      },
      {
        id: 7,
        post: "what-a-contrast-ratio-says",
        name: "Paul Meier",
        text: "The part about stacked tints cost us a week last year. Measure what is on the screen.",
        date: "2026-07-04",
        mine: false
      }
    ],
    comment: "",
    commentErrors: { name: null, text: null },
    commenting: false,
    order: "oldest",
    removing: null,
    draft: emptyDraft,
    draftErrors: noDraftErrors,
    draftTab: "write",
    publishing: false,
    discarding: false,
    written: [],
    letter: { email: "", often: "monthly", topics: ["type", "grids"] },
    letterError: null,
    subscribing: false,
    subscribed: null,
    serial: 8,
    toasts: [],
    toasted: 0
  }),
  update: {
    Navigated: ($, { at, route }) => {
      const arrived = $.evolve({
        route,
        seen: { ...$.model.seen, [at]: route },
        group: null,
        removing: null,
        discarding: false,
        // What was being written under one article is not meant for another.
        ...(route._tag === "Post" && !($.model.route._tag === "Post" && $.model.route.params.id === route.params.id)
          ? {
              comment: "",
              commentErrors: { name: null, text: null },
              read: toggled($.model.read, route.params.id, true)
            }
          : {})
      })
      return $.model.pane !== null && $.model.pane !== "docked"
        ? // The navigator was in front of the page, and the page was turned away from it. The page turning back is the transition.
          arrived.evolve({ pane: null })
        : // The navigator stays, and the window moves over the canvas: down and up between places, along to a page under one and back.
          arrived.viewTransition(canvasOf($.model).travel($.model.route, route))
    },
    // The entry is this page's: the same page can be at more than one, and a reload starts with none of them seen.
    Placed: ($, { behind }) => $.evolve({ behind, seen: { ...$.model.seen, [behind]: $.model.route } }),
    // The route comes back through the subscription, as it does for the browser's own button.
    WentBack: ($) => $.run(Router.Back.make({}).pipe(Command.asNoop)),
    ToggledPane: ($, { as, open }) => $.evolve({ pane: open ? as : null }),
    ShowedGroup: ($, { as, index }) => $.evolve({ group: index, pane: (pane) => pane ?? as }),
    ChoseScheme: ($, { scheme }) => $.evolve({ scheme }),
    ChosePlace: ($, { place }) => $.evolve({ place, pane: null }),

    TypedName: ($, { value }) => $.evolve({ name: value, commentErrors: (errors) => ({ ...errors, name: null }) }),

    // A new search starts on its first page.
    TypedSearch: ($, { value }) => $.evolve({ search: value, page: 1 }),
    ChoseFilter: ($, { key, value }) =>
      key === "sort"
        ? Option.match(Schema.decodeUnknownOption(Model.fields.sort)(value), {
            onNone: () => $,
            onSome: (sort) => $.evolve({ sort, page: 1 })
          })
        : $.evolve({ [key]: value, page: 1 }),
    ClearedFilters: ($) => $.evolve({ search: "", topic: "", year: "", page: 1 }),
    ChosePage: ($, { page }) => $.evolve({ page }),

    ToggledSaved: ($, { id, on }) =>
      $.evolve({
        saved: (ids) => toggled(ids, id, on),
        ...toasting($.model, on ? "On your reading list" : "Off your reading list")
      }).run(ExpireToast.make({ id: $.model.toasted })),
    ToggledLiked: ($, { id, on }) => $.evolve({ liked: (ids) => toggled(ids, id, on) }),
    ClearedRead: ($) => $.evolve({ saved: (ids) => ids.filter((id) => !$.model.read.includes(id)) }),

    TypedComment: ($, { value }) =>
      $.evolve({ comment: value, commentErrors: (errors) => ({ ...errors, text: null }) }),
    ChoseOrder: ($, { order }) => $.evolve({ order }),
    SubmittedComment: ($, { post: id }) => {
      const errors = {
        name: $.model.name.trim() === "" ? "Enter a name to sign the comment with." : null,
        text: $.model.comment.trim().length < 2 ? "Write the comment first." : null
      }
      return $.model.commenting
        ? $
        : errors.name !== null || errors.text !== null
          ? $.evolve({ commentErrors: errors })
          : $.evolve({ commentErrors: errors, commenting: true }).run(SendComment.make({ post: id }))
    },
    CompletedSendComment: ($, { post: id }) =>
      $.evolve({
        commenting: false,
        comment: "",
        serial: (serial) => serial + 1,
        comments: (comments) => [
          ...comments,
          {
            id: $.model.serial,
            post: id,
            name: $.model.name.trim(),
            text: $.model.comment.trim(),
            date: Data.today,
            mine: true
          }
        ],
        ...toasting($.model, "Your comment is under the article")
      }).run(ExpireToast.make({ id: $.model.toasted })),
    AskedRemove: ($, { id }) => $.evolve({ removing: id }),
    KeptComment: ($) => $.evolve({ removing: null }),
    RemovedComment: ($) =>
      $.evolve({
        removing: null,
        comments: (comments) => comments.filter((comment) => !(comment.id === $.model.removing && comment.mine)),
        ...toasting($.model, "Your comment is gone")
      }).run(ExpireToast.make({ id: $.model.toasted })),

    TypedDraft: ($, { field, value }) =>
      $.evolve({
        draft: (draft) => ({ ...draft, [field]: value }),
        draftErrors: (errors) => ({ ...errors, [field]: null })
      }),
    ChoseDraftTopic: ($, { topic: id }) =>
      Option.match(Data.topic(id), {
        onNone: () => $,
        onSome: (chosen) => $.evolve({ draft: (draft) => ({ ...draft, topic: chosen }) })
      }),
    ChoseDraftTab: ($, { tab }) => $.evolve({ draftTab: tab }),
    FilledDraft: ($) => $.evolve({ draft: sample, draftErrors: noDraftErrors }),
    SubmittedDraft: ($) => {
      const { draft, publishing } = $.model
      const errors = {
        title:
          draft.title.trim() === ""
            ? "Give the article a title."
            : slug(draft.title) === ""
              ? "Use letters or numbers in the title: its address is made from them."
              : null,
        summary:
          draft.summary.trim() === ""
            ? "Say in a sentence what the article is about. It is shown in every list."
            : null,
        source: words(draft.source) < 30 ? `Write at least 30 words. There are ${words(draft.source)} so far.` : null
      }
      return publishing
        ? $
        : Object.values(errors).some((error) => error !== null)
          ? // The mistakes are beside the fields, so those are what is shown.
            $.evolve({ draftErrors: errors, draftTab: "write" })
          : $.evolve({ draftErrors: errors, publishing: true }).run(Publish.make({}))
    },
    CompletedPublish: ($) => {
      const { draft, written } = $.model
      const base = slug(draft.title)
      const taken = all($.model).filter((entry) => entry.id === base || entry.id.startsWith(`${base}-`)).length
      // Two articles with one title get two addresses.
      const id = taken === 0 ? base : `${base}-${taken + 1}`
      const out: Data.Post = {
        id,
        title: draft.title.trim(),
        summary: draft.summary.trim(),
        author: Data.you,
        topic: draft.topic,
        date: Data.today,
        likes: 0,
        shape: shapes[draft.topic],
        source: draft.source
      }
      return $.evolve({
        publishing: false,
        written: [out, ...written],
        draft: emptyDraft,
        draftTab: "write",
        ...toasting($.model, `“${out.title}” is out`)
      })
        .run(ExpireToast.make({ id: $.model.toasted }))
        .run(Navigation.Post.push({ params: { id } }).pipe(Command.asNoop))
    },
    AskedDiscard: ($) => (begun($.model.draft) ? $.evolve({ discarding: true }) : $),
    KeptDraft: ($) => $.evolve({ discarding: false }),
    DiscardedDraft: ($) =>
      $.evolve({ discarding: false, draft: emptyDraft, draftErrors: noDraftErrors, draftTab: "write" }),

    TypedEmail: ($, { value }) => $.evolve({ letter: (letter) => ({ ...letter, email: value }), letterError: null }),
    ChoseOften: ($, { often }) => $.evolve({ letter: (letter) => ({ ...letter, often }) }),
    CheckedInterest: ($, { on, topic: id }) =>
      $.evolve({
        letter: (letter) => ({
          ...letter,
          topics: on ? [...letter.topics, id] : letter.topics.filter((other) => other !== id)
        })
      }),
    SubmittedLetter: ($) => {
      const email = $.model.letter.email.trim()
      const error =
        email === ""
          ? "Enter the address the letter should go to."
          : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
            ? null
            : "Enter an address such as noa@example.com."
      return $.model.subscribing
        ? $
        : error !== null
          ? $.evolve({ letterError: error })
          : $.evolve({ subscribing: true }).run(Subscribe.make({}))
    },
    CompletedSubscribe: ($) =>
      $.evolve({
        subscribing: false,
        subscribed: $.model.letter.email.trim(),
        ...toasting($.model, "The letter is on its way to you")
      }).run(ExpireToast.make({ id: $.model.toasted })),
    Unsubscribed: ($) =>
      $.evolve({ subscribed: null, ...toasting($.model, "You get no more letters") }).run(
        ExpireToast.make({ id: $.model.toasted })
      ),

    CopiedText: ($, { text, what }) => $.run(CopyText.make({ text, what })),
    Toasted: ($, { text }) => $.evolve(toasting($.model, text)).run(ExpireToast.make({ id: $.model.toasted })),
    DismissedToast: ($, { id }) => $.evolve({ toasts: (toasts) => toasts.filter((toast) => toast.id !== id) })
  },
  subscriptions: ($) => [
    Router.subscription(BlogRoute, $.model.route, (route, location) =>
      Message.Navigated({ route, at: location.index })
    ),
    place
  ],
  // The tab is named after the article that is open in it.
  head: ($) => [
    Head.title(
      pipe(
        $.model.route._tag === "Post" ? find($.model, $.model.route.params.id) : Option.none(),
        Option.match({ onNone: () => "Raster", onSome: (open) => `${open.title} · Raster` })
      )
    )
  ]
})

const nowhere: Page = {
  title: "Nowhere",
  lead: "There is nothing at this address. Every page there is, is in the navigator.",
  body: []
}

const pageOf = (s: S, model: Model): Page =>
  BlogRoute.match(model.route, {
    Latest: () => latest(s, model),
    Post: ({ params }) => Option.getOrElse(post(s, model, params.id), () => nowhere),
    Archive: () => archive(s, model),
    Topics: () => topics(s, model),
    Topic: ({ params }) => Option.getOrElse(topic(s, model, params.id), () => nowhere),
    Authors: () => authors(s, model),
    Author: ({ params }) => Option.getOrElse(author(s, model, params.id), () => nowhere),
    Saved: () => saved(s, model),
    Write: () => write(s, model),
    Newsletter: () => newsletter(s, model),
    Display: () => display(s, model),
    NotFound: () => nowhere
  })

/*
 * A journal, in one frame: the navigator holds everywhere there is to go,
 * and beside it is the page, whose header is a block of its group's colour.
 * An article takes the colour of its topic instead.
 */
export const Blog = Ui.component(BlogLogic, (s, model) => {
  const sections = groups(model)
  const here = hrefOf(model.route)
  const at = pipe(
    Array.findFirstIndex(sections, (group) => group.links.some((link) => Option.contains(here, link.href))),
    Option.getOrElse(() => 0)
  )
  const page = pageOf(s, model)
  const accent = pipe(
    model.route._tag === "Post"
      ? Option.map(find(model, model.route.params.id), (open) => open.topic)
      : model.route._tag === "Topic"
        ? Data.topic(model.route.params.id)
        : Option.none(),
    Option.match({ onNone: () => sections[at]?.colour ?? "red", onSome: (id) => Data.topics[id].colour })
  )

  return s.page(
    { accent, scheme: model.scheme },
    s.navigator(
      {
        label: "Raster",
        brand: { name: "Raster", icon: "grid-view", colour: "red" },
        // Back goes to the page before this one, and its arrow points the way the window will move to it, if that was a page of the app.
        back: { label: "Back", onPress: Message.WentBack(), disabled: model.behind === 0, travel: wayBack(model) },
        shown: model.group ?? at,
        onShow: (index, as) => Message.ShowedGroup({ index, as }),
        place: model.place,
        open: model.pane !== null,
        toggle: { label: "Menu", onToggle: (open, as) => Message.ToggledPane({ open, as }) },
        groups: sections.map((group) => ({
          ...group,
          links: group.links.map((link) => ({ ...link, current: Option.contains(here, link.href) }))
        }))
      },
      s.stack(
        { gap: 0 },
        s.section(
          { as: "header", tone: "accent", pad: 6, gap: 3 },
          page.trail !== undefined && s.trail({ label: "You are here", steps: page.trail, here: page.title }),
          s.text("display", page.title),
          page.lead !== undefined && s.text("lead", page.lead)
        ),
        s.section({ as: "main", pad: 6, gap: 8 }, ...page.body)
      ),
      s.toasts(
        { label: "Notifications" },
        ...model.toasts.map((toast) =>
          s.notice({
            title: toast.text,
            icon: "check-circle",
            dismiss: { label: "Dismiss", onPress: Message.DismissedToast({ id: toast.id }) }
          })
        )
      )
    )
  )
})

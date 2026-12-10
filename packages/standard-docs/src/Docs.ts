import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Effect, Match, Option, pipe, Schema, Stream } from "effect"
import { Command, Component, Head, Router, Subscription } from "effect/ui"
import { demo, Group, Message, Model, type Page, type S } from "./model.ts"
import { components } from "./pages/components.ts"
import { language } from "./pages/language.ts"
import { reference } from "./pages/reference.ts"
import { DocsRoute } from "./routes.ts"

/** Every page, in the order the navigator lists them: group by group, top to bottom. */
const pages: ReadonlyArray<Page> = [...language, ...components, ...reference]

/** The colour of the reader's theme, given on the Colour page, if it is a hex code. While there is one, the whole site is in it, in place of the red. */
const ownColour = (model: Model): Option.Option<Standard.Hex> =>
  Schema.decodeUnknownOption(Standard.Hex)(model.texts["theme"])

/** Each group is a place of the navigator, with a pictogram before its name. */
const iconOf = (group: Group): Standard.Icon =>
  Match.value(group).pipe(
    Match.when("Introduction", () => "flag" as const),
    Match.when("Foundations", () => "grid-view" as const),
    Match.when("Components", () => "widgets" as const),
    Match.when("Reference", () => "menu-book" as const),
    Match.exhaustive
  )

const routeOf = (page: Page): DocsRoute =>
  page.slug === "" ? DocsRoute.Home() : DocsRoute.Doc({ params: { slug: page.slug } })

const href = (page: Page): string => DocsRoute.print(routeOf(page))

/** The group a place is for. */
const groupOf = (route: DocsRoute): Option.Option<Group> =>
  DocsRoute.match(route, {
    Home: () => Option.none(),
    Doc: () => Option.none(),
    Contents: ({ params }) => Array.findFirst(Group.literals, (label) => label.toLowerCase() === params.group),
    NotFound: () => Option.none()
  })

const indexOf = (route: DocsRoute): Option.Option<number> =>
  pipe(
    DocsRoute.match(route, {
      Home: () => Option.some(""),
      Doc: ({ params }) => Option.some(params.slug),
      Contents: () => Option.none(),
      NotFound: () => Option.none()
    }),
    Option.flatMap((slug) => Array.findFirstIndex(pages, (page) => page.slug === slug))
  )

/**
 * Where a route is in the order of the site: a page by its place among the
 * pages, and the list of a group just before the first page of the group.
 */
const placed = (route: DocsRoute): Option.Option<number> =>
  pipe(
    indexOf(route),
    Option.orElse(() =>
      pipe(
        groupOf(route),
        Option.flatMap((group) => Array.findFirstIndex(pages, (page) => page.group === group)),
        Option.map((first) => first - 0.5)
      )
    )
  )

/** The place of the navigator a route is at, or under: its group. */
const placeOfRoute = (route: DocsRoute): Option.Option<Group> =>
  pipe(
    groupOf(route),
    Option.orElse(() =>
      pipe(
        indexOf(route),
        Option.flatMap((index) => Array.get(pages, index)),
        Option.map((page) => page.group)
      )
    )
  )

/**
 * Where the tab's history is, counted from the entry the site was opened
 * in: the Router numbers its entries from there. It says so at the start
 * as well, which matters after a reload in the middle of the history.
 */
const place = Subscription.make(
  "docs/place",
  Stream.unwrap(
    Effect.map(Router.Router, (router) =>
      router.changes.pipe(Stream.map((location) => Message.Placed({ behind: location.index })))
    )
  )
)

const DocsLogic = Component.define({
  name: "Docs",
  props: Schema.Struct({ route: DocsRoute }),
  model: Model,
  message: Message
}).logic({
  init: ($) => ({
    route: $.props.route,
    behind: 0,
    seen: {},
    flags: {},
    texts: {},
    numbers: {},
    toasts: [],
    toasted: 0
  }),
  update: {
    // A page the history goes on to comes in at the side as this one goes out, and when it goes back they move the other way. The navigator stays as it is.
    Navigated: ($, { at, route }) =>
      $.evolve({ route, seen: { ...$.model.seen, [at]: route } }).viewTransition(
        // From one place of the navigator to another, the view does not move: the new one is there at once.
        // Between two pages under one place, it moves by their order. Anywhere else, by the history.
        pipe(
          Option.all([placeOfRoute($.model.route), placeOfRoute(route)]),
          Option.filter(([from, to]) => from !== to),
          Option.map((): ReadonlyArray<Standard.Travel> => []),
          Option.orElse(() =>
            pipe(
              Option.all([placed($.model.route), placed(route)]),
              Option.map(([from, to]) => Standard.travel(from, to)),
              Option.filter((way) => way.length > 0)
            )
          ),
          Option.getOrElse(() => Standard.travel($.model.behind, at))
        )
      ),
    // The entry is this page's: the same page can be at more than one, and a reload starts with none of them seen.
    Placed: ($, { behind }) => $.evolve({ behind, seen: { ...$.model.seen, [behind]: $.model.route } }),
    SetFlag: ($, { key, on }) => $.evolve({ flags: (flags) => ({ ...flags, [key]: on }) }),
    SetText: ($, { key, value }) => $.evolve({ texts: (texts) => ({ ...texts, [key]: value }) }),
    SetNumber: ($, { key, value }) => $.evolve({ numbers: (numbers) => ({ ...numbers, [key]: value }) }),
    Toasted: ($, { text }) =>
      $.evolve({
        toasted: (n) => n + 1,
        // The last three: a toast confirms one thing, and a pile of them confirms nothing.
        toasts: (toasts) => Array.takeRight([...toasts, { id: $.model.toasted, text }], 3)
      }),
    DismissedToast: ($, { id }) => $.evolve({ toasts: (toasts) => toasts.filter((toast) => toast.id !== id) })
  },
  subscriptions: ($) => [
    Router.subscription(DocsRoute, $.model.route, (route, location) =>
      Message.Navigated({ route, at: location.index })
    ),
    place
  ],
  head: () => [Head.title("Standard — a design language for interfaces")]
})

/*
 * The site is its own best example. The navigator has four places, one
 * for each group of pages, and one press goes to the first page of any of
 * them. The pages of the group you are in are under its place: in a wide
 * window, a column down the side of the page. A page has its own name in
 * large type. A change of page moves the page and leaves the navigator,
 * and the column, where they are. The list of a group, which the
 * navigator does not link to, is still at its address.
 */
const view = (s: S, model: Model) => {
  const at = indexOf(model.route)
  const page = Option.flatMap(at, (index) => Array.get(pages, index))
  const neighbour = (offset: number) => Option.flatMap(at, (index) => Array.get(pages, index + offset))
  // The group a list of pages is for, when the address is one.
  const group = groupOf(model.route)

  const nowhere = [
    s.section(
      { as: "header", pad: 8, gap: 2 },
      s.text("title", "Nowhere"),
      s.text("lead", "There is nothing at this address. Every page there is, is in the navigator.")
    )
  ]
  // A place of the navigator: the pages of its group. The navigator has said its name, so it starts with them.
  const contents = (label: Group) => [
    s.section(
      { as: "main", pad: 8, gap: 6 },
      s.grid(
        {},
        ...pages
          .filter((entry) => entry.group === label)
          .map((entry) =>
            s.col({ span: 4, fill: true }, s.tile({ label: entry.title, note: entry.summary, href: href(entry) }))
          )
      )
    )
  ]

  const body = Option.match(page, {
    onNone: () => Option.match(group, { onNone: () => nowhere, onSome: contents }),
    onSome: (entry) => [
      // Where you are: the name of the page, as a title: it says where you are, and does not take the page.
      s.section({ as: "header", pad: 8, gap: 2 }, s.text("title", entry.title), s.text("lead", entry.summary)),
      s.section(
        // The text here is meant to be quoted and copied: the one region of the site whose text can be selected.
        { as: "main", pad: 8, gap: 6, select: true },
        s.grid({}, s.col({ span: 10, gap: 6 }, ...entry.body(s, demo(model))))
      ),
      // Where you can go from here, by name: the page above and the page below.
      s.pager({
        label: "Previous and next page",
        axis: "vertical",
        ...pipe(
          neighbour(-1),
          Option.map((to) => ({ previous: { label: "Previous", title: to.title, href: href(to) } })),
          Option.getOrElse(() => ({}))
        ),
        ...pipe(
          neighbour(1),
          Option.map((to) => ({ next: { label: "Next", title: to.title, href: href(to) } })),
          Option.getOrElse(() => ({}))
        )
      })
    ]
  })

  return s.page(
    // The Colour page has a control for the scheme. Until it is used, the reader's system decides.
    {
      scheme: Option.getOrElse(
        Schema.decodeUnknownOption(Standard.Scheme)(model.texts["scheme"]),
        () => "auto" as const
      )
    },
    s.navigator(
      {
        label: "Contents",
        // The mark of the site: a square of the accent.
        brand: { name: "Standard" },
        // The Navigator page has a control for this, so each place can be tried.
        place: Option.getOrElse(
          Schema.decodeUnknownOption(Ui.Place)(model.texts["navigator-place"]),
          () => "top" as const
        ),
        // The pages of a group are under its place: a column down the side of the page, as a book has its chapters. The Navigator page has a control for this too.
        pages: Option.getOrElse(
          Schema.decodeUnknownOption(Ui.Pages)(model.texts["navigator-pages"]),
          () => "side" as const
        ),
        home: { label: "Home", href: DocsRoute.print(DocsRoute.Home()) },
        links: Group.literals.map((label) => ({
          label,
          icon: iconOf(label),
          links: pages
            .filter((entry) => entry.group === label)
            .map((entry) => ({ label: entry.title, href: href(entry), current: Option.contains(page, entry) }))
        })),
        more: { label: "Pages here", close: "Close" }
      },
      // On a change of page all of this moves, and the navigator stays.
      s.stack({ gap: 0 }, ...body),
      s.toasts(
        { label: "Notifications" },
        ...model.toasts.map((toast) =>
          s.notice({
            key: toast.id,
            title: toast.text,
            dismiss: { label: "Dismiss", onPress: Message.DismissedToast({ id: toast.id }) }
          })
        )
      )
    )
  )
}

export const Docs = Ui.component(DocsLogic, view, {
  // The reader's theme is a stylesheet in the head. Under a Content Security Policy that allows no inline style it needs the page's nonce,
  // and where there is none, as on this site of plain files, the page lets it in as a stylesheet made by script.
  head: ($) => Option.match(ownColour($.model), { onNone: () => [], onSome: (code) => [Standard.theme(code)] })
})

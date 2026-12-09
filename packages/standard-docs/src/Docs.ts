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

/** Each group has a colour. It is the colour of its name in the navigator when the group is shown, of its place there, and of the header of its pages. */
const colourOf = (group: Group): Standard.Colour =>
  Match.value(group).pipe(
    Match.when("Introduction", () => "red" as const),
    Match.when("Foundations", () => "blue" as const),
    Match.when("Components", () => "yellow" as const),
    Match.when("Reference", () => "green" as const),
    Match.exhaustive
  )

/** The reader's own colour, given on the Colour page, if it is a hex code. While there is one, the whole site is in it, in place of the colours of the groups. */
const ownColour = (model: Model): Option.Option<Standard.Hex> =>
  Schema.decodeUnknownOption(Standard.Hex)(model.texts["accent"])

/** And a pictogram, before its name in the navigator. */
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

const indexOf = (route: DocsRoute): Option.Option<number> =>
  pipe(
    DocsRoute.match(route, {
      Home: () => Option.some(""),
      Doc: ({ params }) => Option.some(params.slug),
      NotFound: () => Option.none()
    }),
    Option.flatMap((slug) => Array.findFirstIndex(pages, (page) => page.slug === slug))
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
    pane: null,
    behind: 0,
    seen: {},
    group: null,
    flags: {},
    texts: {},
    numbers: {},
    toasts: [],
    toasted: 0
  }),
  update: {
    // A page the history goes on to turns in over this one, and when it goes back this one turns out. A docked navigator stays as it is; one that was in front of the page closes in the same movement.
    Navigated: ($, { at, route }) =>
      $.evolve({
        route,
        seen: { ...$.model.seen, [at]: route },
        group: null,
        pane: (pane) => (pane === "docked" ? pane : null)
      }).viewTransition(Standard.turn($.model.behind, at)),
    // The entry is this page's: the same page can be at more than one, and a reload starts with none of them seen.
    Placed: ($, { behind }) => $.evolve({ behind, seen: { ...$.model.seen, [behind]: $.model.route } }),
    // The route comes back through the subscription, as it does for the browser's own button.
    WentBack: ($) => $.run(Router.Back.make({}).pipe(Command.asNoop)),
    ToggledPane: ($, { as, open }) => $.evolve({ pane: open ? as : null }),
    // Pressing a group opens the navigator: closed, it has no room to show the group's places.
    ShowedGroup: ($, { as, index }) => $.evolve({ group: index, pane: (pane) => pane ?? as }),
    // A group that was shown and not gone into does not stay: the navigator shows the group of this page again. And places that were in front of the page close.
    LeftNavigator: ($, { as }) => $.evolve({ group: null, pane: (pane) => (as === "docked" ? pane : null) }),
    SetFlag: ($, { key, on }) => $.evolve({ flags: (flags) => ({ ...flags, [key]: on }) }),
    SetText: ($, { key, value }) =>
      $.evolve({
        texts: (texts) => ({ ...texts, [key]: value }),
        // A navigator moved to another edge is closed there.
        pane: (pane) => (key === "navigator-place" ? null : pane)
      }),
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
 * The site is its own best example. Every place you can go is in the
 * navigator: a pane of ink with the four groups in it, each in its colour.
 * Under it is the page, whose header is a block of its group's colour with
 * the page's name in the largest type there is. A change of page moves the
 * page and leaves the navigator where it is.
 */
const view = (s: S, model: Model) => {
  const at = indexOf(model.route)
  const page = Option.flatMap(at, (index) => Array.get(pages, index))
  const neighbour = (offset: number) => Option.flatMap(at, (index) => Array.get(pages, index + offset))
  // The group this page is in, unless another group has been pressed since arriving.
  const here = pipe(
    page,
    Option.flatMap((entry) => Array.findFirstIndex(Group.literals, (label) => label === entry.group)),
    Option.getOrElse(() => 0)
  )
  const accent = Option.match(page, { onNone: () => "grey" as const, onSome: (entry) => colourOf(entry.group) })
  const own = ownColour(model)

  const body = Option.match(page, {
    onNone: () => [
      s.section(
        { as: "header", tone: "accent", pad: 8, gap: 4 },
        s.text("display", "Nowhere"),
        s.text("lead", "There is nothing at this address. Every page there is, is in the navigator.")
      )
    ],
    onSome: (entry) => [
      // Where you are: the name of the page, on its group's colour.
      s.section(
        { as: "header", tone: "accent", pad: 8, gap: 4 },
        s.text("display", entry.title),
        s.text("lead", entry.summary)
      ),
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
      ...(Option.isNone(own) ? { accent } : {}),
      scheme: Option.getOrElse(
        Schema.decodeUnknownOption(Standard.Scheme)(model.texts["scheme"]),
        () => "auto" as const
      )
    },
    s.navigator(
      {
        label: "Contents",
        // The mark of the site: a square of its red, whatever group is shown.
        brand: { name: "Standard", colour: "red" },
        // Back goes to the page before this one.
        back: { label: "Back", onPress: Message.WentBack(), disabled: model.behind === 0 },
        shown: model.group ?? here,
        onShow: (index, as) => Message.ShowedGroup({ index, as }),
        // The Navigator page has a control for this, so each place can be tried.
        place: Option.getOrElse(
          Schema.decodeUnknownOption(Ui.Place)(model.texts["navigator-place"]),
          () => "top" as const
        ),
        open: model.pane !== null,
        onClose: (as) => Message.ToggledPane({ open: false, as }),
        onLeave: (as) => Message.LeftNavigator({ as }),
        home: { label: "Home", href: DocsRoute.print(DocsRoute.Home()) },
        groups: Group.literals.map((label) => ({
          label,
          icon: iconOf(label),
          colour: colourOf(label),
          links: pages
            .filter((entry) => entry.group === label)
            .map((entry) => ({
              label: entry.title,
              href: href(entry),
              current: Option.contains(page, entry)
            }))
        }))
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
  // The reader's own colour is a stylesheet in the head, so the site's Content Security Policy needs no inline style for it.
  head: ($) => Option.match(ownColour($.model), { onNone: () => [], onSome: (code) => [Standard.accent(code)] })
})

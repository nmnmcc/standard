import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Match, Option, pipe, Schema } from "effect"
import { Component, Head, Router } from "effect/ui"
import { demo, Group, Message, Model, type Page } from "./model.ts"
import { components } from "./pages/components.ts"
import { language } from "./pages/language.ts"
import { reference } from "./pages/reference.ts"
import { DocsRoute } from "./routes.ts"

/** Every page, in the order the navigator lists them: down it. The canvas runs the same way. */
const pages: ReadonlyArray<Page> = [...language, ...components, ...reference]

/** Each group has a colour. It is the colour of its name in the navigator when it is shown, of its place there, and of the head of its pages. */
const colourOf = (group: Group): Standard.Colour =>
  Match.value(group).pipe(
    Match.when("Introduction", () => "red" as const),
    Match.when("Foundations", () => "blue" as const),
    Match.when("Components", () => "yellow" as const),
    Match.when("Reference", () => "green" as const),
    Match.exhaustive
  )

/** And a pictogram, before its name in the navigator. */
const iconOf = (group: Group): Standard.Icon =>
  Match.value(group).pipe(
    Match.when("Introduction", () => "flag" as const),
    Match.when("Foundations", () => "grid-view" as const),
    Match.when("Components", () => "widgets" as const),
    Match.when("Reference", () => "menu-book" as const),
    Match.exhaustive
  )

const href = (page: Page): string =>
  page.slug === "" ? DocsRoute.Home.href() : DocsRoute.Doc.href({ params: { slug: page.slug } })

const indexOf = (route: DocsRoute): Option.Option<number> =>
  pipe(
    DocsRoute.match(route, {
      Home: () => Option.some(""),
      Doc: ({ params }) => Option.some(params.slug),
      NotFound: () => Option.none()
    }),
    Option.flatMap((slug) => Array.findFirstIndex(pages, (page) => page.slug === slug))
  )

/** Where a page is on the canvas: so far down it, as it is down the navigator. */
const placeAt = (route: DocsRoute): Standard.Place => ({ x: 0, y: Option.getOrElse(indexOf(route), () => 0) })

const DocsLogic = Component.define({
  name: "Docs",
  props: Schema.Struct({ route: DocsRoute }),
  model: Model,
  message: Message
}).logic({
  init: ($) => ({ route: $.props.route, pane: null, group: null, flags: {}, texts: {}, numbers: {}, toasts: [], toasted: 0 }),
  update: {
    Navigated: ($, { route }) =>
      $.model.pane === "sheet"
        // The window was over at the navigator. Its coming back to the page is the movement: the page is changed by then.
        ? $.evolve({ route, group: null, pane: null })
        // The navigator stays as it is, and the window moves down the canvas to a later page, and up it to an earlier one.
        : $.evolve({ route, group: null }).viewTransition(Standard.travel(placeAt($.model.route), placeAt(route))),
    ToggledPane: ($, { as, open }) => $.evolve({ pane: open ? as : null }),
    // A group pressed opens the navigator: shut, there is nowhere for its places to be shown.
    ShowedGroup: ($, { as, index }) =>
      $.evolve({ group: index, pane: (pane) => pane ?? as }),
    SetFlag: ($, { key, on }) =>
      $.evolve({
        flags: (flags) => ({ ...flags, [key]: on }),
        // An open navigator whose way of taking its place is switched, is open the new way.
        pane: (pane) => (key !== "navigator-sheet" || pane === null ? pane : on ? "sheet" : "docked")
      }),
    SetText: ($, { key, value }) =>
      $.evolve({
        texts: (texts) => ({ ...texts, [key]: value }),
        // A navigator moved to another edge is shut there.
        pane: (pane) => (key === "navigator-place" ? null : pane)
      }),
    SetNumber: ($, { key, value }) => $.evolve({ numbers: (numbers) => ({ ...numbers, [key]: value }) }),
    Toasted: ($, { text }) =>
      $.evolve({
        toasted: (n) => n + 1,
        // The last three: a toast confirms, and a pile of them confirms nothing.
        toasts: (toasts) => Array.takeRight([...toasts, { id: $.model.toasted, text }], 3)
      }),
    DismissedToast: ($, { id }) => $.evolve({ toasts: (toasts) => toasts.filter((toast) => toast.id !== id) })
  },
  subscriptions: ($) => [Router.subscription(DocsRoute, $.model.route, (route) => Message.Navigated({ route }))],
  head: () => [Head.title("Standard — a design language for interfaces")]
})

/*
 * The site is its own best example. Everywhere one can go is in the navigator:
 * a pane of ink with the four groups in it, each in its colour. Beside it is
 * the page, whose head is a block of its group's colour with the page's name
 * in the largest type there is. A change of page moves the page and leaves
 * the navigator where it is.
 */
export const Docs = Ui.component(DocsLogic, (s, model) => {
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

  const body = Option.match(page, {
    onNone: () => [
      s.section(
        { as: "header", tone: "accent", pad: 8, gap: 4 },
        s.text("display", "Nowhere"),
        s.text("lead", "Nothing lies at this address. Everything that does is in the navigator.")
      )
    ],
    onSome: (entry) => [
      // Where one is: the name of the page, on its group's colour.
      s.section(
        { as: "header", tone: "accent", pad: 8, gap: 4 },
        s.text("display", entry.title),
        s.text("lead", entry.summary)
      ),
      s.section(
        // What is read here is there to be quoted and copied: the one region of the site whose text can be selected.
        { as: "main", pad: 8, gap: 6, select: true },
        s.grid({}, s.col({ span: 10, gap: 6 }, ...entry.body(s, demo(model))))
      ),
      // Where one can go from here, by name: the page above and the page below.
      s.pager({
        label: "The page before and the page after",
        axis: "vertical",
        ...pipe(neighbour(-1), Option.map((to) => ({ previous: { label: "Before", title: to.title, href: href(to) } })), Option.getOrElse(() => ({}))),
        ...pipe(neighbour(1), Option.map((to) => ({ next: { label: "Next", title: to.title, href: href(to) } })), Option.getOrElse(() => ({})))
      })
    ]
  })

  return s.page(
    // The Colour page has a choice for the scheme. Until it is used, whoever is reading decides.
    { accent, scheme: Option.getOrElse(Schema.decodeUnknownOption(Standard.Scheme)(model.texts["scheme"]), () => "auto" as const) },
    s.navigator(
      {
        label: "Contents",
        // The mark of the site: a square of its red, whatever group is on show.
        brand: { name: "Standard", colour: "red" },
        shown: model.group ?? here,
        onShow: (index, as) => Message.ShowedGroup({ index, as }),
        // The Navigator page has a choice for this, so each place can be tried.
        place: Option.getOrElse(Schema.decodeUnknownOption(Ui.Place)(model.texts["navigator-place"]), () => "side" as const),
        // The Navigator page has a switch for this, so both ways of taking its place can be tried.
        mode: model.flags["navigator-sheet"] === true ? "sheet" : "docked",
        open: model.pane !== null,
        toggle: { label: "Contents", onToggle: (open, as) => Message.ToggledPane({ open, as }) },
        groups: Group.literals.map((label) => ({
          label,
          icon: iconOf(label),
          colour: colourOf(label),
          links: pages.filter((entry) => entry.group === label).map((entry) => ({
            label: entry.title,
            href: href(entry),
            current: Option.contains(page, entry)
          }))
        }))
      },
      // In a change of page all of this moves, and the navigator stays.
      s.stack({ gap: 0 }, ...body),
      s.toasts(
        { label: "Notifications" },
        ...model.toasts.map((toast) =>
          s.notice({ title: toast.text, dismiss: { label: "Dismiss", onPress: Message.DismissedToast({ id: toast.id }) } })
        )
      )
    )
  )
})

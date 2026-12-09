import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Effect, Option, pipe, Schema, Stream } from "effect"
import { Command, Component, Head, Router, Subscription } from "effect/ui"
import * as Data from "./data.ts"
import { firstFree, Message, Model, type Page, type S, Sort, taken } from "./model.ts"
import { alerts, display } from "./pages/account.ts"
import { home, saved, search } from "./pages/homes.ts"
import { mortgage, valuation } from "./pages/owners.ts"
import { agents, viewings } from "./pages/visits.ts"
import { EstateRoute } from "./routes.ts"

const Navigation = Router.navigable(EstateRoute)

/**
 * Where the tab's history is, counted from the entry the app was opened
 * in: the Router numbers its entries from there. It says so at the start
 * as well, which matters after a reload in the middle of the history.
 */
const place = Subscription.make(
  "estate/place",
  Stream.unwrap(
    Effect.map(Router.Router, (router) =>
      router.changes.pipe(Stream.map((location) => Message.Placed({ behind: location.index })))
    )
  )
)

/**
 * Everywhere there is to go: the places of the navigator, and the pages
 * under each: its second layer. It is worked out when asked
 * for and not once at the start: an address is written with the router's
 * base, and the router sets that after this file is read.
 */
const groups = (): ReadonlyArray<{
  readonly label: string
  readonly icon: Standard.Icon
  readonly links: ReadonlyArray<{ readonly label: string; readonly icon: Standard.Icon; readonly href: string }>
}> => [
  {
    label: "Homes",
    icon: "home",
    links: [
      { label: "Search", icon: "search", href: EstateRoute.Search.href() },
      { label: "Saved", icon: "favorite", href: EstateRoute.Saved.href() }
    ]
  },
  {
    label: "Visits",
    icon: "calendar-today",
    links: [
      { label: "Viewings", icon: "schedule", href: EstateRoute.Viewings.href() },
      { label: "Agents", icon: "group", href: EstateRoute.Agents.href() }
    ]
  },
  {
    label: "Owners",
    icon: "key",
    links: [
      { label: "Valuation", icon: "verified", href: EstateRoute.Valuation.href() },
      { label: "Mortgage", icon: "payments", href: EstateRoute.Mortgage.href() }
    ]
  },
  {
    label: "Account",
    icon: "person",
    links: [
      { label: "Alerts", icon: "notifications", href: EstateRoute.Alerts.href() },
      { label: "Display", icon: "palette", href: EstateRoute.Display.href() }
    ]
  }
]

/** The place in the navigator a route belongs to. A home belongs to the search it was found in. */
const hrefOf = (route: EstateRoute): Option.Option<string> =>
  EstateRoute.match(route, {
    Search: () => Option.some(EstateRoute.Search.href()),
    Home: () => Option.some(EstateRoute.Search.href()),
    Saved: () => Option.some(EstateRoute.Saved.href()),
    Viewings: () => Option.some(EstateRoute.Viewings.href()),
    Agents: () => Option.some(EstateRoute.Agents.href()),
    Valuation: () => Option.some(EstateRoute.Valuation.href()),
    Mortgage: () => Option.some(EstateRoute.Mortgage.href()),
    Alerts: () => Option.some(EstateRoute.Alerts.href()),
    Display: () => Option.some(EstateRoute.Display.href()),
    NotFound: () => Option.none()
  })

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

/** The Model with one more toast in it. The last three stay. */
const toasting = (model: Model, text: string) => ({
  toasted: model.toasted + 1,
  toasts: Array.takeRight([...model.toasts, { id: model.toasted, text }], 3)
})

const tomorrow = "2026-12-07"
const blankBooking = {
  date: tomorrow,
  slot: Option.getOrElse(firstFree(tomorrow), () => Data.slots[0]),
  name: "",
  phone: ""
}
const blankValuation = {
  kind: "Flat",
  city: "Zürich",
  area: "",
  rooms: 3.5,
  built: "",
  condition: "good",
  features: [],
  name: "",
  email: "",
  consent: false
} as const
const noValuationErrors = { area: null, built: null, name: null, email: null, consent: null }
const blankFilters = { city: "", kind: "", budget: 0, rooms: 1, features: [] } as const

/** A whole number as typed, if it is one and is between two bounds. */
const between = (typed: string, low: number, high: number): Option.Option<number> =>
  pipe(
    Data.parseFrancs(typed),
    Option.filter((value) => value >= low && value <= high)
  )

const EstateLogic = Component.define({
  name: "Estate",
  props: Schema.Struct({ route: EstateRoute }),
  model: Model,
  message: Message
}).logic({
  init: ($) => ({
    route: $.props.route,
    behind: 0,
    seen: {},
    scheme: "auto",
    place: "side",
    filters: { deal: "buy", ...blankFilters, sort: "newest" },
    page: 1,
    month: 11,
    filtering: false,
    saved: ["kreis5-loft", "gundeli-3"],
    viewings: [{ id: "v0", home: "gundeli-3", date: "2026-12-09", time: "11:30", name: "Mia Keller", confirmed: true }],
    plan: false,
    booking: false,
    book: blankBooking,
    bookErrors: { name: null, phone: null },
    cancelling: null,
    mortgage: { price: 1200000, deposit: 20, rate: 18, income: "" },
    valuation: blankValuation,
    step: 0,
    valuationErrors: noValuationErrors,
    asking: null,
    question: "",
    questionError: null,
    alerts: { matches: true, prices: true, viewings: true, news: false },
    serial: 1,
    toasts: [],
    toasted: 0
  }),
  update: {
    Navigated: ($, { at, route }) => {
      const arrived = $.evolve({
        route,
        seen: { ...$.model.seen, [at]: route },
        filtering: false,
        plan: false,
        booking: false
      })
      // How the view changes.
      // From one place of the navigator to another, it does not move: the new view is there at once.
      // Between two pages under one place, it moves by their order there: on to a later one, back to an earlier one, as the block and the row of pages do.
      // Anywhere else it moves by the history: on when it goes on, back when it goes back.
      const places = groups()
      const placed = (of: EstateRoute) =>
        pipe(
          hrefOf(of),
          Option.flatMap((href) =>
            Array.findFirst(places, (group, place) => {
              const page = group.links.findIndex((link) => link.href === href)
              return page < 0 ? Option.none() : Option.some({ place, page })
            })
          )
        )
      const across = pipe(
        Option.all([placed($.model.route), placed(route)]),
        Option.flatMap(([from, to]) =>
          from.place !== to.place
            ? Option.some<ReadonlyArray<Standard.Travel>>([])
            : Option.some(Standard.travel(from.page, to.page)).pipe(Option.filter((way) => way.length > 0))
        ),
        Option.getOrElse(() => Standard.travel($.model.behind, at))
      )
      return arrived.viewTransition(across)
    },
    // The entry is this page's: the same page can be at more than one, and a reload starts with none of them seen.
    Placed: ($, { behind }) => $.evolve({ behind, seen: { ...$.model.seen, [behind]: $.model.route } }),
    ChoseScheme: ($, { scheme }) => $.evolve({ scheme }),
    ChosePlace: ($, { place }) => $.evolve({ place }),

    // A budget to buy means nothing as a rent.
    ChoseDeal: ($, { deal }) => $.evolve({ page: 1, filters: (filters) => ({ ...filters, deal, budget: 0 }) }),
    ChoseFilter: ($, { key, value }) =>
      $.evolve({
        page: 1,
        filters: (filters) =>
          key === "sort"
            ? { ...filters, sort: Option.getOrElse(Schema.decodeUnknownOption(Sort)(value), () => filters.sort) }
            : { ...filters, [key]: value }
      }),
    SlidFilter: ($, { key, value }) => $.evolve({ page: 1, filters: (filters) => ({ ...filters, [key]: value }) }),
    CheckedFeature: ($, { feature, on }) =>
      $.evolve({
        page: 1,
        filters: (filters) => ({
          ...filters,
          features: on ? [...filters.features, feature] : filters.features.filter((other) => other !== feature)
        })
      }),
    ClearedFilters: ($) => $.evolve({ page: 1, filters: (filters) => ({ ...filters, ...blankFilters }) }),
    ChosePage: ($, { page }) => $.evolve({ page }),
    ChoseMonth: ($, { month }) => $.evolve({ month }),
    ToggledFilters: ($, { open }) => $.evolve({ filtering: open }),

    ToggledSaved: ($, { id, on }) =>
      $.evolve({
        saved: (saved) => (on ? [...saved.filter((other) => other !== id), id] : saved.filter((other) => other !== id))
      }),

    ShowedPlan: ($, { open }) => $.evolve({ plan: open }),
    OpenedBooking: ($) => $.evolve({ booking: true, bookErrors: { name: null, phone: null } }),
    ClosedBooking: ($) => $.evolve({ booking: false }),
    TypedBooking: ($, { field, value }) =>
      $.evolve({
        book: (book) =>
          field === "date"
            ? // The time already chosen may be taken on the new day: then the first free one is.
              {
                ...book,
                date: value,
                slot: taken(value, book.slot) ? Option.getOrElse(firstFree(value), () => book.slot) : book.slot
              }
            : { ...book, [field]: value },
        bookErrors: (errors) => (field === "name" || field === "phone" ? { ...errors, [field]: null } : errors)
      }),
    SubmittedBooking: ($, { home }) => {
      const { book } = $.model
      const errors = {
        name: book.name.trim() === "" ? "Enter your name, so the agent knows who to expect." : null,
        phone: /^\+?\d[\d ]{8,}$/.test(book.phone.trim()) ? null : "Enter a phone number, such as 079 555 01 42."
      }
      return errors.name !== null || errors.phone !== null || taken(book.date, book.slot)
        ? $.evolve({ bookErrors: errors })
        : $.evolve({
            booking: false,
            serial: (serial) => serial + 1,
            book: blankBooking,
            viewings: (viewings) => [
              ...viewings,
              {
                id: `v${$.model.serial}`,
                home,
                date: book.date,
                time: book.slot,
                name: book.name.trim(),
                confirmed: false
              }
            ],
            ...toasting($.model, `Viewing asked for on ${Data.day(book.date)} at ${book.slot}`)
          }).run(ExpireToast.make({ id: $.model.toasted }))
    },
    AskedCancel: ($, { id }) => $.evolve({ cancelling: id }),
    KeptViewing: ($) => $.evolve({ cancelling: null }),
    CancelledViewing: ($) =>
      $.evolve({
        cancelling: null,
        viewings: (viewings) => viewings.filter((viewing) => viewing.id !== $.model.cancelling),
        ...toasting($.model, "Viewing cancelled. The agent has been told.")
      }).run(ExpireToast.make({ id: $.model.toasted })),

    SlidMortgage: ($, { key, value }) => $.evolve({ mortgage: (mortgage) => ({ ...mortgage, [key]: value }) }),
    TypedIncome: ($, { value }) => $.evolve({ mortgage: (mortgage) => ({ ...mortgage, income: value }) }),
    CalculatedFor: ($, { home }) =>
      pipe(
        Array.findFirst(Data.listings, (listing) => listing.id === home),
        Option.match({
          onNone: () => $,
          onSome: (listing) =>
            $.evolve({
              mortgage: (mortgage) => ({ ...mortgage, price: Math.min(4000000, Math.max(200000, listing.price)) })
            }).run(Navigation.Mortgage.push().pipe(Command.asNoop))
        })
      ),

    TypedValuation: ($, { field, value }) =>
      $.evolve({
        valuation: (valuation) => ({ ...valuation, [field]: value }),
        valuationErrors: (errors) => (field === "kind" || field === "city" ? errors : { ...errors, [field]: null })
      }),
    SlidValuationRooms: ($, { value }) => $.evolve({ valuation: (valuation) => ({ ...valuation, rooms: value }) }),
    ChoseCondition: ($, { condition }) => $.evolve({ valuation: (valuation) => ({ ...valuation, condition }) }),
    CheckedValuation: ($, { feature, on }) =>
      $.evolve({
        valuation: (valuation) => ({
          ...valuation,
          features: on ? [...valuation.features, feature] : valuation.features.filter((other) => other !== feature)
        })
      }),
    CheckedConsent: ($, { on }) =>
      $.evolve({
        valuation: (valuation) => ({ ...valuation, consent: on }),
        valuationErrors: (errors) => ({ ...errors, consent: null })
      }),
    WentBack: ($) => $.evolve({ step: (step) => Math.max(0, step - 1) }).viewTransition(["out"]),
    WentOn: ($) => {
      const { step, valuation } = $.model
      const errors = {
        ...noValuationErrors,
        ...(step === 0 && Option.isNone(between(valuation.area, 15, 1000))
          ? { area: "Enter the living area in square metres, such as 96." }
          : {}),
        ...(step === 1 && Option.isNone(between(valuation.built, 1500, 2026))
          ? { built: "Enter the year it was built, such as 1987." }
          : {}),
        ...(step === 2 && valuation.name.trim() === "" ? { name: "Enter your name." } : {}),
        ...(step === 2 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(valuation.email)
          ? { email: "Enter an email address, such as name@example.ch." }
          : {}),
        ...(step === 2 && !valuation.consent
          ? { consent: "We can only send the estimate if we may write to you." }
          : {})
      }
      return Object.values(errors).some((error) => error !== null)
        ? $.evolve({ valuationErrors: errors })
        : $.evolve({ valuationErrors: errors, step: Math.min(3, step + 1) }).viewTransition(["in"])
    },
    StartedOver: ($) =>
      $.evolve({ step: 0, valuation: blankValuation, valuationErrors: noValuationErrors }).viewTransition(["out"]),

    OpenedQuestion: ($, { agent }) => $.evolve({ asking: agent, question: "", questionError: null }),
    ClosedQuestion: ($) => $.evolve({ asking: null }),
    TypedQuestion: ($, { value }) => $.evolve({ question: value, questionError: null }),
    SubmittedQuestion: ($) =>
      $.model.question.trim().length < 10
        ? $.evolve({ questionError: "Write a sentence or two, so the agent can answer." })
        : $.evolve({
            asking: null,
            ...toasting(
              $.model,
              pipe(
                Array.findFirst(Data.agents, (agent) => agent.id === $.model.asking),
                Option.match({ onNone: () => "Question sent", onSome: (agent) => `Question sent to ${agent.name}` })
              )
            )
          }).run(ExpireToast.make({ id: $.model.toasted })),

    SwitchedAlert: ($, { alert, on }) => $.evolve({ alerts: (all) => ({ ...all, [alert]: on }) }),
    CopiedText: ($, { text, what }) => $.run(CopyText.make({ text, what })),
    Toasted: ($, { text }) => $.evolve(toasting($.model, text)).run(ExpireToast.make({ id: $.model.toasted })),
    DismissedToast: ($, { id }) => $.evolve({ toasts: (toasts) => toasts.filter((toast) => toast.id !== id) })
  },
  subscriptions: ($) => [
    Router.subscription(EstateRoute, $.model.route, (route, location) =>
      Message.Navigated({ route, at: location.index })
    ),
    place
  ],
  head: () => [Head.title("Ufer Estates")]
})

const nowhere: Page = {
  title: "Nowhere",
  lead: "There is nothing at this address. Every page there is, is in the navigator.",
  body: []
}

const pageOf = (s: S, model: Model): Page =>
  EstateRoute.match(model.route, {
    Search: () => search(s, model),
    Home: ({ params }) => Option.getOrElse(home(s, model, params.id), () => nowhere),
    Saved: () => saved(s, model),
    Viewings: () => viewings(s, model),
    Agents: () => agents(s, model),
    Valuation: () => valuation(s, model),
    Mortgage: () => mortgage(s, model),
    Alerts: () => alerts(s, model),
    Display: () => display(s, model),
    NotFound: () => nowhere
  })

/*
 * An estate agency in one frame: the navigator has the places of the app, each one
 * press away, and beside it is the page. A page the navigator names starts with
 * what is on it; any other has its name in large type first.
 * Nobody signs in: a search is for anyone.
 */
export const Estate = Ui.component(EstateLogic, (s, model) => {
  const all = groups()
  const here = hrefOf(model.route)
  // The place of the navigator this page is at, or under.
  const at = Array.findFirst(all, (group) => group.links.some((link) => Option.contains(here, link.href)))
  const page = pageOf(s, model)
  // A page the navigator names does not say its name again: what is on it starts at the top.
  // A page under one of those, which has a trail, is not named there, and says its own name.
  const named = page.trail === undefined && Option.isSome(at)

  return s.page(
    { scheme: model.scheme },
    s.navigator(
      {
        label: "Ufer Estates",
        brand: { name: "Ufer", icon: "location-on" },
        place: model.place,
        home: { label: "Home", href: EstateRoute.Search.href() },
        // Two layers: a place, and the pages under it. The navigator puts those at the top of the page.
        links: all.map((group) => ({
          label: group.label,
          icon: group.icon,
          // A page with a trail is under one of them: that one alone is shown, as the way back up.
          links: group.links.map((link) => ({
            ...link,
            current: named && Option.contains(here, link.href),
            above: !named && Option.contains(here, link.href)
          }))
        })),
        more: { label: "Pages here", close: "Close" }
      },
      s.stack(
        { gap: 0 },
        // Any other page says where it is, in large type.
        !named &&
          s.section(
            { as: "header", pad: 6, gap: 2 },
            page.trail !== undefined && s.trail({ label: "You are here", steps: page.trail, here: page.title }),
            s.text("title", page.title),
            page.lead !== undefined && s.text("lead", page.lead)
          ),
        s.section(
          { as: "main", pad: 6, gap: 8 },
          // Where the name was is what the page has to say first, in the same large type.
          named && page.lead !== undefined && s.text("title", page.lead),
          ...page.body
        )
      ),
      s.toasts(
        { label: "Notifications" },
        ...model.toasts.map((toast) =>
          s.notice({
            key: toast.id,
            title: toast.text,
            icon: "check-circle",
            dismiss: { label: "Dismiss", onPress: Message.DismissedToast({ id: toast.id }) }
          })
        )
      )
    )
  )
})

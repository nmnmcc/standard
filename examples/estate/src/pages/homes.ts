import { Array, Option, pipe } from "effect"
import * as Data from "../data.ts"
import { active, type Block, budgets, costs, found, Message, type Model, type Page, type S, taken } from "../model.ts"
import { facade, plan, street } from "../pictures.ts"
import { EstateRoute } from "../routes.ts"

/** How many homes a page of results holds: two full rows of them. */
const perPage = 8

const hrefOf = (home: Data.Listing): string => EstateRoute.Home.href({ params: { id: home.id } })

/** A home as it is shown in a list: its picture, its price, its name, and where and how large it is. */
export const tile = (s: S, home: Data.Listing, actions: NonNullable<Parameters<S["tile"]>[0]["actions"]> = []): Block =>
  s.tile({
    image: { src: facade(home.shape, home.colour), alt: `${home.kind} in ${home.district}, seen from the street` },
    value: Data.price(home),
    label: home.title,
    note: `${Data.rooms(home.rooms)} · ${home.area} m² · ${home.district}, ${home.city}`,
    href: hrefOf(home),
    actions
  })

/**
 * The filters of a search, one by one. They are shown twice, in a bar over the
 * results and in a dialog, so each showing names its fields apart.
 */
const filters = (s: S, model: Model, where: string) => {
  const { filters } = model
  const budget = budgets[filters.deal]
  return {
    city: s.select({
      name: `${where}-city`,
      label: "City",
      value: filters.city,
      onChange: (value) => Message.ChoseFilter({ key: "city", value }),
      options: [{ value: "", label: "Any city" }, ...Data.City.literals.map((city) => ({ value: city, label: city }))]
    }),
    kind: s.select({
      name: `${where}-kind`,
      label: "Kind of home",
      value: filters.kind,
      onChange: (value) => Message.ChoseFilter({ key: "kind", value }),
      options: [{ value: "", label: "Any kind" }, ...Data.Kind.literals.map((kind) => ({ value: kind, label: kind }))]
    }),
    budget: s.slider({
      name: `${where}-budget`,
      label: filters.deal === "buy" ? "Price up to" : "Rent up to",
      value: filters.budget === 0 ? budget.steps : filters.budget,
      min: 1,
      max: budget.steps,
      shown: filters.budget === 0 ? "Any" : Data.francs(filters.budget * budget.step),
      // The far end of the track is no limit at all.
      onInput: (value) => Message.SlidFilter({ key: "budget", value: value === budget.steps ? 0 : value })
    }),
    rooms: s.slider({
      name: `${where}-rooms`,
      label: "Rooms",
      value: filters.rooms,
      min: 1,
      max: 6,
      step: 0.5,
      shown: filters.rooms === 1 ? "Any" : `${filters.rooms} or more`,
      onInput: (value) => Message.SlidFilter({ key: "rooms", value })
    }),
    features: Data.Feature.literals.map((feature) =>
      s.check({
        name: `${where}-${feature}`,
        label: feature,
        // How many homes there are with it, and with everything else that is set.
        count: String(
          found({ ...filters, features: [...filters.features.filter((other) => other !== feature), feature] }).length
        ),
        checked: filters.features.includes(feature),
        onChange: (on) => Message.CheckedFeature({ feature, on })
      })
    ),
    clear: s.button(
      { kind: "secondary", icon: "close", disabled: active(filters) === 0, onClick: Message.ClearedFilters() },
      "Clear filters"
    )
  }
}

export const search = (s: S, model: Model): Page => {
  const homes = found(model.filters)
  const count = Math.max(1, Math.ceil(homes.length / perPage))
  const page = Math.min(model.page, count)
  const set = active(model.filters)
  const bar = filters(s, model, "bar")
  const sheet = filters(s, model, "sheet")
  return {
    title: "Find a home",
    lead: `${Data.listings.length} homes to buy and to rent, in four cities.`,
    body: [
      s.stack(
        { gap: 4 },
        s.tabs({
          name: "deal",
          label: "To buy or to rent",
          value: model.filters.deal,
          onChange: (deal) => Message.ChoseDeal({ deal }),
          items: [
            { value: "buy", label: "Buy", icon: "key" },
            { value: "rent", label: "Rent", icon: "calendar-today" }
          ]
        }),
        /*
         * Where there is room, the filters are a bar over the results. They
         * scroll away with the page: nothing on it scrolls by itself, and the
         * results keep the full width.
         */
        s.grid(
          { align: "end" },
          s.col({ span: 3, only: "wide" }, bar.city),
          s.col({ span: 3, only: "wide" }, bar.kind),
          s.col({ span: 3, only: "wide" }, bar.budget),
          s.col({ span: 3, only: "wide" }, bar.rooms),
          s.col({ span: 9, gap: 0, only: "wide" }, s.text("label", "Must have"), s.row({ gap: 4 }, ...bar.features)),
          s.col(
            { span: 3 },
            s.select({
              name: "sort",
              label: "Order",
              value: model.filters.sort,
              onChange: (value) => Message.ChoseFilter({ key: "sort", value }),
              options: [
                { value: "newest", label: "Newest first" },
                { value: "cheapest", label: "Cheapest first" },
                { value: "dearest", label: "Dearest first" },
                { value: "largest", label: "Largest first" }
              ]
            })
          ),
          // And behind a button where there is not.
          s.col(
            { span: 4, only: "narrow" },
            s.button(
              { kind: "secondary", icon: "tune", onClick: Message.ToggledFilters({ open: true }) },
              set === 0 ? "Filters" : `Filters: ${set} set`
            )
          )
        )
      ),
      s.stack(
        { gap: 4 },
        s.rule(),
        s.row(
          { gap: 4 },
          s.text("heading", `${homes.length} ${homes.length === 1 ? "home" : "homes"} to ${model.filters.deal}`),
          set > 0 && s.stack({ only: "wide" }, bar.clear)
        ),
        homes.length === 0
          ? s.notice(
              {
                title: "No home matches all of that",
                actions: [{ primary: true, label: "Clear filters", icon: "close", onPress: Message.ClearedFilters() }]
              },
              s.text("body", "Take a filter away, or raise the limit, and there will be more to see.")
            )
          : s.grid(
              {},
              ...homes
                .slice((page - 1) * perPage, page * perPage)
                .map((home) => s.col({ span: 3, fill: true }, tile(s, home)))
            ),
        count > 1 &&
          s.pagination({
            label: "Pages of homes",
            page,
            count,
            onChange: (to) => Message.ChosePage({ page: to }),
            previous: "Previous page",
            next: "Next page"
          })
      ),
      s.dialog(
        {
          open: model.filtering,
          title: "Filters",
          close: { label: "Close", onPress: Message.ToggledFilters({ open: false }) },
          actions: [
            {
              label: "Clear filters",
              icon: "close",
              disabled: active(model.filters) === 0,
              onPress: Message.ClearedFilters()
            },
            {
              primary: true,
              label: `Show ${homes.length} ${homes.length === 1 ? "home" : "homes"}`,
              icon: "check",
              onPress: Message.ToggledFilters({ open: false })
            }
          ]
        },
        sheet.city,
        sheet.kind,
        sheet.budget,
        sheet.rooms,
        s.stack({ gap: 0 }, s.text("label", "Must have"), ...sheet.features)
      )
    ]
  }
}

export const home = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    Array.findFirst(Data.listings, (listing) => listing.id === id),
    Option.map((listing): Page => {
      const agent = Array.findFirst(Data.agents, (other) => other.id === listing.agent)
      const viewing = Array.findFirst(model.viewings, (other) => other.home === listing.id)
      const isSaved = model.saved.includes(listing.id)
      const monthly = costs({ ...model.mortgage, price: listing.price }).monthly
      return {
        title: listing.title,
        lead: `${Data.price(listing)} · ${Data.rooms(listing.rooms)} · ${listing.area} m² · ${listing.district}, ${listing.city}`,
        trail: [{ label: "Find a home", href: EstateRoute.Search.href() }],
        body: [
          s.carousel(
            { label: "Pictures of the home" },
            s.image({ src: facade(listing.shape, listing.colour), alt: "The building from the street", ratio: "3/2" }),
            // The plan is what is looked at closely: it can be given the whole window.
            s.fullscreen(
              {
                open: model.plan,
                label: "The floor plan",
                enter: { label: "Full screen", onPress: Message.ShowedPlan({ open: true }) },
                leave: { label: "Back to the home", onPress: Message.ShowedPlan({ open: false }) },
                ratio: "3/2"
              },
              s.image({ src: plan(listing.rooms, listing.colour), alt: "The floor plan" })
            ),
            s.image({ src: street(listing.colour), alt: "The street it stands in", ratio: "3/2" })
          ),
          // On a narrow page the column with the price and the booking comes last, so what most people came to do is offered here too.
          Option.isNone(viewing) &&
            s.stack(
              { only: "narrow" },
              s.row({}, s.button({ icon: "calendar-today", onClick: Message.OpenedBooking() }, "Book a viewing"))
            ),
          s.grid(
            {},
            s.col(
              { span: 7, gap: 6 },
              s.stack({ select: true }, s.text("lead", listing.about)),
              s.stack(
                { gap: 3 },
                s.text("heading", "The home"),
                s.facts(
                  { beside: true },
                  { name: "Kind", value: listing.kind },
                  { name: "Rooms", value: String(listing.rooms) },
                  { name: "Living area", value: `${listing.area} m²` },
                  { name: "Floor", value: listing.floor },
                  { name: "Built", value: String(listing.built) },
                  { name: "Free from", value: listing.available },
                  listing.deal === "buy" && {
                    name: "A square metre",
                    value: Data.francs(listing.price / listing.area)
                  },
                  { name: "Address", value: listing.address }
                )
              ),
              s.stack(
                { gap: 3 },
                s.text("heading", "It has"),
                s.text("body", ...listing.features.flatMap((feature) => [s.tag({ icon: "check" }, feature), " "]))
              ),
              s.stack(
                { gap: 3 },
                s.text("heading", `Prices in ${listing.city}`),
                s.text(
                  "body",
                  "What a square metre sold for, month by month, against all four cities. Choose a month to see both."
                ),
                s.lines({
                  label: `Francs a square metre in ${listing.city}`,
                  numbers: "The numbers",
                  points: { title: "Month", names: Data.months },
                  series: [
                    { name: listing.city, values: Data.market[listing.city].perSquareMetre },
                    {
                      name: "All four",
                      colour: "grey",
                      values: Data.months.map(
                        (_, month) =>
                          Data.City.literals.reduce(
                            (sum, city) => sum + (Data.market[city].perSquareMetre[month] ?? 0),
                            0
                          ) / Data.City.literals.length
                      )
                    }
                  ],
                  format: Data.counted,
                  at: model.month,
                  onSelect: (month) => Message.ChoseMonth({ month })
                }),
                s.bars({
                  label: `Homes sold a month in ${listing.city}`,
                  numbers: "The numbers",
                  points: { title: "Month", names: Data.months },
                  series: [{ name: "Homes sold", values: Data.market[listing.city].sold }],
                  format: Data.counted,
                  at: model.month,
                  onSelect: (month) => Message.ChoseMonth({ month })
                })
              ),
              s.stack(
                { gap: 3 },
                s.text("heading", "Getting there"),
                s.list(
                  { marker: "none", ruled: true },
                  ...listing.stops.map((stop) =>
                    s.text(
                      "body",
                      s.bullet({ colour: stop.colour }, stop.line),
                      " ",
                      s.em("strong", stop.name),
                      " ",
                      s.em("muted", `${stop.minutes} min on foot`)
                    )
                  )
                )
              )
            ),
            s.col(
              { span: 4, start: 9, gap: 4, sticky: true },
              s.card(
                {
                  tone: "ink",
                  gap: 2,
                  actions: Option.isNone(viewing)
                    ? [
                        {
                          primary: true,
                          label: "Book a viewing",
                          icon: "calendar-today",
                          onPress: Message.OpenedBooking()
                        }
                      ]
                    : []
                },
                s.text("label", listing.deal === "buy" ? "To buy" : "To rent"),
                s.text("title", Data.francs(listing.price)),
                s.text(
                  "caption",
                  listing.deal === "buy"
                    ? `About ${Data.francs(monthly)} a month with a mortgage`
                    : "A month, without heating and water"
                )
              ),
              Option.match(viewing, {
                onNone: () => false as const,
                onSome: (booked) =>
                  s.notice(
                    {
                      title: `You are seeing it on ${Data.day(booked.date)} at ${booked.time}`,
                      icon: "calendar-today"
                    },
                    s.text(
                      "body",
                      booked.confirmed ? "The agent has confirmed. " : "The agent will confirm by tomorrow. ",
                      s.link({ href: EstateRoute.Viewings.href() }, "Your viewings")
                    )
                  )
              }),
              s.toggle({ label: "Saved", on: isSaved, onChange: (on) => Message.ToggledSaved({ id: listing.id, on }) }),
              s.row(
                { gap: 2 },
                listing.deal === "buy" &&
                  s.button(
                    { kind: "secondary", icon: "payments", onClick: Message.CalculatedFor({ home: listing.id }) },
                    "Mortgage"
                  ),
                s.menu({
                  name: "share",
                  label: "Share",
                  items: [
                    {
                      label: "Copy the address",
                      icon: "content-copy",
                      onPress: Message.CopiedText({ what: "address", text: listing.address })
                    },
                    {
                      label: "Send by email",
                      icon: "mail",
                      onPress: Message.Toasted({ text: "Opened in your mail app" })
                    },
                    { label: "Print", icon: "print", onPress: Message.Toasted({ text: "Sent to the printer" }) }
                  ]
                })
              ),
              pipe(
                agent,
                Option.map((person) =>
                  s.stack(
                    { gap: 1 },
                    s.text("label", "Your agent"),
                    s.text("body", s.avatar({ name: person.name }), " ", s.em("strong", person.name)),
                    s.text("caption", person.role, s.br, person.phone)
                  )
                ),
                Option.getOrNull
              )
            )
          ),
          s.dialog(
            {
              open: model.booking,
              title: "Book a viewing",
              close: { label: "Close", onPress: Message.ClosedBooking() }
            },
            s.form(
              { onSubmit: Message.SubmittedBooking({ home: listing.id }), gap: 4 },
              s.field({
                name: "date",
                label: "Day",
                type: "date",
                value: model.book.date,
                onInput: (value) => Message.TypedBooking({ field: "date", value })
              }),
              s.options({
                name: "slot",
                label: "Time",
                value: model.book.slot,
                onChange: (value) => Message.TypedBooking({ field: "slot", value }),
                items: Data.slots.map((slot) => {
                  const gone = taken(model.book.date, slot)
                  return { value: slot, label: gone ? `${slot} · taken` : slot, disabled: gone }
                })
              }),
              s.field({
                name: "name",
                label: "Your name",
                value: model.book.name,
                onInput: (value) => Message.TypedBooking({ field: "name", value }),
                autoComplete: "name",
                autoFocus: true,
                error: model.bookErrors.name
              }),
              s.field({
                name: "phone",
                label: "Phone",
                type: "tel",
                value: model.book.phone,
                onInput: (value) => Message.TypedBooking({ field: "phone", value }),
                autoComplete: "tel",
                hint: "The agent calls only if the time has to change.",
                error: model.bookErrors.phone
              }),
              s.button({ type: "submit", icon: "send" }, "Ask for this viewing")
            )
          )
        ]
      }
    })
  )

export const saved = (s: S, model: Model): Page => {
  const homes = model.saved.flatMap((id) =>
    Array.fromOption(Array.findFirst(Data.listings, (listing) => listing.id === id))
  )
  return {
    title: "Saved",
    lead:
      homes.length === 0
        ? "Nothing saved yet."
        : `${homes.length} ${homes.length === 1 ? "home" : "homes"} you want to come back to.`,
    body: [
      homes.length === 0
        ? s.notice(
            { title: "No saved homes" },
            s.text(
              "body",
              "Switch on “Saved” on a home and it is kept here. ",
              s.link({ href: EstateRoute.Search.href() }, "Find a home")
            )
          )
        : s.grid(
            {},
            ...homes.map((listing) =>
              s.col(
                { span: 4, fill: true },
                tile(s, listing, [
                  { label: "Remove", icon: "delete", onPress: Message.ToggledSaved({ id: listing.id, on: false }) }
                ])
              )
            )
          ),
      homes.length > 1 &&
        s.stack(
          { gap: 3 },
          s.text("heading", "Side by side"),
          s.table({
            columns: [{ title: "" }, ...homes.map((listing) => ({ title: listing.title }))],
            rows: [
              ["Price", ...homes.map(Data.price)],
              ["Rooms", ...homes.map((listing) => String(listing.rooms))],
              ["Living area", ...homes.map((listing) => `${listing.area} m²`)],
              ["Where", ...homes.map((listing) => `${listing.district}, ${listing.city}`)],
              ["Built", ...homes.map((listing) => String(listing.built))],
              ["It has", ...homes.map((listing) => listing.features.join(", "))]
            ]
          })
        )
    ]
  }
}

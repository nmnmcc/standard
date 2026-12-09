import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Effect, Option, pipe, Schema, Stream } from "effect"
import { Command, Component, Head, Router, Subscription } from "effect/ui"
import * as Data from "./data.ts"
import {
  count,
  earned,
  type Line,
  Message,
  Model,
  most,
  type Order,
  type Page,
  plain,
  type S,
  Status,
  totals
} from "./model.ts"
import { details, display } from "./pages/account.ts"
import { basket, checkout } from "./pages/basket.ts"
import { cafes, rewards } from "./pages/club.ts"
import { item, menu } from "./pages/menu.ts"
import { order, orders } from "./pages/orders.ts"
import { CafeRoute } from "./routes.ts"

const Navigation = Router.navigable(CafeRoute)

/**
 * Where the tab's history is, counted from the entry the app was opened
 * in: the Router numbers its entries from there. It says so at the start
 * as well, which matters after a reload in the middle of the history.
 */
const place = Subscription.make(
  "cafe/place",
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
const groups = (
  model: Model
): ReadonlyArray<{
  readonly label: string
  readonly icon: Standard.Icon
  readonly links: ReadonlyArray<{ readonly label: string; readonly icon: Standard.Icon; readonly href: string }>
}> => [
  {
    label: "Order",
    icon: "local-cafe",
    links: [
      { label: "Menu", icon: "menu-book", href: CafeRoute.Menu.href() },
      // How many things are in it is said where you would go to see them.
      {
        label: model.basket.length === 0 ? "Basket" : `Basket · ${count(model.basket)}`,
        icon: "shopping-bag",
        href: CafeRoute.Basket.href()
      }
    ]
  },
  {
    label: "Orders",
    icon: "receipt-long",
    links: [{ label: "Your orders", icon: "history", href: CafeRoute.Orders.href() }]
  },
  {
    label: "Club",
    icon: "loyalty",
    links: [
      { label: "Stamp card", icon: "redeem", href: CafeRoute.Rewards.href() },
      { label: "Cafés", icon: "storefront", href: CafeRoute.Cafes.href() }
    ]
  },
  {
    label: "Account",
    icon: "person",
    links: [
      { label: "Your details", icon: "person", href: CafeRoute.Details.href() },
      { label: "Display", icon: "palette", href: CafeRoute.Display.href() }
    ]
  }
]

/** The place in the navigator a route belongs to: a thing from the menu to the menu, the checkout to the basket, an order to the orders. */
const hrefOf = (route: CafeRoute): Option.Option<string> =>
  CafeRoute.match(route, {
    Menu: () => Option.some(CafeRoute.Menu.href()),
    Item: () => Option.some(CafeRoute.Menu.href()),
    Basket: () => Option.some(CafeRoute.Basket.href()),
    Checkout: () => Option.some(CafeRoute.Basket.href()),
    Orders: () => Option.some(CafeRoute.Orders.href()),
    Order: () => Option.some(CafeRoute.Orders.href()),
    Rewards: () => Option.some(CafeRoute.Rewards.href()),
    Cafes: () => Option.some(CafeRoute.Cafes.href()),
    Details: () => Option.some(CafeRoute.Details.href()),
    Display: () => Option.some(CafeRoute.Display.href()),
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

/** The till takes a moment to answer. */
const SendOrder = Command.make("SendOrder", {}, () =>
  Effect.sleep("1200 millis").pipe(Effect.as(Message.CompletedSendOrder()))
)

/** There is no café behind this demo, so time stands in for it: an order moves on by itself. */
const Advance = Command.make(
  "Advance",
  { args: { id: Schema.String, from: Status, seconds: Schema.Number } },
  ({ from, id, seconds }) => Effect.sleep(`${seconds} seconds`).pipe(Effect.as(Message.AdvancedOrder({ id, from })))
)

/** The Model with one more toast in it. The last three stay. */
const toasting = (model: Model, text: string) => ({
  toasted: model.toasted + 1,
  toasts: Array.takeRight([...model.toasts, { id: model.toasted, text }], 3)
})

const noErrors = { name: null, table: null, code: null, shop: null }

const same = (line: Line, product: string, custom: Model["custom"]): boolean =>
  line.product === product &&
  line.size === custom.size &&
  line.milk === custom.milk &&
  line.note.trim() === custom.note.trim() &&
  line.extras.length === custom.extras.length &&
  line.extras.every((extra) => custom.extras.includes(extra))

const past = (
  id: string,
  date: string,
  time: string,
  shop: string,
  total: number,
  lines: ReadonlyArray<Omit<Line, "key" | "note">>
): Order => ({
  id,
  date,
  time,
  shop,
  total,
  how: "away",
  table: "",
  when: "",
  name: "Mia",
  pay: "card",
  status: "collected",
  free: false,
  lines: lines.map((line, index) => ({ ...line, key: `${id}-${index}`, note: "" }))
})

const setStatus = (orders: ReadonlyArray<Order>, id: string, status: Status): ReadonlyArray<Order> =>
  orders.map((entry) => (entry.id === id ? { ...entry, status } : entry))

const CafeLogic = Component.define({
  name: "Cafe",
  props: Schema.Struct({ route: CafeRoute }),
  model: Model,
  message: Message
}).logic({
  init: ($) => ({
    route: $.props.route,
    behind: 0,
    seen: {},
    scheme: "auto",
    place: "side",
    category: "coffee",
    search: "",
    diet: "",
    custom: { size: "small", milk: "", extras: [], note: "", count: 1 },
    editing: null,
    basket: [],
    serial: 1,
    checkout: {
      how: "away",
      shop: "viadukt",
      when: "",
      name: "Mia",
      table: "",
      code: "",
      tip: 0,
      pay: "card",
      free: false
    },
    promo: null,
    errors: noErrors,
    sending: false,
    orders: [
      past("B38", "2026-12-04", "08:12", "viadukt", 1220, [
        { product: "flat-white", size: "medium", milk: "oat", extras: [], count: 1 },
        { product: "gipfeli", size: "small", milk: "", extras: ["warm"], count: 1 },
        { product: "espresso", size: "small", milk: "", extras: [], count: 1 }
      ]),
      past("B31", "2026-12-01", "15:40", "seefeld", 1230, [
        { product: "matcha", size: "small", milk: "whole", extras: [], count: 1 },
        { product: "carrot", size: "small", milk: "", extras: [], count: 1 }
      ])
    ],
    cancelling: null,
    stamps: 7,
    free: 1,
    profile: { name: "Mia Keller", phone: "079 555 01 42" },
    profileErrors: { name: null, phone: null },
    alerts: { ready: true, offers: false },
    toasts: [],
    toasted: 0
  }),
  update: {
    Navigated: ($, { at, route }) => {
      // A thing opened from the menu starts as it comes. One opened from a line of the basket starts as that line has it.
      const fresh =
        route._tag === "Item"
          ? $.model.editing !== null && $.model.editing.product === route.params.id
            ? {}
            : {
                editing: null,
                custom: Option.match(Data.product(route.params.id), { onNone: () => $.model.custom, onSome: plain })
              }
          : { editing: null }
      const arrived = $.evolve({
        route,
        seen: { ...$.model.seen, [at]: route },
        cancelling: null,
        ...fresh
      })
      // How the view changes.
      // From one place of the navigator to another, it does not move: the new view is there at once.
      // Between two pages under one place, it moves by their order there: on to a later one, back to an earlier one, as the block and the row of pages do.
      // Anywhere else it moves by the history: on when it goes on, back when it goes back.
      const places = groups($.model)
      const placed = (of: CafeRoute) =>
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
    Went: ($, { to }) =>
      $.run(
        (to === "menu"
          ? Navigation.Menu.push()
          : to === "basket"
            ? Navigation.Basket.push()
            : to === "checkout"
              ? Navigation.Checkout.push()
              : Navigation.Orders.push()
        ).pipe(Command.asNoop)
      ),
    ChoseScheme: ($, { scheme }) => $.evolve({ scheme }),
    ChosePlace: ($, { place }) => $.evolve({ place }),

    ChoseCategory: ($, { category }) => $.evolve({ category }),
    TypedSearch: ($, { value }) => $.evolve({ search: value }),
    ChoseDiet: ($, { diet }) => $.evolve({ diet }),

    ChoseSize: ($, { size }) => $.evolve({ custom: (custom) => ({ ...custom, size }) }),
    ChoseMilk: ($, { milk }) => $.evolve({ custom: (custom) => ({ ...custom, milk }) }),
    CheckedExtra: ($, { extra, on }) =>
      $.evolve({
        custom: (custom) => ({
          ...custom,
          extras: on ? [...custom.extras, extra] : custom.extras.filter((other) => other !== extra)
        })
      }),
    TypedNote: ($, { value }) => $.evolve({ custom: (custom) => ({ ...custom, note: value }) }),
    CountedCustom: ($, { count: to }) =>
      $.evolve({ custom: (custom) => ({ ...custom, count: Math.min(most, Math.max(1, to)) }) }),
    AddedToBasket: ($, { product: id }) =>
      pipe(
        Data.product(id),
        Option.filter((product) => product.out !== true),
        Option.match({
          onNone: () => $,
          onSome: (product) => {
            const { basket, custom, editing, serial } = $.model
            const made = { ...custom, note: custom.note.trim() }
            if (editing !== null) {
              return $.evolve({
                editing: null,
                basket: basket.map((line) =>
                  line.key === editing.key ? { ...made, key: line.key, product: id } : line
                ),
                ...toasting($.model, `Changed the ${product.name}`)
              })
                .run(ExpireToast.make({ id: $.model.toasted }))
                .run(Navigation.Basket.push().pipe(Command.asNoop))
            }
            // The same thing asked for the same way is one line with more in it.
            const twin = basket.some((line) => same(line, id, custom))
            return $.evolve({
              serial: serial + 1,
              basket: twin
                ? basket.map((line) =>
                    same(line, id, custom) ? { ...line, count: Math.min(most, line.count + custom.count) } : line
                  )
                : [...basket, { ...made, key: `l${serial}`, product: id }],
              ...toasting($.model, `${custom.count} × ${product.name} in the basket`)
            })
              .run(ExpireToast.make({ id: $.model.toasted }))
              .run(Navigation.Menu.push().pipe(Command.asNoop))
          }
        })
      ),

    CountedLine: ($, { count: to, key }) =>
      $.evolve({
        basket: (basket) =>
          basket.map((line) => (line.key === key ? { ...line, count: Math.min(most, Math.max(1, to)) } : line))
      }),
    RemovedLine: ($, { key }) => $.evolve({ basket: (basket) => basket.filter((line) => line.key !== key) }),
    EditedLine: ($, { key }) =>
      pipe(
        Array.findFirst($.model.basket, (line) => line.key === key),
        Option.match({
          onNone: () => $,
          onSome: (line) =>
            $.evolve({
              editing: { key, product: line.product },
              custom: { size: line.size, milk: line.milk, extras: line.extras, note: line.note, count: line.count }
            }).run(Navigation.Item.push({ params: { id: line.product } }).pipe(Command.asNoop))
        })
      ),
    EmptiedBasket: ($) => $.evolve({ basket: [], promo: null }),

    ChoseHow: ($, { how }) =>
      $.evolve({ checkout: (checkout) => ({ ...checkout, how }), errors: (errors) => ({ ...errors, table: null }) }),
    TypedCheckout: ($, { field, value }) =>
      $.evolve({
        checkout: (checkout) => ({ ...checkout, [field]: value }),
        errors: (errors) => (field === "when" ? errors : { ...errors, [field]: null })
      }),
    ChoseTip: ($, { tip }) => $.evolve({ checkout: (checkout) => ({ ...checkout, tip }) }),
    ChosePay: ($, { pay }) => $.evolve({ checkout: (checkout) => ({ ...checkout, pay }) }),
    CheckedFree: ($, { on }) => $.evolve({ checkout: (checkout) => ({ ...checkout, free: on }) }),
    AppliedCode: ($) => {
      const code = $.model.checkout.code.trim().toUpperCase()
      return code in Data.codes
        ? $.evolve({
            promo: code,
            checkout: (checkout) => ({ ...checkout, code: "" }),
            errors: (errors) => ({ ...errors, code: null })
          })
        : $.evolve({
            errors: (errors) => ({
              ...errors,
              code: code === "" ? "Enter a code." : `“${code}” is not one of our codes. Check how it is spelt.`
            })
          })
    },
    RemovedCode: ($) => $.evolve({ promo: null }),
    SubmittedOrder: ($) => {
      const { basket, checkout, sending } = $.model
      const table = Number(checkout.table.trim())
      const errors = {
        ...noErrors,
        name: checkout.name.trim() === "" ? "Enter a name, so we can call it out when the order is ready." : null,
        table:
          checkout.how === "in" && !(/^\d{1,2}$/.test(checkout.table.trim()) && table >= 1 && table <= 40)
            ? "Enter the number on your table: 1 to 40."
            : null,
        shop: Option.exists(Data.shop(checkout.shop), (shop) => shop.open)
          ? null
          : "This café is closed just now. Choose another."
      }
      return sending || basket.length === 0
        ? $
        : Object.values(errors).some((error) => error !== null)
          ? $.evolve({ errors })
          : $.evolve({ errors, sending: true }).run(SendOrder.make({}))
    },
    CompletedSendOrder: ($) => {
      const { basket, checkout, free, orders } = $.model
      const sums = totals($.model)
      const id = `B${45 + orders.length}`
      const placed: Order = {
        id,
        lines: basket,
        shop: checkout.shop,
        how: checkout.how,
        table: checkout.how === "in" ? checkout.table.trim() : "",
        when: checkout.when,
        name: checkout.name.trim(),
        date: Data.today,
        time: Data.now,
        pay: checkout.pay,
        total: sums.total,
        status: "received",
        free: sums.free > 0
      }
      return $.evolve({
        sending: false,
        basket: [],
        promo: null,
        orders: [placed, ...orders],
        free: sums.free > 0 ? free - 1 : free,
        checkout: { ...checkout, code: "", free: false, table: "" },
        ...toasting($.model, `Order ${id} is with the café`)
      })
        .run(ExpireToast.make({ id: $.model.toasted }))
        .run(Advance.make({ id, from: "received", seconds: 6 }))
        .run(Navigation.Order.push({ params: { id } }).pipe(Command.asNoop))
    },

    AdvancedOrder: ($, { from, id }) =>
      pipe(
        Array.findFirst($.model.orders, (entry) => entry.id === id && entry.status === from),
        Option.match({
          // It was cancelled or collected in the meantime.
          onNone: () => $,
          onSome: () =>
            from === "received"
              ? $.evolve({ orders: (orders) => setStatus(orders, id, "making") }).run(
                  Advance.make({ id, from: "making", seconds: 8 })
                )
              : from === "making"
                ? $.model.alerts.ready
                  ? $.evolve({
                      orders: (orders) => setStatus(orders, id, "ready"),
                      ...toasting($.model, `Order ${id} is ready`)
                    }).run(ExpireToast.make({ id: $.model.toasted }))
                  : $.evolve({ orders: (orders) => setStatus(orders, id, "ready") })
                : $
        })
      ),
    CollectedOrder: ($, { id }) =>
      pipe(
        Array.findFirst($.model.orders, (entry) => entry.id === id && entry.status === "ready"),
        Option.match({
          onNone: () => $,
          onSome: (entry) => {
            // A stamp for each drink. The tenth is a free one.
            const stamps = $.model.stamps + earned(entry.lines)
            const won = Math.floor(stamps / 10)
            const stamped = earned(entry.lines)
            return $.evolve({
              orders: (orders) => setStatus(orders, id, "collected"),
              stamps: stamps % 10,
              free: (free) => free + won,
              ...toasting(
                $.model,
                won > 0
                  ? "Your card is full: the next drink is free"
                  : stamped === 0
                    ? "Enjoy"
                    : `${stamped} ${stamped === 1 ? "stamp" : "stamps"} on your card`
              )
            }).run(ExpireToast.make({ id: $.model.toasted }))
          }
        })
      ),
    AskedCancel: ($, { id }) => $.evolve({ cancelling: id }),
    KeptOrder: ($) => $.evolve({ cancelling: null }),
    CancelledOrder: ($) =>
      pipe(
        Array.findFirst($.model.orders, (entry) => entry.id === $.model.cancelling && entry.status === "received"),
        Option.match({
          // The café has started on it: too late.
          onNone: () => $.evolve({ cancelling: null }),
          onSome: (entry) =>
            $.evolve({
              cancelling: null,
              orders: (orders) => setStatus(orders, entry.id, "cancelled"),
              free: (free) => (entry.free ? free + 1 : free),
              ...toasting(
                $.model,
                entry.pay === "counter"
                  ? `Order ${entry.id} cancelled`
                  : `Order ${entry.id} cancelled. ${Data.francs(entry.total)} is on its way back to you.`
              )
            }).run(ExpireToast.make({ id: $.model.toasted }))
        })
      ),
    OrderedAgain: ($, { id }) =>
      pipe(
        Array.findFirst($.model.orders, (entry) => entry.id === id),
        Option.match({
          onNone: () => $,
          onSome: (entry) => {
            const there = entry.lines.filter((line) =>
              Option.exists(Data.product(line.product), (product) => product.out !== true)
            )
            const filled = $.evolve({
              serial: (serial) => serial + there.length,
              basket: there.map((line, index) => ({ ...line, key: `l${$.model.serial + index}` })),
              ...toasting(
                $.model,
                there.length < entry.lines.length
                  ? "In the basket, except what has run out today"
                  : `Order ${id} is in the basket again`
              )
            })
            return filled
              .run(ExpireToast.make({ id: $.model.toasted }))
              .run(Navigation.Basket.push().pipe(Command.asNoop))
          }
        })
      ),

    ChoseShop: ($, { shop }) =>
      pipe(
        Data.shop(shop),
        Option.match({
          onNone: () => $,
          onSome: (chosen) =>
            $.evolve({
              checkout: (checkout) => ({ ...checkout, shop }),
              errors: (errors) => ({ ...errors, shop: null }),
              ...toasting($.model, `Your orders now go to ${chosen.name}`)
            }).run(ExpireToast.make({ id: $.model.toasted }))
        })
      ),

    TypedProfile: ($, { field, value }) =>
      $.evolve({
        profile: (profile) => ({ ...profile, [field]: value }),
        profileErrors: (errors) => ({ ...errors, [field]: null })
      }),
    SubmittedProfile: ($) => {
      const { profile } = $.model
      const errors = {
        name: profile.name.trim() === "" ? "Enter your name." : null,
        phone:
          profile.phone.trim() === "" || /^\+?\d[\d ]{8,}$/.test(profile.phone.trim())
            ? null
            : "Enter a phone number, such as 079 555 01 42, or leave it empty."
      }
      return errors.name !== null || errors.phone !== null
        ? $.evolve({ profileErrors: errors })
        : $.evolve({ profileErrors: errors, ...toasting($.model, "Your details are saved") }).run(
            ExpireToast.make({ id: $.model.toasted })
          )
    },
    SwitchedAlert: ($, { alert, on }) => $.evolve({ alerts: (all) => ({ ...all, [alert]: on }) }),

    CopiedText: ($, { text, what }) => $.run(CopyText.make({ text, what })),
    Toasted: ($, { text }) => $.evolve(toasting($.model, text)).run(ExpireToast.make({ id: $.model.toasted })),
    DismissedToast: ($, { id }) => $.evolve({ toasts: (toasts) => toasts.filter((toast) => toast.id !== id) })
  },
  subscriptions: ($) => [
    Router.subscription(CafeRoute, $.model.route, (route, location) =>
      Message.Navigated({ route, at: location.index })
    ),
    place
  ],
  head: () => [Head.title("Bohne")]
})

const nowhere: Page = {
  title: "Nowhere",
  lead: "There is nothing at this address. Every page there is, is in the navigator.",
  body: []
}

const pageOf = (s: S, model: Model): Page =>
  CafeRoute.match(model.route, {
    Menu: () => menu(s, model),
    Item: ({ params }) => Option.getOrElse(item(s, model, params.id), () => nowhere),
    Basket: () => basket(s, model),
    Checkout: () => checkout(s, model),
    Orders: () => orders(s, model),
    Order: ({ params }) => Option.getOrElse(order(s, model, params.id), () => nowhere),
    Rewards: () => rewards(s, model),
    Cafes: () => cafes(s, model),
    Details: () => details(s, model),
    Display: () => display(s, model),
    NotFound: () => nowhere
  })

/*
 * A café to order from, in one frame: the navigator has the places of the app,
 * each one press away, and beside it is the page. A page the navigator names starts
 * with what is on it; any other has its name in large type first. The café's theme is a coffee brown, and all of it is in that.
 * Nobody signs in: the card and the name are already here.
 */
export const Cafe = Ui.component(
  CafeLogic,
  (s, model) => {
    const all = groups(model)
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
          label: "Bohne",
          brand: { name: "Bohne", icon: "local-cafe" },
          // The one thing the app is most for, at the end of the navigator.
          action: { label: "Basket", icon: "shopping-bag", href: CafeRoute.Basket.href() },
          place: model.place,
          home: { label: "Home", href: CafeRoute.Menu.href() },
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
  },
  // The café's coffee brown. Every page and every place is in it.
  { head: () => [Standard.theme("#a0522d")] }
)

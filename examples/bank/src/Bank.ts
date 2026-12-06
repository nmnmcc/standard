import { Standard, Ui } from "@nmnmcc/standard"
import { Array, Effect, Option, pipe, Schema, Stream } from "effect"
import { Command, Component, Head, Router, Subscription } from "effect/ui"
import * as Data from "./data.ts"
import { Message, Model, type Page, type S, target } from "./model.ts"
import { account, goals } from "./pages/accounts.ts"
import { card } from "./pages/cards.ts"
import { insights, overview } from "./pages/home.ts"
import { payees, scheduled, transfer } from "./pages/payments.ts"
import { display, help, profile, security } from "./pages/settings.ts"
import { signIn } from "./pages/signIn.ts"
import { BankRoute } from "./routes.ts"

const Navigation = Router.navigable(BankRoute)

/**
 * Where the tab's history is, counted from the entry the app was opened
 * in: the Router numbers its entries from there. It says so at the start
 * as well, which matters after a reload in the middle of the history.
 */
const place = Subscription.make(
  "bank/place",
  Stream.unwrap(
    Effect.map(Router.Router, (router) =>
      router.changes.pipe(Stream.map((location) => Message.Placed({ behind: location.index })))
    )
  )
)

/** Everywhere there is to go: the groups of the navigator and their places, top to bottom. The canvas runs the same way. */
const groups = (model: Model) =>
  [
    {
      label: "Home",
      icon: "home",
      colour: "red",
      links: [
        { label: "Overview", icon: "dashboard", href: BankRoute.Overview.href() },
        { label: "Insights", icon: "bar-chart", href: BankRoute.Insights.href() }
      ]
    },
    {
      label: "Accounts",
      icon: "account-balance",
      colour: "blue",
      links: [
        ...model.accounts.map((entry) => ({
          label: entry.name,
          icon: entry.icon,
          href: BankRoute.Account.href({ params: { id: entry.id } })
        })),
        { label: "Goals", icon: "flag", href: BankRoute.Goals.href() }
      ]
    },
    {
      label: "Payments",
      icon: "payments",
      colour: "green",
      links: [
        { label: "Transfer", icon: "send", href: BankRoute.Transfer.href() },
        { label: "Payees", icon: "group", href: BankRoute.Payees.href() },
        { label: "Scheduled", icon: "schedule", href: BankRoute.Scheduled.href() }
      ]
    },
    {
      label: "Cards",
      icon: "credit-card",
      colour: "purple",
      links: model.cards.map((entry) => ({
        label: entry.name,
        icon: "credit-card",
        href: BankRoute.Card.href({ params: { id: entry.id } })
      }))
    },
    {
      label: "Settings",
      icon: "settings",
      colour: "teal",
      links: [
        { label: "Profile", icon: "person", href: BankRoute.Profile.href() },
        { label: "Security", icon: "shield", href: BankRoute.Security.href() },
        { label: "Display", icon: "palette", href: BankRoute.Display.href() },
        { label: "Help", icon: "help", href: BankRoute.Help.href() }
      ]
    }
  ] as const satisfies ReadonlyArray<{
    readonly label: string
    readonly icon: Standard.Icon
    readonly colour: Standard.Colour
    readonly links: ReadonlyArray<{ readonly label: string; readonly icon: Standard.Icon; readonly href: string }>
  }>

const hrefOf = (route: BankRoute): Option.Option<string> =>
  BankRoute.match(route, {
    Overview: () => Option.some(BankRoute.Overview.href()),
    Insights: () => Option.some(BankRoute.Insights.href()),
    Account: ({ params }) => Option.some(BankRoute.Account.href({ params })),
    Goals: () => Option.some(BankRoute.Goals.href()),
    Transfer: () => Option.some(BankRoute.Transfer.href()),
    Payees: () => Option.some(BankRoute.Payees.href()),
    Scheduled: () => Option.some(BankRoute.Scheduled.href()),
    Card: ({ params }) => Option.some(BankRoute.Card.href({ params })),
    Profile: () => Option.some(BankRoute.Profile.href()),
    Security: () => Option.some(BankRoute.Security.href()),
    Display: () => Option.some(BankRoute.Display.href()),
    Help: () => Option.some(BankRoute.Help.href()),
    NotFound: () => Option.none()
  })

/**
 * The canvas, drawn the way the navigator is: its groups along the line,
 * and the places of each from the top down. The addresses are the ones
 * people expect, and say none of this, so it is said here. The accounts
 * and the cards are in the order the route table has their ids in.
 */
const Canvas = Standard.canvas(BankRoute, [
  ["Overview", "Insights"],
  ["Account", "Goals"],
  ["Transfer", "Payees", "Scheduled"],
  ["Card"],
  ["Profile", "Security", "Display", "Help"]
])

/** The way the window will move when back is pressed: to the page before this one in the tab's history, if it has been seen. */
const wayBack = (model: Model): ReadonlyArray<Standard.Travel> => {
  const before = model.seen[model.behind - 1]
  return before === undefined ? [] : Canvas.travel(model.route, before)
}

const blankDraft = { from: "everyday", to: "", amount: "", reference: "", date: Data.today, repeat: false }

/** The clipboard isn't always there to write to: a page opened from disk has none. Either way, it says what happened. */
const CopyText = Command.make("CopyText", { args: { what: Schema.String, text: Schema.String } }, ({ text, what }) =>
  Effect.tryPromise(() => navigator.clipboard.writeText(text)).pipe(
    Effect.match({
      onFailure: () => Message.Toasted({ text: `Couldn’t copy the ${what}` }),
      onSuccess: () => Message.Toasted({ text: `Copied the ${what}` })
    })
  )
)

/** The bank takes a moment to answer. This demo has no bank behind it, so it waits instead. */
const SendPayment = Command.make("SendPayment", {}, () =>
  Effect.sleep("1500 millis").pipe(Effect.as(Message.CompletedSendPayment()))
)

const LoadMessages = Command.make("LoadMessages", {}, () =>
  Effect.sleep("1200 millis").pipe(Effect.as(Message.CompletedLoadMessages()))
)

/** A toast confirms one thing and then leaves. */
const ExpireToast = Command.make("ExpireToast", { args: { id: Schema.Number } }, ({ id }) =>
  Effect.sleep("5 seconds").pipe(Effect.as(Message.DismissedToast({ id })))
)

/** The Model with one more toast in it. The last three stay: a pile of them confirms nothing. */
const toasting = (model: Model, text: string) => ({
  toasted: model.toasted + 1,
  toasts: Array.takeRight([...model.toasts, { id: model.toasted, text }], 3)
})

const change = <A extends { readonly id: string }>(
  items: ReadonlyArray<A>,
  id: string,
  f: (item: A) => A
): ReadonlyArray<A> => items.map((item) => (item.id === id ? f(item) : item))

const BankLogic = Component.define({
  name: "Bank",
  props: Schema.Struct({ route: BankRoute }),
  model: Model,
  message: Message
}).logic({
  init: ($) => ({
    route: $.props.route,
    signedIn: false,
    customer: "",
    pin: "",
    signInError: null,
    pane: null,
    behind: 0,
    seen: {},
    group: null,
    scheme: "auto",
    place: "side",
    hidden: false,
    accounts: Data.accounts,
    transactions: Data.transactions,
    payees: Data.payees,
    orders: Data.orders,
    cards: Data.cards,
    goals: Data.goals,
    serial: 1,
    tab: "transactions",
    flow: "all",
    search: "",
    page: 1,
    opened: null,
    period: "2026-12",
    draft: blankDraft,
    step: "details",
    draftErrors: { to: null, amount: null },
    adding: false,
    payee: { name: "", iban: "" },
    payeeErrors: { name: null, iban: null },
    removing: null,
    reporting: null,
    profile: {
      name: "Mia Keller",
      email: "mia.keller@example.ch",
      phone: "+41 79 555 01 42",
      address: "Josefstrasse 84\n8005 Zürich"
    },
    profileError: null,
    alerts: { payments: true, low: true, news: false },
    biometrics: true,
    messages: "unread",
    toasts: [],
    toasted: 0
  }),
  update: {
    Navigated: ($, { at, route }) => {
      // What was open or typed on the page being left stays there.
      const arrived = $.evolve({
        route,
        seen: { ...$.model.seen, [at]: route },
        group: null,
        opened: null,
        search: "",
        page: 1,
        flow: "all",
        tab: "transactions"
      })
      return $.model.pane !== null && $.model.pane !== "docked"
        ? // The window was over at the navigator, or the navigator hung over the page. Its leaving is the transition: the page has changed by then.
          arrived.evolve({ pane: null })
        : // The navigator stays as it is, and the window moves down the canvas to a later page, and up it to an earlier one.
          // A menu along the top closes, which moves nothing.
          arrived
            .evolve({ pane: (pane) => (pane === "menu" ? null : pane) })
            .viewTransition(Canvas.travel($.model.route, route))
    },
    // The entry is this page's: the same page can be at more than one, and a reload starts with none of them seen.
    Placed: ($, { behind }) => $.evolve({ behind, seen: { ...$.model.seen, [behind]: $.model.route } }),
    // The route comes back through the subscription, as it does for the browser's own button.
    WentBack: ($) => $.run(Router.Back.make({}).pipe(Command.asNoop)),
    ToggledPane: ($, { as, open }) => $.evolve({ pane: open ? as : null }),
    // Pressing a group opens the navigator: closed, it has no room to show the group's places.
    ShowedGroup: ($, { as, index }) => $.evolve({ group: index, pane: (pane) => pane ?? as }),

    TypedSignIn: ($, { field, value }) => $.evolve({ [field]: value, signInError: null }),
    SubmittedSignIn: ($) =>
      $.model.customer.trim() !== "" && /^\d{6}$/.test($.model.pin)
        ? $.evolve({ signedIn: true, pin: "", signInError: null }).viewTransition(["forward"])
        : $.evolve({ signInError: "Enter your customer number and your six-digit PIN." }),
    SignedOut: ($) =>
      $.evolve({ signedIn: false, pane: null, group: null, toasts: [] })
        .viewTransition(["back"])
        .run(Navigation.Overview.push().pipe(Command.asNoop)),

    ChoseScheme: ($, { scheme }) => $.evolve({ scheme }),
    // A navigator moved to another edge is closed there.
    ChosePlace: ($, { place }) => $.evolve({ place, pane: null }),
    SwitchedHidden: ($, { on }) => $.evolve({ hidden: on }),

    ChoseTab: ($, { tab }) => $.evolve({ tab }),
    ChoseFlow: ($, { flow }) => $.evolve({ flow, page: 1 }),
    TypedSearch: ($, { value }) => $.evolve({ search: value, page: 1 }),
    ChosePage: ($, { page }) => $.evolve({ page }),
    OpenedTransaction: ($, { id }) => $.evolve({ opened: id }),
    ClosedTransaction: ($) => $.evolve({ opened: null }),
    CopiedText: ($, { text, what }) => $.run(CopyText.make({ text, what })),

    ChosePeriod: ($, { period }) => $.evolve({ period }),

    TypedDraft: ($, { field, value }) =>
      $.evolve({
        draft: (draft) => ({ ...draft, [field]: value }),
        draftErrors: (errors) => ({
          to: field === "to" || field === "from" ? null : errors.to,
          amount: field === "amount" || field === "from" ? null : errors.amount
        })
      }),
    CheckedRepeat: ($, { on }) => $.evolve({ draft: (draft) => ({ ...draft, repeat: on }) }),
    SubmittedDraft: ($) => {
      const { draft } = $.model
      const from = Array.findFirst($.model.accounts, (entry) => entry.id === draft.from)
      const to = Option.isNone(target($.model, draft.to))
        ? "Choose who to pay."
        : draft.to === `account:${draft.from}`
          ? "Choose an account other than the one the money comes from."
          : null
      const amount = pipe(
        Data.parseAmount(draft.amount),
        Option.filter((rappen) => rappen > 0),
        Option.match({
          onNone: () => "Enter an amount, such as 120.50.",
          onSome: (rappen) =>
            pipe(
              from,
              Option.filter((entry) => rappen > entry.balance),
              Option.map((entry) => `That is more than the ${Data.money(entry.balance)} in ${entry.name}.`),
              Option.getOrNull
            )
        })
      )
      return to === null && amount === null
        ? $.evolve({ step: "confirm", draftErrors: { to, amount } })
        : $.evolve({ draftErrors: { to, amount } })
    },
    CancelledDraft: ($) => ($.model.step === "confirm" ? $.evolve({ step: "details" }) : $),
    ConfirmedDraft: ($) => ($.model.step === "confirm" ? $.evolve({ step: "sending" }).run(SendPayment.make()) : $),
    CompletedSendPayment: ($) => {
      const { draft, serial } = $.model
      return pipe(
        Option.all({ to: target($.model, draft.to), amount: Data.parseAmount(draft.amount) }),
        Option.filter(() => $.model.step === "sending"),
        Option.match({
          onNone: () => $,
          onSome: ({ amount, to }) => {
            const fromName = pipe(
              Array.findFirst($.model.accounts, (entry) => entry.id === draft.from),
              Option.match({ onNone: () => "", onSome: (entry) => entry.name })
            )
            const out: Data.Transaction = {
              id: `n${serial}`,
              account: draft.from,
              date: draft.date,
              party: to.name,
              category: "Transfer",
              amount: -amount,
              reference: draft.reference,
              // Money between your own accounts is there at once. Money to someone else is booked overnight.
              pending: Option.isNone(to.own)
            }
            const back = Option.match(to.own, {
              onNone: () => [],
              onSome: (id): ReadonlyArray<Data.Transaction> => [
                { ...out, id: `n${serial + 1}`, account: id, party: fromName, amount, pending: false }
              ]
            })
            const order: ReadonlyArray<Data.Order> = draft.repeat
              ? [
                  {
                    id: `n${serial + 2}`,
                    payee: to.name,
                    from: draft.from,
                    amount,
                    every: "Every month",
                    next: Data.nextMonth(draft.date),
                    active: true
                  }
                ]
              : []
            return $.evolve({
              step: "sent",
              serial: serial + 3,
              accounts: (accounts) =>
                accounts.map((entry) =>
                  entry.id === draft.from
                    ? { ...entry, balance: entry.balance - amount }
                    : Option.contains(to.own, entry.id)
                      ? { ...entry, balance: entry.balance + amount }
                      : entry
                ),
              transactions: (transactions) => [out, ...back, ...transactions],
              orders: (orders) => [...orders, ...order],
              ...toasting($.model, `${Data.money(amount)} sent to ${to.name}`)
            }).run(ExpireToast.make({ id: $.model.toasted }))
          }
        })
      )
    },
    StartedAgain: ($) =>
      $.evolve({
        step: "details",
        draft: { ...blankDraft, from: $.model.draft.from },
        draftErrors: { to: null, amount: null }
      }),
    PaidPayee: ($, { id }) =>
      $.evolve({
        step: "details",
        draft: { ...blankDraft, to: `payee:${id}` },
        draftErrors: { to: null, amount: null }
      }).run(Navigation.Transfer.push().pipe(Command.asNoop)),
    RepeatedTransaction: ($, { id }) =>
      pipe(
        Array.findFirst($.model.transactions, (entry) => entry.id === id),
        Option.match({
          onNone: () => $,
          onSome: (entry) =>
            $.evolve({
              step: "details",
              opened: null,
              draftErrors: { to: null, amount: null },
              draft: {
                ...blankDraft,
                from: entry.account,
                // Whoever it went to, if they are still someone this account can pay.
                to: pipe(
                  Array.findFirst($.model.payees, (payee) => payee.name === entry.party),
                  Option.map((payee) => `payee:${payee.id}`),
                  Option.orElse(() =>
                    pipe(
                      Array.findFirst($.model.accounts, (other) => other.name === entry.party),
                      Option.map((other) => `account:${other.id}`)
                    )
                  ),
                  Option.getOrElse(() => "")
                ),
                amount: (Math.abs(entry.amount) / 100).toFixed(2),
                reference: entry.reference
              }
            }).run(Navigation.Transfer.push().pipe(Command.asNoop))
        })
      ),

    OpenedAddPayee: ($) =>
      $.evolve({ adding: true, payee: { name: "", iban: "" }, payeeErrors: { name: null, iban: null } }),
    ClosedAddPayee: ($) => $.evolve({ adding: false }),
    TypedPayee: ($, { field, value }) =>
      $.evolve({
        payee: (payee) => ({ ...payee, [field]: value }),
        payeeErrors: (errors) => ({ ...errors, [field]: null })
      }),
    SubmittedPayee: ($) => {
      const name = $.model.payee.name.trim()
      const iban = Data.parseIban($.model.payee.iban)
      const errors = {
        name: name === "" ? "Enter the name on the account." : null,
        iban: Option.isNone(iban)
          ? "Enter a Swiss IBAN: CH, then 19 more letters and digits."
          : $.model.payees.some((entry) => Option.contains(iban, entry.iban))
            ? "You already have a payee with this IBAN."
            : null
      }
      return Option.match(
        Option.filter(iban, () => errors.name === null && errors.iban === null),
        {
          onNone: () => $.evolve({ payeeErrors: errors }),
          onSome: (iban) =>
            $.evolve({
              adding: false,
              serial: (serial) => serial + 1,
              payees: (payees) => [...payees, { id: `n${$.model.serial}`, name, iban }],
              ...toasting($.model, `${name} added to your payees`)
            }).run(ExpireToast.make({ id: $.model.toasted }))
        }
      )
    },
    AskedRemovePayee: ($, { id }) => $.evolve({ removing: id }),
    CancelledRemovePayee: ($) => $.evolve({ removing: null }),
    ConfirmedRemovePayee: ($) =>
      $.evolve({
        removing: null,
        payees: (payees) => payees.filter((entry) => entry.id !== $.model.removing),
        // A payment being written to them has no one to go to.
        draft: (draft) => (draft.to === `payee:${$.model.removing}` ? { ...draft, to: "" } : draft)
      }),

    SwitchedOrder: ($, { id, on }) =>
      $.evolve({ orders: (orders) => change(orders, id, (entry) => ({ ...entry, active: on })) }),

    SwitchedCard: ($, { id, on, setting }) =>
      $.evolve({ cards: (cards) => change(cards, id, (entry) => ({ ...entry, [setting]: on })) }),
    SlidCardLimit: ($, { id, value }) =>
      $.evolve({ cards: (cards) => change(cards, id, (entry) => ({ ...entry, limit: value })) }),
    AskedReportCard: ($, { id }) => $.evolve({ reporting: id }),
    CancelledReportCard: ($) => $.evolve({ reporting: null }),
    ConfirmedReportCard: ($) =>
      $.evolve({
        reporting: null,
        cards: (cards) =>
          cards.map((entry) => (entry.id === $.model.reporting ? { ...entry, blocked: true, frozen: true } : entry))
      }),

    AddedToGoal: ($, { amount, id }) =>
      pipe(
        Array.findFirst($.model.accounts, (entry) => entry.id === "savings"),
        // Only what is in Savings and not yet set aside for another goal.
        Option.filter((entry) => entry.balance - $.model.goals.reduce((sum, goal) => sum + goal.saved, 0) >= amount),
        Option.match({
          onNone: () => $,
          onSome: () =>
            $.evolve({
              goals: (all) =>
                change(all, id, (entry) => ({ ...entry, saved: Math.min(entry.target, entry.saved + amount) }))
            })
        })
      ),

    TypedProfile: ($, { field, value }) =>
      $.evolve({ profile: (fields) => ({ ...fields, [field]: value }), profileError: null }),
    SubmittedProfile: ($) =>
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test($.model.profile.email)
        ? $.evolve({ profileError: null, ...toasting($.model, "Profile saved") }).run(
            ExpireToast.make({ id: $.model.toasted })
          )
        : $.evolve({ profileError: "Enter an email address, such as name@example.ch." }),
    SwitchedAlert: ($, { alert, on }) => $.evolve({ alerts: (alerts) => ({ ...alerts, [alert]: on }) }),
    SwitchedBiometrics: ($, { on }) => $.evolve({ biometrics: on }),
    RequestedMessages: ($) =>
      $.model.messages === "unread" ? $.evolve({ messages: "loading" }).run(LoadMessages.make()) : $,
    CompletedLoadMessages: ($) => $.evolve({ messages: "loaded" }),

    Toasted: ($, { text }) => $.evolve(toasting($.model, text)).run(ExpireToast.make({ id: $.model.toasted })),
    DismissedToast: ($, { id }) => $.evolve({ toasts: (toasts) => toasts.filter((toast) => toast.id !== id) })
  },
  subscriptions: ($) => [
    Router.subscription(BankRoute, $.model.route, (route, location) =>
      Message.Navigated({ route, at: location.index })
    ),
    place
  ],
  head: () => [Head.title("Quartier Bank")]
})

const nowhere: Page = {
  title: "Nowhere",
  lead: "There is nothing at this address. Every page there is, is in the navigator.",
  body: []
}

const pageOf = (s: S, model: Model): Page =>
  BankRoute.match(model.route, {
    Overview: () => overview(s, model),
    Insights: () => insights(s, model),
    Account: ({ params }) => Option.getOrElse(account(s, model, params.id), () => nowhere),
    Goals: () => goals(s, model),
    Transfer: () => transfer(s, model),
    Payees: () => payees(s, model),
    Scheduled: () => scheduled(s, model),
    Card: ({ params }) => Option.getOrElse(card(s, model, params.id), () => nowhere),
    Profile: () => profile(s, model),
    Security: () => security(s, model),
    Display: () => display(s, model),
    Help: () => help(s, model),
    NotFound: () => nowhere
  })

/*
 * The whole bank in one frame: the navigator holds everywhere there is to
 * go, and beside it is the page, whose header is a block of its group's
 * colour. Until someone signs in, there is only the door.
 */
export const Bank = Ui.component(BankLogic, (s, model) => {
  if (!model.signedIn) return s.page({ accent: "red", scheme: model.scheme }, ...signIn(s, model))

  const all = groups(model)
  const here = hrefOf(model.route)
  // The group this page is in, unless another group has been pressed since arriving.
  const at = pipe(
    Array.findFirstIndex(all, (group) => group.links.some((link) => Option.contains(here, link.href))),
    Option.getOrElse(() => 0)
  )
  const page = pageOf(s, model)

  return s.page(
    { accent: all[at]?.colour ?? "red", scheme: model.scheme },
    s.navigator(
      {
        label: "Quartier Bank",
        brand: { name: "Quartier", icon: "account-balance", colour: "red" },
        // Back goes to the page before this one, and its arrow points the way the window will move to it, if that was a page of the app.
        back: { label: "Back", onPress: Message.WentBack(), disabled: model.behind === 0, travel: wayBack(model) },
        shown: model.group ?? at,
        onShow: (index, as) => Message.ShowedGroup({ index, as }),
        place: model.place,
        open: model.pane !== null,
        toggle: { label: "Menu", onToggle: (open, as) => Message.ToggledPane({ open, as }) },
        groups: all.map((group) => ({
          ...group,
          links: group.links.map((link) => ({ ...link, current: Option.contains(here, link.href) }))
        }))
      },
      s.stack(
        { gap: 0 },
        // Where you are: the name of the page, on its group's colour.
        s.section(
          { as: "header", tone: "accent", pad: 6, gap: 4 },
          s.grid(
            { align: "start" },
            s.col(
              { span: 8, gap: 3 },
              page.trail !== undefined && s.trail({ label: "You are here", steps: page.trail, here: page.title }),
              s.text("display", page.title),
              page.lead !== undefined && s.text("lead", page.lead)
            ),
            s.col(
              { span: 4 },
              s.menu({
                name: "customer",
                label: model.profile.name,
                items: [
                  {
                    label: model.hidden ? "Show balances" : "Hide balances",
                    icon: model.hidden ? "visibility" : "visibility-off",
                    onPress: Message.SwitchedHidden({ on: !model.hidden })
                  },
                  { label: "Sign out", icon: "logout", onPress: Message.SignedOut() }
                ]
              })
            )
          )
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

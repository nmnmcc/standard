import { Array, Option, Order, pipe } from "effect"
import * as Data from "../data.ts"
import { Message, type Model, type Page, type S } from "../model.ts"
import { EstateRoute } from "../routes.ts"

export const viewings = (s: S, model: Model): Page => {
  const booked = pipe(
    model.viewings,
    Array.sortBy(Order.mapInput(Order.String, (viewing: Data.Viewing) => `${viewing.date} ${viewing.time}`))
  )
  const cancelling = pipe(
    Option.fromNullishOr(model.cancelling),
    Option.flatMap((id) => Array.findFirst(model.viewings, (viewing) => viewing.id === id))
  )
  return {
    title: "Viewings",
    lead:
      booked.length === 0
        ? "No viewings booked."
        : `${booked.length} ${booked.length === 1 ? "viewing" : "viewings"} booked.`,
    body: [
      s.route({
        label: "From a viewing to a home",
        axis: "horizontal",
        colour: "blue",
        at: booked.some((viewing) => viewing.confirmed) ? 1 : 0,
        stops: [
          { name: "Asked for" },
          { name: "Confirmed", note: "By the agent" },
          { name: "Viewing" },
          { name: "Offer" }
        ]
      }),
      booked.length === 0
        ? s.notice(
            { title: "Nothing in the diary" },
            s.text(
              "body",
              "Open a home and book a viewing: it is listed here with its day and its time. ",
              s.link({ href: EstateRoute.Search.href() }, "Find a home")
            )
          )
        : s.list(
            { marker: "none", ruled: true },
            ...booked.flatMap((viewing) =>
              pipe(
                Array.findFirst(Data.listings, (listing) => listing.id === viewing.home),
                Option.map((listing) =>
                  s.item(
                    { actions: [{ label: "Cancel", icon: "close", onPress: Message.AskedCancel({ id: viewing.id }) }] },
                    s.grid(
                      { align: "start" },
                      s.col(
                        { span: 6, gap: 0 },
                        s.text(
                          "body",
                          s.link({ href: EstateRoute.Home.href({ params: { id: listing.id } }) }, listing.title)
                        ),
                        s.text("caption", listing.address)
                      ),
                      s.col(
                        { span: 6, gap: 0 },
                        s.text("body", s.em("strong", `${Data.day(viewing.date)}, ${viewing.time}`)),
                        s.text(
                          "body",
                          viewing.confirmed
                            ? s.tag({ colour: "green", icon: "check" }, "Confirmed")
                            : s.tag({ icon: "schedule" }, "Waiting for the agent")
                        )
                      )
                    )
                  )
                ),
                Array.fromOption
              )
            )
          ),
      s.dialog(
        {
          open: Option.isSome(cancelling),
          alert: true,
          title: "Cancel this viewing?",
          close: { label: "Close", onPress: Message.KeptViewing() },
          actions: [
            { label: "Keep it", onPress: Message.KeptViewing() },
            { primary: true, label: "Cancel viewing", icon: "close", onPress: Message.CancelledViewing() }
          ]
        },
        s.text(
          "body",
          Option.match(cancelling, {
            onNone: () => "",
            onSome: (viewing) =>
              `${Data.day(viewing.date)} at ${viewing.time}. The time goes back to the agent's diary, and someone else may take it.`
          })
        )
      )
    ]
  }
}

export const agents = (s: S, model: Model): Page => {
  const asking = pipe(
    Option.fromNullishOr(model.asking),
    Option.flatMap((id) => Array.findFirst(Data.agents, (agent) => agent.id === id))
  )
  return {
    title: "Agents",
    lead: "Four people, who each know their streets.",
    body: [
      s.grid(
        {},
        ...Data.agents.map((agent) =>
          s.col(
            { span: 6, fill: true },
            s.card(
              {
                gap: 3,
                actions: [
                  {
                    primary: true,
                    label: "Ask a question",
                    icon: "mail",
                    onPress: Message.OpenedQuestion({ agent: agent.id })
                  }
                ]
              },
              s.text("heading", s.avatar({ name: agent.name }), " ", agent.name),
              s.facts(
                { beside: true },
                { name: "Looks after", value: agent.role },
                { name: "Office", value: agent.city },
                { name: "Phone", value: agent.phone },
                { name: "Speaks", value: agent.languages.join(", ") },
                { name: "Homes", value: String(Data.listings.filter((listing) => listing.agent === agent.id).length) }
              )
            )
          )
        )
      ),
      s.sheet(
        {
          open: Option.isSome(asking),
          title: Option.match(asking, { onNone: () => "", onSome: (agent) => `Ask ${agent.name}` }),
          close: { label: "Close", onPress: Message.ClosedQuestion() }
        },
        s.form(
          { onSubmit: Message.SubmittedQuestion(), gap: 4 },
          s.textarea({
            name: "question",
            label: "Your question",
            value: model.question,
            onInput: (value) => Message.TypedQuestion({ value }),
            placeholder: "Which home is it about, and what would you like to know?",
            hint: "You get an answer within one working day.",
            error: model.questionError
          }),
          s.button({ type: "submit", icon: "send" }, "Send")
        )
      )
    ]
  }
}

import { Ui } from "@nmnmcc/standard"
import { Array, Option, pipe, Schema } from "effect"
import { Component, Head, UiSchema } from "effect/ui"

const View = Schema.Literals(["departures", "lines", "settings"])
const Bound = Schema.Literals(["all", "north", "south"])

const StationMessage = UiSchema.TaggedEnum({
  ChoseView: { view: View },
  ChoseBound: { bound: Bound },
  SwitchedStepFree: { on: Schema.Boolean },
  CheckedAlerts: { on: Schema.Boolean },
  OpenedDeparture: { index: Schema.Number },
  ChoseStop: { index: Schema.Number },
  ClosedDeparture: {},
  DismissedNotice: {}
})

const StationLogic = Component.define({
  name: "Station",
  model: Schema.Struct({
    view: View,
    bound: Bound,
    stepFree: Schema.Boolean,
    alerts: Schema.Boolean,
    notice: Schema.Boolean,
    departure: Schema.NullOr(Schema.Number),
    stop: Schema.Number
  }),
  message: StationMessage
}).logic({
  init: () => ({
    view: "departures",
    bound: "all",
    stepFree: false,
    alerts: true,
    notice: true,
    departure: null,
    stop: 2
  }),
  update: {
    ChoseView: ($, { view }) => $.evolve({ view }),
    ChoseBound: ($, { bound }) => $.evolve({ bound }),
    SwitchedStepFree: ($, { on }) => $.evolve({ stepFree: on }),
    CheckedAlerts: ($, { on }) => $.evolve({ alerts: on }),
    OpenedDeparture: ($, { index }) => $.evolve({ departure: index, stop: 2 }),
    ChoseStop: ($, { index }) => $.evolve({ stop: index }),
    ClosedDeparture: ($) => $.evolve({ departure: null }),
    DismissedNotice: ($) => $.evolve({ notice: false })
  },
  head: () => [Head.title("Marktplatz — Standard UI")]
})

const lines = [
  { id: "2", colour: "red", name: "Ring", every: "4" },
  { id: "4", colour: "green", name: "Hafen – Depot", every: "6" },
  { id: "7", colour: "blue", name: "Universität", every: "8" },
  { id: "N", colour: "purple", name: "Night", every: "30" }
] as const

const departures = [
  { id: "4", colour: "green", to: "Hafen", bound: "north", platform: "1", minutes: "2", stepFree: true, late: false },
  {
    id: "2",
    colour: "red",
    to: "Ring via Oper",
    bound: "south",
    platform: "3",
    minutes: "3",
    stepFree: true,
    late: false
  },
  {
    id: "7",
    colour: "blue",
    to: "Universität",
    bound: "north",
    platform: "2",
    minutes: "5",
    stepFree: false,
    late: true
  },
  { id: "4", colour: "green", to: "Depot", bound: "south", platform: "4", minutes: "8", stepFree: true, late: false },
  {
    id: "2",
    colour: "red",
    to: "Ring via Zoo",
    bound: "north",
    platform: "1",
    minutes: "11",
    stepFree: false,
    late: false
  }
] as const

const stops = [
  { name: "Depot" },
  { name: "Bahnhof", note: "Change for 2 and 7" },
  { name: "Marktplatz", note: "You are here" },
  { name: "Oper" },
  { name: "Hafen", note: "Ferries" }
]

// Layout is the grid of the language. What a person does is a component.
export const Station = Ui.component(StationLogic, (s, model) => {
  const shown = departures.filter(
    (departure) => (model.bound === "all" || departure.bound === model.bound) && (!model.stepFree || departure.stepFree)
  )
  const open = pipe(
    Option.fromNullishOr(model.departure),
    Option.flatMap((index) => Array.get(shown, index))
  )

  const detail = pipe(
    open,
    Option.map((departure) =>
      s.stack(
        { gap: 3 },
        s.text(
          "body",
          "Platform ",
          s.em("strong", departure.platform),
          ", in ",
          s.em("strong", departure.minutes),
          " minutes."
        ),
        s.route({
          label: "Stops",
          colour: departure.colour,
          at: model.stop,
          onSelect: (index) => StationMessage.ChoseStop({ index }),
          stops
        })
      )
    ),
    Option.getOrNull
  )

  return s.page(
    { accent: "red" },
    s.section(
      { as: "header", tone: "ink", pad: 6, gap: 3 },
      s.text("label", "@nmnmcc/standard"),
      s.text("title", "Marktplatz ", s.arrow("up-right")),
      s.text(
        "lead",
        s.bullet({ colour: "red" }, "2"),
        " ",
        s.bullet({ colour: "green" }, "4"),
        " ",
        s.bullet({ colour: "blue" }, "7"),
        " ",
        s.bullet({ colour: "purple" }, "N")
      )
    ),
    s.section(
      { as: "main", label: "Station", pad: 4, gap: 6 },
      s.tabs({
        name: "view",
        label: "View",
        value: model.view,
        onChange: (view) => StationMessage.ChoseView({ view }),
        items: [
          { value: "departures", label: "Departures" },
          { value: "lines", label: "Lines" },
          { value: "settings", label: "Settings" }
        ]
      }),
      model.notice &&
        model.view === "departures" &&
        s.notice(
          {
            title: "Line 7 is delayed",
            level: "caution",
            dismiss: { label: "Dismiss", onPress: StationMessage.DismissedNotice() }
          },
          s.text("body", "A signal fault at Universität adds about five minutes.")
        ),
      model.view === "departures" &&
        s.grid(
          {},
          s.col(
            { span: 8, gap: 3 },
            s.board({
              label: "Departures",
              columns: [
                { title: "Line" },
                { title: "To" },
                { title: "Platform", numeric: true },
                { title: "Min", numeric: true }
              ],
              rows: shown.map((departure, index) => ({
                cells: [
                  s.bullet({ colour: departure.colour }, departure.id),
                  departure.to,
                  departure.platform,
                  departure.late ? s.em("accent", departure.minutes) : departure.minutes
                ],
                onSelect: StationMessage.OpenedDeparture({ index })
              }))
            }),
            s.text("caption", "Press a departure to see its stops.")
          ),
          s.col(
            { span: 4, gap: 4 },
            s.choice({
              name: "bound",
              label: "Direction",
              value: model.bound,
              onChange: (bound) => StationMessage.ChoseBound({ bound }),
              items: [
                { value: "all", label: "All" },
                { value: "north", label: "North" },
                { value: "south", label: "South" }
              ]
            }),
            s.toggle({
              label: "Step-free only",
              on: model.stepFree,
              onChange: (on) => StationMessage.SwitchedStepFree({ on })
            })
          )
        ),
      model.view === "lines" &&
        s.grid(
          {},
          ...lines.map((line) =>
            s.col(
              { span: 3 },
              s.tile({
                label: line.name,
                value: line.id,
                note: `Every ${line.every} minutes`,
                colour: line.colour,
                onPress: StationMessage.ChoseView({ view: "departures" })
              })
            )
          ),
          s.col({ span: 12 }, s.route({ label: "Line 4", colour: "green", axis: "horizontal", at: 2, stops }))
        ),
      model.view === "settings" &&
        s.grid(
          {},
          s.col(
            { span: 6, gap: 3 },
            s.toggle({
              label: "Step-free only",
              on: model.stepFree,
              onChange: (on) => StationMessage.SwitchedStepFree({ on })
            }),
            s.check({
              name: "alerts",
              label: "Tell me when my line is delayed",
              checked: model.alerts,
              onChange: (on) => StationMessage.CheckedAlerts({ on })
            }),
            s.toggle({
              label: "Live positions (not on this network)",
              on: false,
              onChange: (on) => StationMessage.SwitchedStepFree({ on }),
              disabled: true
            })
          )
        ),
      s.sheet(
        {
          open: Option.isSome(open),
          title: pipe(
            open,
            Option.map((departure) => `Line ${departure.id} to ${departure.to}`),
            Option.getOrElse(() => "")
          ),
          close: { label: "Close", onPress: StationMessage.ClosedDeparture() }
        },
        detail
      )
    )
  )
})

import type { Page } from "../model.ts"
import { component, gridPicture } from "../parts.ts"
import { Message } from "../model.ts"
import { DocsRoute } from "../routes.ts"

const doc = (slug: string) => DocsRoute.Doc.href({ params: { slug } })

const views = [
  { value: "inbox", label: "Inbox" },
  { value: "sent", label: "Sent" },
  { value: "drafts", label: "Drafts" }
]
const stops = [
  { name: "Basket" },
  { name: "Address", note: "Billing and delivery" },
  { name: "Payment" },
  { name: "Review" },
  { name: "Done", note: "Confirmation by email" }
]

/** The months, and two prices a square foot, for the charts. */
const months = {
  title: "Month",
  names: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
}
const prices = {
  kowloon: [13.2, 13.4, 13.1, 13.6, 13.9, 14.2, 14.1, 14.5, 14.4, 14.8, 15.1, 15.0],
  island: [17.8, 17.6, 17.9, 18.3, 18.1, 18.6, 18.9, 18.7, 19.2, 19.5, 19.3, 19.8]
}
const sales = [212, 198, 241, 263, 250, 288, 301, 276, 259, 270, 233, 219]
/** The same prices a year before: a chart whose values change, to show its lines move to the new ones. */
const earlier = {
  kowloon: [12.1, 12.0, 12.4, 12.3, 12.7, 12.6, 12.9, 13.0, 12.8, 13.1, 13.3, 13.2],
  island: [16.9, 17.1, 16.8, 17.0, 17.4, 17.2, 17.5, 17.3, 17.6, 17.4, 17.7, 17.8]
}
/** The rules every chart keeps, said once for each page. */
const chartRules = [
  "Nothing happens on hover. With onSelect, a press anywhere in a column chooses its point, the same for a finger and a mouse.",
  "Held down and moved along the chart, a finger or a mouse takes the chosen point with it, and the point it stops on stays chosen. So a column narrower than a finger never has to be hit: the finger only has to be on the chart. Up and down, a finger still scrolls the page.",
  "The arrow keys move from point to point, as in tabs: the points are native radio buttons.",
  "The values at the point chosen are in the readout over the chart, on split flaps. A readout is in one place: it never covers the data, and it does not follow a pointer.",
  "The numbers are under the chart as a table, behind a heading that opens it. A screen reader reads the table; the chart itself is hidden from it.",
  "Every series has its name on the data, in its colour as text, and there is no legend: colour helps, the name says which.",
  "When the values change, the marks move to the new ones, in every browser, and slowly while Shift is held down. Nothing is drawn in when the page opens, and with reduced motion nothing moves."
]

export const components: ReadonlyArray<Page> = [
  component({
    slug: "avatar",
    title: "Avatar",
    summary: "A person, shown by a picture or by initials.",
    when: "Use it beside a name, never in place of one. It is a square: Standard has no rounded corners to give it.",
    code: `s.text("body", s.avatar({ name: "Josef Müller" }), " Josef Müller")`,
    shown: (s) => [
      s.text("body", s.avatar({ name: "Josef Müller" }), " Josef Müller"),
      s.text("body", s.avatar({ name: "Emil Ruder" }), " Emil Ruder")
    ],
    options: [
      ["name", "string", "Read out by a screen reader, and where the initials come from."],
      ["src", "string?", "A picture, cropped to the square."]
    ],
    input: ["It is not interactive. Put it in a link or a tile to make it so."]
  }),
  component({
    slug: "bars",
    title: "Bars",
    summary: "How large a value is at each point.",
    when: "Use it to compare amounts, such as the sales of each month. Bars start at 0, so their lengths can be compared; for how a value goes over time, use lines. With compact, it is a small chart to be read at a glance beside a number.",
    code: `s.bars({\n  label: "Homes sold", numbers: "The numbers",\n  points: { title: "Month", names: ["Jan", "Feb", …] },\n  series: [{ name: "Homes sold", values: [212, 198, …] }],\n  at: model.month, onSelect: (month) => Message.ChoseMonth({ month })\n})\ns.bars({ label: "Homes sold", numbers: "The numbers", compact: true, points, series: [sold] })`,
    shown: (s, d) => [
      s.bars({
        label: "Homes sold",
        numbers: "The numbers",
        points: months,
        series: [{ name: "Homes sold", values: sales }],
        at: d.number("bars", 11),
        onSelect: d.setNumber("bars")
      }),
      s.bars({
        label: "Homes sold",
        numbers: "The numbers",
        compact: true,
        points: months,
        series: [{ name: "Homes sold", values: sales, colour: "green" }]
      })
    ],
    options: [
      ["label", "string", "What the chart shows. A screen reader says it."],
      [
        "points",
        "{ title, names }",
        "The points in order, such as months, and what they are: the head of the table's first column."
      ],
      [
        "series",
        "{ name, values, colour? }[]",
        "One to eight. The type refuses a ninth: there are eight colours. Side by side at each point."
      ],
      ["numbers", "string", "The heading that opens the table of the numbers."],
      [
        "format",
        "(value) => string",
        "How a value is written. The readout is a split-flap board: figures, capital letters and / : - . , % $ + show; anything else is a blank."
      ],
      ["at", "number?", "The point chosen. Without it, the last."],
      ["onSelect", "(index) => Msg", "Makes the points something to choose, and shows the readout."],
      ["compact", "true?", "The bars alone, one series, to be read at a glance. A screen reader is told its numbers."]
    ],
    input: chartRules
  }),
  component({
    slug: "board",
    title: "Board",
    summary: "A list that is scanned for one row: short text, in tabular figures.",
    when: "Use it for a list that people scan for one row and then act on: orders, jobs, messages. For a table that is only read, use the plain table.",
    code: `s.board({
  label: "Orders",
  columns: [{ title: "Order" }, { title: "Customer" }, { title: "Total", numeric: true }],
  rows: orders.map((order) => ({
    cells: [s.bullet({ colour: order.colour }, order.id), order.customer, order.total],
    onSelect: Message.Opened({ id: order.id })
  }))
})`,
    shown: (s, d) => [
      s.board({
        label: "Orders",
        columns: [
          { title: "Order" },
          { title: "Customer" },
          { title: "Items", numeric: true },
          { title: "Total", numeric: true }
        ],
        rows: [
          {
            cells: [s.bullet({ colour: "green" }, "A"), "Müller-Brockmann", "3", "148.00"],
            onSelect: d.toast("Order A: three items, paid")
          },
          {
            cells: [s.bullet({ colour: "red" }, "B"), "Ruder", "1", "36.50"],
            onSelect: d.toast("Order B: one item, unpaid")
          },
          {
            cells: [s.bullet({ colour: "blue" }, "C"), "Hofmann", "12", s.em("accent", "1 204.00")],
            onSelect: d.toast("Order C: twelve items, on hold")
          }
        ]
      })
    ],
    options: [
      ["label", "string", "The name of the table."],
      [
        "columns",
        "{ title, numeric?, only? }[]",
        'Numeric columns are flush right. A column with only: "wide" is left out of a narrow page, so the rows still fit.'
      ],
      ["rows", "{ cells, onSelect? }[]", "A cell is text or an inline node. A row with onSelect can be pressed."],
      [
        "dense",
        "boolean?",
        "Rows at the size of body text, for a list that is long or has much in each row. The first cell may then break onto a second line."
      ],
      ["tone", "Tone?", "The ground. By default, the one it is on."]
    ],
    input: [
      "The whole row takes a press, so a finger has the full width as its target.",
      "The keyboard reaches a row by the button in its first cell. There is one tab stop per row.",
      "It is a real table: a screen reader announces the column of every cell.",
      "When it is too wide for the page, it scrolls sideways inside its own edges."
    ]
  }),
  component({
    slug: "button",
    title: "Button",
    summary: "The simplest thing to press. It is part of the language itself, in the Standard module.",
    when: "Use the primary kind for the one thing a region is for, and the secondary kind for everything else. A button says what it does: “Save address”, not “OK”.",
    code: `s.button({ onClick: Message.Saved(), icon: "save" }, "Save address")\ns.button({ kind: "secondary", onClick: Message.Cancelled() }, "Cancel")`,
    shown: (s, d) => [
      s.row(
        { gap: 2 },
        s.button({ onClick: d.toast("Address saved"), icon: "save" }, "Save address"),
        s.button({ kind: "secondary", onClick: d.toast("Cancelled") }, "Cancel"),
        s.button({ disabled: true }, "Unavailable")
      )
    ],
    options: [
      ["onClick", "Msg?", "The message it sends."],
      [
        "kind",
        '"primary" | "secondary"',
        "A block of the text's colour, or a lighter one, a step from the ground. Neither has a frame."
      ],
      ["type", '"button" | "submit"', "“submit” sends its form's onSubmit."],
      ["disabled", "boolean?", "Muted, and does nothing."],
      ["icon", "Icon?", "A pictogram before the label. It never replaces the label."]
    ],
    input: [
      "When pressed, by a finger, a mouse button or the space bar, it fills with the accent and gives a little. Hover changes nothing.",
      "Enter and Space both press it."
    ]
  }),
  component({
    slug: "card",
    title: "Card",
    summary: "A surface that sets some content apart.",
    when: "Use it to group what belongs together. It is not pressed: a surface that is pressed is a tile, and looks like one. What can be done about what it shows goes in its actions, not in a button under it.",
    code: `s.card({ colour: "green" },\n  s.text("label", "Today"),\n  s.text("heading", "Design review"),\n  s.text("body", "At ten, in the large room.")\n)`,
    shown: (s, d) => [
      s.grid(
        { gap: 2 },
        s.col(
          { span: 6 },
          s.card(
            { colour: "green" },
            s.text("label", "Today"),
            s.text("heading", "Design review"),
            s.text("body", "At ten, in the large room.")
          )
        ),
        s.col(
          { span: 6 },
          s.card(
            { tone: "ink", colour: "red" },
            s.text("label", "Tomorrow"),
            s.text("heading", "Planning"),
            s.text("body", "At nine, online.")
          )
        )
      ),
      s.grid(
        { gap: 2 },
        s.col(
          { span: 6 },
          s.card(
            {
              actions: [
                { label: "Decline", icon: "close", onPress: d.toast("Declined") },
                { label: "Accept", icon: "check", primary: true, onPress: d.toast("Accepted") }
              ]
            },
            s.text("label", "Friday"),
            s.text("heading", "Retrospective"),
            s.text("body", "At two. You have not answered yet.")
          )
        ),
        s.col(
          { span: 6 },
          s.card(
            { colour: "blue", actions: [{ label: "Join", icon: "send", onPress: d.toast("Joined") }] },
            s.text("label", "Now"),
            s.text("heading", "Stand-up"),
            s.text("body", "It has started.")
          )
        )
      )
    ],
    options: [
      ["colour", "Colour?", "The colour it is filled with. Without one it is a tint of the page."],
      ["tone", "Tone?", "Its ground, when it has no colour."],
      ["gap", "Space?", "The distance between its children."],
      [
        "actions",
        "[Action] | [Action, Action]",
        "What can be done about what the card shows: large buttons across its foot, edge to edge, the same as a dialog's answers. Two at most: the one that does not go on first, and the primary one last. On a surface up to 36rem wide they share the whole foot, one filling it and two taking half each; on a wider one each is 16rem wide, at the end."
      ]
    ],
    input: [
      "The card itself is not pressed. What is inside it keeps its own behaviour.",
      "Its actions are blocks of their own, a step from its surface; each darkens and gives when pressed."
    ]
  }),
  component({
    slug: "carousel",
    title: "Carousel",
    summary: "Several things of a kind, one after another.",
    when: "Use it when the items are alike and any one will do as a start. Do not hide in it something a person has to find: what is off the edge is not seen.",
    code: `s.carousel({ label: "Projects" },\n  s.card({ colour: "red" }, …),\n  s.card({ colour: "green" }, …)\n)`,
    shown: (s) => [
      s.carousel(
        { label: "Projects" },
        ...(["red", "green", "blue", "purple", "orange"] as const).map((line, index) =>
          s.card({ colour: line, tone: "ink" }, s.text("title", String(index + 1)), s.text("body", "One of several."))
        )
      )
    ],
    options: [["label", "string", "The name of the region."]],
    input: [
      "Under a finger it is swiped, and stops on each item.",
      "It takes the focus, and the arrow keys scroll it.",
      "A mouse with no sideways wheel has a thin bar to drag.",
      "Scrolling stops at its edges and does not carry on into the page."
    ]
  }),
  component({
    slug: "check",
    title: "Check",
    summary: "Something a person agrees to or not, as part of a form.",
    when: "Use it for a choice that is sent with a form. For a setting that takes effect at once, use a toggle.",
    code: `s.check({ name: "alerts", label: "Tell me when an order ships", checked, onChange })`,
    shown: (s, d) => [
      s.check({
        name: "alerts",
        label: "Tell me when an order ships",
        checked: d.flag("check", true),
        onChange: d.setFlag("check")
      }),
      s.check({
        name: "terms",
        label: "Not available on this plan",
        checked: false,
        onChange: d.setFlag("check-off"),
        disabled: true
      }),
      s.check({
        name: "lift",
        label: "A lift",
        count: "812",
        checked: d.flag("check-lift"),
        onChange: d.setFlag("check-lift")
      })
    ],
    options: [
      ["name", "string", "The name it is sent under."],
      ["label", "string", "Pressing it checks the box too."],
      ["checked", "boolean", "Held by the Model."],
      ["onChange", "(checked) => Msg", "Given the new state."],
      [
        "error",
        "string | null",
        "What is wrong with it as it stands, such as a consent that has to be given. It is said under the box, in red."
      ],
      [
        "count",
        "string?",
        "How many there are of it, such as how many results checking it gives, as a filter shows it. It is at the end of the row, in figures that are all as wide, and the check is then as wide as what it is in. The app writes the number."
      ]
    ],
    input: [
      "The label is part of the target.",
      "Space checks and unchecks it.",
      "The box fills from its middle, so you see the change happen."
    ]
  }),
  component({
    slug: "choice",
    title: "Choice",
    summary: "Which of a few values a setting has.",
    when: "Use it for two to five short values that fit on one line. For more, or for longer ones, use options or a select.",
    code: `s.choice({\n  name: "show", label: "Show", value, onChange,\n  items: [{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "closed", label: "Closed" }]\n})`,
    shown: (s, d) => [
      s.choice({
        name: "choice",
        label: "Show",
        value: d.text("choice", "all"),
        onChange: d.setText("choice"),
        items: [
          { value: "all", label: "All" },
          { value: "open", label: "Open" },
          { value: "closed", label: "Closed" },
          { value: "archived", label: "Archived", disabled: true }
        ]
      })
    ],
    options: [
      ["name", "string", "Names the group."],
      ["label", "string", "Shown above it."],
      ["value", "A", "The selected value, held by the Model."],
      ["onChange", "(value: A) => Msg", "Given the value pressed."],
      ["items", "{ value, label, disabled? }[]", "The values, in order."]
    ],
    input: [
      "It is a group of native radio buttons: Tab reaches the group once, and the arrow keys move between the values.",
      "Each segment is a full target under a finger.",
      "The values wrap onto another line; they do not shrink."
    ]
  }),
  component({
    slug: "dialog",
    title: "Dialog",
    summary: "A question that needs an answer before anything else is done.",
    when: "Use it rarely: for something that cannot be undone, or cannot go on without an answer. For a task that needs room, use a sheet.",
    code: `s.dialog(\n  {\n    open, alert: true, title: "Delete this draft?",\n    close: { label: "Close", onPress: Message.Kept() },\n    actions: [\n      { label: "Keep it", onPress: Message.Kept() },\n      { primary: true, label: "Delete draft", icon: "delete", onPress: Message.Deleted() }\n    ]\n  },\n  s.text("body", "A deleted draft cannot be brought back.")\n)`,
    shown: (s, d) => [
      s.button({ onClick: d.setFlag("dialog")(true) }, "Delete draft"),
      s.dialog(
        {
          open: d.flag("dialog"),
          alert: true,
          title: "Delete this draft?",
          close: { label: "Close", onPress: d.setFlag("dialog")(false) },
          actions: [
            { label: "Keep it", onPress: d.setFlag("dialog")(false) },
            { primary: true, label: "Delete draft", icon: "delete", onPress: d.setFlag("dialog")(false) }
          ]
        },
        s.text("body", "A deleted draft cannot be brought back.")
      )
    ],
    options: [
      ["open", "boolean", "Held by the Model: it is open while this is true."],
      ["title", "string", "Says what is being asked."],
      ["close", "{ label, onPress }", "The way back, always in the same corner."],
      ["alert", "boolean?", "A press outside it no longer dismisses it."],
      [
        "actions",
        "[Action] | [Action, Action]",
        "The answers, as large buttons along its bottom edge, edge to edge and touching, in the order given. The primary one goes ahead: put it last. Two at most: the one that does not go on first, and the primary one last. On a surface up to 36rem wide they share the whole foot, one filling it and two taking half each; on a wider one each is 16rem wide, at the end."
      ]
    ],
    input: [
      "The focus moves into it, stays inside it, and returns to where it was when the dialog closes.",
      "Escape asks to close it. The Model decides.",
      "It is flush with the page's margin near the top, where it is read first. It turns in on the navigator, as the next leaf of a revolving door; with no navigator it comes down from above the window.",
      "While it is open the page behind it turns away on the navigator, as a door turns on its post. The further back a part of the page is, the more of the page's ground it takes: paler in the light scheme, darker in the dark scheme. A page with no navigator steps back under a backdrop of its own ground.",
      "It leaves the way it came, and the page turns back. It does not fade."
    ]
  }),
  component({
    slug: "disclosure",
    title: "Disclosure",
    summary: "More, on request: a heading that opens what is under it.",
    when: "Use it for detail most people will not need. Disclosures that share a name are an accordion: opening one closes the others.",
    code: `s.disclosure({ name: "faq", title: "Can I change my plan later?" },\n  s.text("body", "At any time. The change applies from the next bill.")\n)`,
    shown: (s) => [
      s.stack(
        { gap: 0 },
        s.disclosure(
          { name: "faq", title: "Can I change my plan later?", open: true },
          s.text("body", "At any time. The change applies from the next bill.")
        ),
        s.disclosure(
          { name: "faq", title: "Is there a discount for a year?" },
          s.text("body", "Yes: two months free.")
        ),
        s.disclosure(
          { name: "faq", title: "How do I cancel?" },
          s.text("body", "From Settings, in one step. Your files stay yours.")
        )
      )
    ],
    options: [
      ["title", "string", "The heading that is pressed."],
      ["name", "string?", "Disclosures with the same name open one at a time."],
      ["open", "boolean?", "Open at the start."]
    ],
    input: [
      "The whole heading is the target.",
      "Enter and Space open and close it.",
      "The content slides down from the heading and back up into it. The arrow points the way it will go.",
      "It is a native details element: the browser's find-in-page opens it when the match is inside."
    ]
  }),
  component({
    slug: "field",
    title: "Field",
    summary:
      "An input with a label: a line of text, several lines, or a pick from a list. It is a filled block with no frame; the frame appears with the caret, so the only outlined thing on a page is where the typing goes. It is part of the language itself, in the Standard module.",
    when: "Every field has a label that stays in view. A field is a filled block, a step deeper than what is only shown, and one that is read-only is as light as the rest. It is framed only while it is being written in. The Model holds the value and the error: the browser's own validation is off, so the message is yours.",
    code: `s.field({\n  name: "city", label: "Send to", value, onInput,\n  required: true, icon: "location-on",\n  hint: "A city or a postcode",\n  suggestions: ["Basel", "Bern", "Zürich"],\n  error: value === "" ? "Say where to send it" : null,\n  action: { icon: "close", label: "Clear", onPress: Message.Cleared() }\n})\ns.field({ name: "amount", label: "Amount", value, onInput, prefix: "CHF", suffix: "per month", inputMode: "decimal" })\ns.select({ name: "plan", label: "Plan", value, onChange, options, placeholder: "Choose a plan" })\ns.textarea({ name: "note", label: "Note for the courier", value, onInput, maxLength: 140 })`,
    shown: (s, d) => [
      s.field({
        name: "city",
        label: "Send to",
        required: true,
        icon: "location-on",
        value: d.text("field", "Zür"),
        onInput: d.setText("field"),
        hint: "A city or a postcode",
        suggestions: ["Basel", "Bern", "Geneva", "Zürich"],
        error: d.text("field", "Zür") === "" ? "Say where to send it" : null,
        action: { icon: "close", label: "Clear", onPress: d.setText("field")("") }
      }),
      s.grid(
        {},
        s.col(
          { span: 6 },
          s.field({
            name: "amount",
            label: "Amount",
            prefix: "CHF",
            suffix: "per month",
            inputMode: "decimal",
            value: d.text("field-amount", "48.00"),
            onInput: d.setText("field-amount")
          })
        ),
        s.col(
          { span: 6 },
          s.field({
            name: "date",
            label: "From",
            type: "date",
            value: d.text("field-date", "2026-12-06"),
            onInput: d.setText("field-date")
          })
        )
      ),
      s.field({
        name: "pin",
        label: "Password",
        icon: "lock",
        type: d.flag("field-shown") ? "text" : "password",
        autoComplete: "off",
        value: d.text("field-pin", "helvetica"),
        onInput: d.setText("field-pin"),
        action: d.flag("field-shown")
          ? { icon: "visibility-off", label: "Hide the password", onPress: d.setFlag("field-shown")(false) }
          : { icon: "visibility", label: "Show the password", onPress: d.setFlag("field-shown")(true) }
      }),
      s.select({
        name: "plan",
        label: "Plan",
        value: d.text("field-zone"),
        onChange: d.setText("field-zone"),
        placeholder: "Choose a plan",
        options: [
          { value: "a", label: "Free" },
          { value: "b", label: "Team" },
          { value: "c", label: "Company" }
        ]
      }),
      s.textarea({
        name: "note",
        label: "Note for the courier",
        value: d.text("field-note"),
        onInput: d.setText("field-note"),
        placeholder: "It grows as you type",
        maxLength: 140
      }),
      s.grid(
        {},
        s.col(
          { span: 6 },
          s.field({
            name: "number",
            label: "Order number",
            value: "A-2041-7",
            onInput: d.setText("field-number"),
            readOnly: true,
            hint: "Read-only: a block, not a box."
          })
        ),
        s.col(
          { span: 6 },
          s.field({
            name: "coupon",
            label: "Coupon",
            value: "",
            onInput: d.setText("field-coupon"),
            placeholder: "Not on this plan",
            disabled: true
          })
        )
      )
    ],
    options: [
      ["name, label", "string", "The name it is sent under, and the label shown on it."],
      [
        "value, onInput",
        "string, (value) => Msg",
        "Held by the Model. onInput is sent for every change, but not for each key while an input method is putting together a word: then it is sent once, when the word is done."
      ],
      ["type", '"text" | "email" | "date" | …', "Dates and times use the browser's own picker."],
      [
        "required",
        "boolean?",
        "Marks the label and tells a screen reader. The Model still checks the value. A select and a textarea take it too."
      ],
      ["icon", "Icon?", "A pictogram at the start of the box that says what goes in it. A select takes one too."],
      [
        "prefix, suffix",
        "string?",
        "Words in the box before and after what is typed: a currency, a unit. They are read out with the label."
      ],
      ["action", "{ icon, label, onPress }?", "A button at the end of the box: clear what is typed, show a password."],
      [
        "maxLength",
        "number?",
        "The most characters it takes. The count is shown across from the label. A textarea takes it too."
      ],
      ["min, max, step", "number | string", "The bounds of a number, a date or a time."],
      [
        "readOnly",
        "boolean?",
        "A value to copy, not to change. It is drawn as a lighter block, like what is only shown. A textarea takes it too."
      ],
      ["disabled", "boolean?", "The block is lighter and its text muted, and the field takes no input."],
      ["onBlur", "Msg?", "Given when the caret leaves: the moment to check what was typed."],
      [
        "inputMode",
        '"numeric" | "decimal" | …',
        "The keyboard a touch screen offers: the digits for a code, the digits and a point for an amount."
      ],
      ["autoComplete", "string?", "What the browser may fill in, by the names of HTML's autocomplete."],
      ["autoFocus", "boolean?", "The field the keyboard is in when the page, sheet or dialog opens."],
      ["hint", "string?", "What to enter, shown under the field. A select and a textarea take one too."],
      ["suggestions", "string[]?", "Values the browser offers as the person types."],
      [
        "error",
        "string | null",
        "Colours the block and the label red, whatever the accent is, and is read out. A select and a textarea take one too."
      ],
      [
        "placeholder",
        "string?",
        "On a select: what is shown while the value is none of the options. It cannot be chosen."
      ],
      ["rows", "number?", "On a textarea: how many lines it is high while it is empty."]
    ],
    input: [
      "A press on the label, or on the pictogram or the unit in the box, puts the caret in the field.",
      "On a phone the type chooses the keyboard, and a date or a select opens the system's own wheel.",
      "The suggestions are the browser's: arrow keys and Enter with a keyboard, a list above the keyboard under a finger.",
      "The focus is shown by a frame, the only one there is: it appears with the caret, double, in the accent.",
      "The button at the end of the box is its own tab stop, after the input.",
      "With an input method, as for Chinese, Japanese or Korean, the letters being put together are not sent one by one. The word is sent when it is done, so a search does not start on half of it."
    ]
  }),
  component({
    slug: "flap",
    title: "Flap",
    summary: "A split-flap readout, as on the departure board of an airport.",
    when: "Use it for a value that changes while it is watched: minutes left, a count, a status. Each cell is a drum of split flaps. For a new value its flaps fall one after another, through every glyph between, so you see a number count. ",
    code: `s.text("title", s.flap(String(minutes).padStart(2, "0")), " min")`,
    shown: (s, d) => [
      s.text(
        "title",
        s.flap(String(d.number("flap", 7)).padStart(2, "0")),
        " min ",
        s.flap(["OPEN   ", "PACKED ", "SENT   ", "ARRIVED"][d.number("flap", 7) % 4] ?? "")
      ),
      s.text(
        "title",
        s.flap(
          ["HK$12,300 +3.2%", "HK$12,450 +1.2%", "HK$11,980 -3.8%", "HK$12,010 +0.3%"][d.number("flap", 7) % 4] ?? ""
        )
      ),
      s.row(
        { gap: 2 },
        s.button({ onClick: d.setNumber("flap")(Math.max(0, d.number("flap", 7) - 1)) }, "A minute passes"),
        s.button({ kind: "secondary", onClick: d.setNumber("flap")(48) }, "Set to 48")
      )
    ],
    options: [
      [
        "text",
        "string",
        "Digits, capital letters, space and / : - . , % $ + are on the drum: enough for a time, a code, a price or a per cent. Anything else is a blank. Keep the number of glyphs the same from one value to the next."
      ]
    ],
    input: [
      "It is not interactive.",
      "A screen reader is given the value as text, not the cells.",
      "A glyph is on two flaps, its top half and its bottom half, with the hinge between them. A flap falls from over the top half to over the bottom half, faster as it goes: its front is the glyph it leaves, its back the next one. It is in shade when it is edge on.",
      "The drum turns one way only: from 7 to 6 is by way of 8, 9 and 0 to 5. A cell that goes from a figure to a figure has a drum of the ten figures; any other has every glyph.",
      "Each cell turns by itself, so the cells come to rest one after another.",
      "It does not fade. With the system's “reduce motion” setting on, it changes at once."
    ]
  }),
  component({
    slug: "fullscreen",
    title: "Full screen",
    summary: "One thing given the whole window, and given back.",
    when: "Use it for a thing a person came to see, when its place on the page is too small for it: a picture, a map, a chart. Content comes before chrome: while it has the window, the navigator steps aside, and only the way out stays.",
    code: `s.fullscreen(\n  {\n    open,\n    label: "The grid",\n    enter: { label: "Full screen", onPress: Message.Entered() },\n    leave: { label: "Back to the page", onPress: Message.Left() },\n    ratio: "16/9"\n  },\n  s.image({ src, alt })   // or a map, with s.child\n)`,
    shown: (s, d) => [
      s.fullscreen(
        {
          open: d.flag("fullscreen"),
          label: "The grid",
          enter: { label: "Full screen", onPress: d.setFlag("fullscreen")(true) },
          leave: { label: "Back to the page", onPress: d.setFlag("fullscreen")(false) }
        },
        s.image({ src: gridPicture(1200), alt: "Twelve columns, every other one in red" })
      )
    ],
    options: [
      ["open", "boolean", "Held by the Model. While it is true, what is in it has the whole window."],
      ["label", "string", "What it is. A screen reader is told this, on the page and over the window."],
      ["enter", "{ label, onPress }", "The way in: a button in the corner where the page starts."],
      ["leave", "{ label, onPress }", "The way out: the same button, in the corner of the window. It never hides."],
      [
        "ratio",
        '"1/1" | "4/3" | "3/2" | "16/9" | "3/4" | "2/3"',
        "The shape of its place on the page. 16/9 by default."
      ]
    ],
    input: [
      "One button is the way in and the way out. A mouse, a finger and the keyboard all press it, and it is in the same corner of what it gives the window to.",
      "Escape asks to leave. So may the browser's back button: to have it do so, put an entry in the history when it opens, as for a sheet.",
      "Over the window it is a modal dialog: the focus goes to the way out and is kept inside, and goes back to where it was when it leaves. On the page it is a part of the page, and is not said to be a dialog.",
      "It is one element all the time, so what is in it is never made again. A map or a chart only gets a new size: one that draws on a canvas should watch the size of its box, as MapLibre does.",
      "It moves and grows, whole, from its place to the edges of the window, and goes back the same way. Nothing fades, and the page behind does not turn. With the system's “reduce motion” setting on, it changes at once.",
      "Over the window a picture is seen whole. On the page it is cropped to the place.",
      "Over the window nothing is covered: the way out has a row of its own along the top, and what is shown has all the room under it. On the page the button is on the corner of its place, so the place keeps its ratio beside others, as in a carousel: keep that corner clear of anything that has to be read."
    ]
  }),
  component({
    slug: "item",
    title: "Item",
    summary: "One thing in a list, and what can be done to it.",
    when: "Use it for a row of a ruled list that has something to press: remove it, pay it, copy it. The actions are part of the row's block, so there is no doubt which row they act on. A row with nothing to press needs no item.",
    code: `s.list({ marker: "none", ruled: true },\n  s.item(\n    { actions: [\n      { label: "Remove", icon: "delete", onPress: Message.Removed({ id }) },\n      { label: "Pay", icon: "send", primary: true, onPress: Message.Paid({ id }) }\n    ] },\n    s.text("body", s.em("strong", "Josef Müller")),\n    s.text("caption", "CH93 0076 2011 6238 5295 7")\n  )\n)`,
    shown: (s, d) => [
      s.list(
        { marker: "none", ruled: true },
        ...(["Josef Müller", "Emil Ruder", "Armin Hofmann"] as const).map((name, index) =>
          s.item(
            {
              actions:
                index === 2
                  ? [{ label: "Remove", icon: "delete", onPress: d.toast(`${name} removed`) }]
                  : [
                      { label: "Remove", icon: "delete", onPress: d.toast(`${name} removed`) },
                      { label: "Pay", icon: "send", primary: true, onPress: d.toast(`Paying ${name}`) }
                    ]
            },
            s.text("body", s.em("strong", name)),
            s.text("caption", "CH93 0076 2011 6238 5295 7")
          )
        )
      )
    ],
    options: [
      [
        "actions",
        "[Action] | [Action, Action]",
        "What can be done to the thing: large buttons at the end of its row, as high as the row and out to its edge, the same as a dialog's answers. Two at most: the one that does not go on first, and the primary one last."
      ]
    ],
    input: [
      "The row itself is not pressed; its actions are.",
      "On a narrow page the actions are across the row's foot, edge to edge.",
      "Each darkens and gives when pressed."
    ]
  }),
  component({
    slug: "lines",
    title: "Lines",
    summary: "How values go from point to point.",
    when: "Use it for how something changes over time, such as a price month by month. With fill, the series are areas, each on the one before, so the top is the sum: areas are never laid over one another. With compact, it is a line to be read at a glance beside a number.",
    code: `s.lines({\n  label: "Price a square foot", numbers: "The numbers",\n  points: { title: "Month", names: ["Jan", "Feb", …] },\n  series: [\n    { name: "Kowloon", values: [13.2, 13.4, …] },\n    { name: "Island", values: [17.8, 17.6, …] }\n  ],\n  format: (value) => value.toFixed(1),\n  at: model.month, onSelect: (month) => Message.ChoseMonth({ month })\n})`,
    shown: (s, d) => [
      s.toggle({ label: "A year before", on: d.flag("lines-before"), onChange: d.setFlag("lines-before") }),
      s.lines({
        label: "Price a square foot",
        numbers: "The numbers",
        points: months,
        series: [
          { name: "Kowloon", values: d.flag("lines-before") ? earlier.kowloon : prices.kowloon },
          { name: "Island", values: d.flag("lines-before") ? earlier.island : prices.island }
        ],
        format: (value) => value.toFixed(1),
        at: d.number("lines", 11),
        onSelect: d.setNumber("lines")
      }),
      s.lines({
        label: "Homes sold, by district",
        numbers: "The numbers",
        fill: true,
        points: months,
        series: [
          { name: "Kowloon", values: sales.map((n) => Math.round(n * 0.6)) },
          { name: "Island", values: sales.map((n) => Math.round(n * 0.4)) }
        ]
      }),
      s.lines({
        label: "Price a square foot, Kowloon",
        numbers: "The numbers",
        compact: true,
        points: months,
        series: [{ name: "Kowloon", values: prices.kowloon }]
      })
    ],
    options: [
      ["label", "string", "What the chart shows. A screen reader says it."],
      [
        "points",
        "{ title, names }",
        "The points in order, such as months, and what they are: the head of the table's first column."
      ],
      ["series", "{ name, values, colour? }[]", "One to eight. The type refuses a ninth: there are eight colours."],
      ["numbers", "string", "The heading that opens the table of the numbers."],
      ["fill", "boolean?", "Areas, each on the one before it. The axis then starts at 0."],
      [
        "format",
        "(value) => string",
        "How a value is written. The readout is a split-flap board: figures, capital letters and / : - . , % $ + show; anything else is a blank."
      ],
      ["at", "number?", "The point chosen. Without it, the last."],
      [
        "onSelect",
        "(index) => Msg",
        "Makes the points something to choose, and shows the readout and a stop on each line."
      ],
      ["compact", "true?", "The line alone, one series, to be read at a glance. A screen reader is told its numbers."]
    ],
    input: chartRules
  }),
  component({
    slug: "menu",
    title: "Menu",
    summary: "A few things to do, behind one button.",
    when: "Use it for actions that are needed now and then. What is needed every time is a button of its own.",
    code: `s.menu({\n  name: "order", label: "Order",\n  items: [\n    { label: "Duplicate", icon: "content-copy", onPress: Message.Duplicated() },\n    { label: "Send by email", icon: "send", onPress: Message.Sent() }\n  ]\n})`,
    shown: (s, d) => [
      s.menu({
        name: "order",
        label: "Order",
        items: [
          { label: "Duplicate", icon: "content-copy", onPress: d.toast("Duplicated") },
          { label: "Send by email", icon: "send", onPress: d.toast("Sent by email") },
          { label: "Refund", icon: "refresh", onPress: d.toast("Refunded"), disabled: true }
        ]
      })
    ],
    options: [
      ["name", "string", "Names the menu on the page."],
      [
        "label",
        "string",
        "The button. Its arrow points the way the menu will open: down, or up when that is where the room is."
      ],
      [
        "items",
        "{ label, onPress, icon?, disabled? }[]",
        "What can be done. Give a pictogram to every item or to none."
      ]
    ],
    input: [
      "It opens below its button, or above it when there is no room below and more above. The arrow points that way even before it is pressed, and the menu slides out of the button that way.",
      "Escape, a press elsewhere, or a choice closes it, and the focus returns to the button.",
      "Tab moves through the items.",
      "It slides down out of the button and back up into it."
    ]
  }),
  component({
    slug: "navigator",
    title: "Navigator",
    summary:
      "Everywhere you can go, in two layers: a bar of groups, and a pane with the places of one of them. At the side, along the top, or along the bottom.",
    when: "Use one for an app or a site with more places than a row can hold. It has two layers: the groups, each by a pictogram and its name, and the places of the group that was pressed. It takes one of three places. Along the top, the groups are a row and the places hang under the group that is shown, in a list that reads down, like a menu. Along the bottom, where a thumb is, the groups are a row of tabs and the places turn up over it; a narrow window always has it there. At the side it is one column, always there, and the two layers are one in front of the other: the places of a group turn in over the groups, as the next leaf of a door, and the row at their head turns them out again. The group shown, and its places, are a block of colour: the group's own colour if it has one, the accent if not. The place you are at has the two colours swapped: a block of the text colour, with its name in the group's colour. The one around this page is the example.",
    code: `s.page({},\n  s.navigator(\n    {\n      label: "Contents",\n      brand: { name: "Mail", colour: "blue" },\n      back: { label: "Back", onPress: Message.WentBack(), disabled: model.behind === 0 },\n      place: "side", // or "top", or "bottom"\n      shown: model.group, onShow: (index, as) => Message.ShowedGroup({ index, as }),\n      open: model.pane !== null, // only the groups until one is pressed\n      onClose: (as) => Message.ToggledPane({ open: false, as }),\n      onLeave: (as) => Message.LeftNavigator({ as }), // show the group of the current place again, and close a sheet or a menu\n      home: { label: "Home", href: "/inbox" },\n      groups: [\n        { label: "Folders", icon: "folder", colour: "blue", links: [{ label: "Inbox", href: "/inbox", current: true }, { label: "Drafts", href: "/drafts" }] },\n        { label: "Calendar", icon: "calendar-today", colour: "green", links: [{ label: "Week", href: "/week" }] }\n      ]\n    },\n    s.section({ as: "main" }, …),\n    s.toasts({ label: "Notifications" })\n  )\n)`,
    shown: (s, d) => [
      s.text(
        "body",
        "The navigator around this page is the example. In a narrow window it stays along the bottom, whatever is chosen here."
      ),
      s.choice({
        name: "navigator-place",
        label: "Place",
        value: d.text("navigator-place", "top"),
        onChange: d.setText("navigator-place"),
        items: [
          { value: "side", label: "Side" },
          { value: "top", label: "Top" },
          { value: "bottom", label: "Bottom" }
        ]
      }),
      s.row(
        { gap: 2 },
        s.button(
          {
            onClick: Message.ToggledPane({
              open: true,
              as:
                d.text("navigator-place", "top") === "top"
                  ? "menu"
                  : d.text("navigator-place", "top") === "bottom"
                    ? "sheet"
                    : "docked"
            })
          },
          "Open it"
        ),
        s.button({ kind: "secondary", onClick: Message.ToggledPane({ open: false, as: "docked" }) }, "Close it")
      )
    ],
    options: [
      ["label", "string", "The name of the landmark."],
      [
        "groups",
        "{ label, icon, colour?, links }[]",
        "Links are { label, href, icon?, current? }. A group needs a pictogram. A group's colour, if it has one, is the ground it and its places are set on when it is shown. Give four or five groups, each named in one or two short words: that is what the tabs along the bottom are made for."
      ],
      [
        "brand",
        "{ name, icon?, src?, colour? }?",
        "Whose app this is: a mark and a name at the start of the bar, in place of the house. It is the link home. The mark is a picture, a pictogram, or with neither a square of colour. Along the bottom it is in the bar along the top of the page."
      ],
      [
        "back",
        "{ label, onPress, disabled? }?",
        "The button that goes back: an arrow in the corner where the page starts, before the mark. Along the bottom, and in every narrow window, it is in a bar along the top of the page, with the mark. Disable it when there is nowhere to go back to: no page before this one, or one that is not the app's."
      ],
      ["shown", "number", "The index of the group whose places are in the pane. The Model holds it."],
      [
        "onShow",
        "(index, as) => Msg",
        "Sent when a group is pressed. Have the Model open the navigator on it as well."
      ],
      [
        "place",
        '"side" | "top" | "bottom"',
        "Where it is. At the side by default; along the bottom in a narrow window, whatever is set."
      ],
      ["open", "boolean?", "Whether the places of the group shown are there. Not by default."],
      [
        "onClose",
        "(as) => Msg",
        "Sent when the places are to go: by the row that goes back at the side, and by a press on the group that is shown along the top and the bottom. Like onShow, it is told how the navigator is held in the window it was pressed in: docked at the side, a sheet along the bottom, a menu along the top."
      ],
      [
        "onLeave",
        "((as) => Msg)?",
        "Sent when a press or the focus lands outside the navigator, while it shows a group that the current place is not in, or while its places are open as a sheet or a menu. Like onClose, it is told how the navigator is held. Have the Model show the group of the current place again, and close the navigator unless it is docked."
      ],
      [
        "home",
        "{ label, href }",
        "The link to the page the app starts at, at the start of the bar: a house, or with a brand the app's mark and name."
      ],
      ["tone", "Tone?", "Its ground. By default, the one it is on."],
      ["children", "blocks", "The page. Toasts go last."]
    ],
    input: [
      "Pressing a group shows its places and goes nowhere; when the navigator is closed, it opens it. Pressing the group that is shown, while it is open, closes it. Pressing a place goes to it.",
      "A group that is shown and not gone into does not stay. When a press or the focus lands outside the navigator, it shows the group of the current place again. Along the top and the bottom its places close as well: the places that were open turn back as they are, and no other list is shown on the way. At the side they stay.",
      "Along the top, once it is open, a mouse that comes onto another group shows that group, the way a menu bar does. Closed, a mouse over a group changes nothing, and a finger always has to press.",
      "There is no button that opens and closes it. A press on a group opens it. At the start of the bar is the link home.",
      "The arrow goes back a page. It is disabled on the first page of the site you came to: before it there is nothing, or somewhere else.",
      "At the side the places turn in over the groups, on the edge of the window, and the groups stay behind them: the row at the head of the places turns them out again. Along the bottom the places turn up round the tabs, in front of them, and go down behind them. Along the top they turn down from behind the bar, under the group pressed, and go up in front of it. Whatever turns up is over the navigator, and whatever turns down goes under it.",
      "It is the post of a revolving door. Whenever something is in front of the page (its own places along the top or the bottom, a sheet, a dialog), the page turns away by 15 degrees on the edge of the window the navigator is at, and turns back after. Its far edge is seen smaller, and the further back a part of it is, the more of the page's ground it takes.",
      "Going to a place is always the same movement: the new page turns in as the old one turns away. At the side the navigator stays as it is. Along the bottom and the top it closes in the same movement: its places were in front of the old page, and go with it.",
      "A change of group, while the pane is open, changes the list at once: nothing moves.",
      "The block that marks where you are sweeps from the row you left to the row you reached, in step with the page; no name moves.",
      "A list longer than its pane scrolls by itself, and keeps the place you are at in view.",
      "A name along the bottom is never cut off. A tab is never narrower than the longest word of its name, and a name of two words goes onto two lines. When more groups are given than fit, the tabs scroll sideways, as tabs do. There is no “More” tab: the places are already one press behind each group."
    ]
  }),
  component({
    slug: "notice",
    title: "Notice",
    summary: "Something a person should know before going on.",
    when: "Use it for something a person should know before going on. “caution” is for what changes their plans; everything else is “info”.",
    code: `s.notice(\n  { title: "The export is taking longer than usual", level: "caution", dismiss: { label: "Dismiss", onPress: Message.Dismissed() } },\n  s.text("body", "Large files add about five minutes.")\n)`,
    shown: (s, d) => [
      !d.flag("notice-gone") &&
        s.notice(
          {
            title: "The export is taking longer than usual",
            level: "caution",
            dismiss: { label: "Dismiss", onPress: d.setFlag("notice-gone")(true) }
          },
          s.text("body", "Large files add about five minutes.")
        ),
      d.flag("notice-gone") &&
        s.button({ kind: "secondary", onClick: d.setFlag("notice-gone")(false) }, "Show it again"),
      s.notice(
        {
          title: "New prices from 14 December",
          actions: [
            { label: "Not now", onPress: d.toast("Asked again next month") },
            { label: "See the plans", primary: true, onPress: d.toast("The plans") }
          ]
        },
        s.text("body", "The yearly plan costs less.")
      )
    ],
    options: [
      [
        "icon",
        "Icon?",
        "The pictogram before the title. If none is given, it is “info”, or “warning” for a “caution”."
      ],
      ["title", "string", "What happened, in one line."],
      ["level", '"info" | "caution"', "“caution” is the yellow and black of a warning sign, and is read out at once."],
      [
        "dismiss",
        "{ label, onPress }?",
        "A button that dismisses it: at its end, as high as the notice and out to its edge."
      ],
      [
        "actions",
        "[Action] | [Action, Action]",
        "What can be done about it: large buttons across its foot, edge to edge, the same as a dialog's answers. Two at most: the one that does not go on first, and the primary one last."
      ]
    ],
    input: [
      "The button that dismisses it is in the same corner every time, and is a block of its own, a step from the notice.",
      "Its actions are at its foot: across all of it while the notice is a column wide, and 16rem each at its end when it is wider.",
      "It is as wide as a line of text and its margins, and no wider: it does not run on across the page past its last word.",
      "A “caution” is announced to a screen reader when it appears; “info” waits its turn."
    ]
  }),
  component({
    slug: "options",
    title: "Options",
    summary: "Which of several values, as a list down the page.",
    when: "Use it where a choice has more than a few values, or their names are long. The values stay in view, unlike in a select.",
    code: `s.options({ name: "plan", label: "Plan", value, onChange, items })`,
    shown: (s, d) => [
      s.options({
        name: "options",
        label: "Plan",
        value: d.text("options", "day"),
        onChange: d.setText("options"),
        items: [
          { value: "single", label: "Free, for one person" },
          { value: "day", label: "Team, up to ten people" },
          { value: "week", label: "Company, any number" },
          { value: "month", label: "Custom, on request" }
        ]
      }),
      s.options({
        name: "options-rooms",
        label: "Rooms",
        value: d.text("options-rooms", "any"),
        onChange: d.setText("options-rooms"),
        items: [
          { value: "any", label: "Any number", count: "2,431" },
          { value: "2", label: "2 or more", count: "1,960" },
          { value: "3", label: "3 or more", count: "1,204" },
          { value: "5", label: "5 or more", count: "86" }
        ]
      })
    ],
    options: [
      ["name, label", "string", "Names the group, and the label shown on it."],
      ["value, onChange", "A, (value: A) => Msg", "Held by the Model."],
      ["items", "{ value, label, icon?, disabled?, count? }[]", "The values, in order."],
      [
        "count",
        "string?",
        "How many there are of it, such as how many results choosing it gives: at the end of the row, in figures that are all as wide, so the counts line up. The app writes the number, the way its language writes numbers. Tabs and a choice have no count: a tab names a view, and a segment is as wide as its word."
      ]
    ],
    input: [
      "Native radio buttons: one tab stop, then the arrow keys.",
      "Each row is a full target across its whole width.",
      "One mark for the group, which slides to the selected value."
    ]
  }),
  component({
    slug: "pager",
    title: "Pager",
    summary: "The previous page and the next page, by name.",
    when: "Use it at the bottom of a page that has neighbours. It says what the next page is, not only that there is one. The one at the bottom of this page is an example.",
    code: `s.pager({\n  label: "Example pages",\n  previous: { label: "Previous", title: "Chapter two", href },\n  next: { label: "Next", title: "Chapter four", href }\n})`,
    shown: (s) => [
      s.pager({
        label: "Example pages",
        previous: { label: "Previous", title: "Chapter two", href: doc("pager") },
        next: { label: "Next", title: "Chapter four", href: doc("pager") }
      })
    ],
    options: [
      ["label", "string", "The name of the landmark."],
      ["previous, next", "{ label, title, href }?", "Left out at either end of the line."],
      ["axis", '"horizontal" | "vertical"', "Which way the arrows point: along the line, or up and down a list."],
      [
        "pull",
        "boolean?",
        "On a touch screen, pulling the page on past its top turns it to the previous page, and past its bottom to the next, with the finger. The pager at the bottom of this page has it."
      ]
    ],
    input: [
      "Each half is one large link.",
      "The arrow says which way the page is.",
      "With pull, on a touch screen: at the top or the bottom of the page, go on pulling it with a finger. The page turns with the finger, the same turn as when a link is pressed: this page turns away, and the page it goes to turns in over it. Go back, and it turns back.",
      "Nothing is decided while the finger is on the page: pulled all the way, it waits. When the finger comes up past half way, or comes up going fast that way, the turn goes on to the new page from where it is. Before half way, it turns back, and the page is as it was, scrolled to where it was. While it turns back, it can be taken hold of again.",
      "Only a pull that starts at the edge turns the page. A finger that scrolls the page to its end does not go on to the next page.",
      "A wheel and a trackpad do not turn the page: they do not say when the hand lets go, so the page would be turned for the hand. With reduced motion there is no turn to pull. Use the links."
    ]
  }),
  component({
    slug: "pagination",
    title: "Pagination",
    summary: "Which page of several, by number.",
    when: "Use it for a long list cut into numbered pages. The first page, the last page and the neighbours of the current page are always shown. Where each page of results has an address, give href in place of onChange: every page is then a link.",
    code: `s.pagination({ label: "Results", page, count: 12, onChange, previous: "Previous page", next: "Next page" })\n\n// Where every page has an address\ns.pagination({ label: "Results", page, count: 12, href: (page) => \`/results?page=\${page}\`, previous: "Previous page", next: "Next page" })`,
    shown: (s, d) => [
      s.pagination({
        label: "Results",
        page: d.number("pagination", 5),
        count: 12,
        onChange: d.setNumber("pagination"),
        previous: "Previous page",
        next: "Next page"
      })
    ],
    options: [
      ["page, count", "number", "The current page, from 1, and how many there are."],
      ["onChange", "(page) => Msg", "Given the page pressed. Every page is a button."],
      [
        "href",
        "(page) => string",
        "In place of onChange: the address of a page. Every page is then a link, so a page of results has an address of its own, it works with no script, and the back button and the place the window was scrolled to are the browser's. Give one or the other, not both."
      ],
      ["previous, next", "string", "The names of the two arrows."]
    ],
    input: [
      "Every number is a full square target.",
      "In a narrow place, as on a phone, it stays one row: the pages next to the current one are left out, and the arrows go to them. No number gets smaller.",
      "At either end an arrow is disabled, not removed, so nothing shifts under the pointer. With href too: there it is a button that can't be pressed, as there is nowhere to go.",
      "With href, a page can be opened in a new tab, and its address copied, like any link."
    ]
  }),
  component({
    slug: "pie",
    title: "Pie",
    summary: "How a whole is shared out, in five parts at most.",
    when: "Use it only for the parts of one whole, and only when there are few: five at most, and the type refuses a sixth. Past that, sizes can no longer be told apart, and bars say it better. The largest part is first, from twelve o'clock, and the parts are listed beside the circle in the same order, each with its name and value.",
    code: `s.pie({\n  label: "Homes sold", title: "District", numbers: "The numbers",\n  parts: [\n    { name: "Kowloon", value: 1204 },\n    { name: "New Territories", value: 860 },\n    { name: "Island", value: 512 }\n  ]\n})`,
    shown: (s) => [
      s.pie({
        label: "Homes sold",
        title: "District",
        numbers: "The numbers",
        parts: [
          { name: "Island", value: 512 },
          { name: "Kowloon", value: 1204 },
          { name: "New Territories", value: 860 }
        ]
      })
    ],
    options: [
      ["label", "string", "What the whole is. A screen reader says it, and it heads the table's column of values."],
      ["title", "string", "What the parts are: the head of the table's first column."],
      ["parts", "{ name, value, colour? }[]", "One to five, in any order: the largest is put first."],
      ["numbers", "string", "The heading that opens the table of the numbers."],
      ["format", "(value) => string", "How a value is written."]
    ],
    input: [
      "It is not interactive: each value is written in the list beside the circle, flush left. In a narrow place the list is under the circle.",
      "No name is set on the circle: a small part has no room for one. A square of its colour is before each name in the list; the name says which, the colour only helps.",
      "A circle is the one curve the language has. It is whole, with no hole in it, and a hairline of the ground is between two parts.",
      ...chartRules.slice(4, 5),
      chartRules[6] ?? ""
    ]
  }),
  component({
    slug: "popover",
    title: "Popover",
    summary: "More about something, behind one button, next to it.",
    when: "Use it for a short aside. It replaces the tooltip, which Standard does not have: a finger cannot hover, so nothing is shown by hover alone.",
    code: `s.popover({ name: "plans", label: "About plans" },\n  s.text("body", "A plan covers everyone in the team, on every device.")\n)`,
    shown: (s) => [
      s.popover(
        { name: "plans", label: "About plans" },
        s.text("body", "A plan covers everyone in the team, on every device.")
      )
    ],
    options: [
      ["name", "string", "Names it on the page."],
      ["label", "string", "The button."]
    ],
    input: [
      "A press opens it, by any input.",
      "Escape or a press elsewhere closes it, and the focus returns to the button.",
      "It opens below its button, or above it when there is no room below and more above. The arrow points that way even before it is pressed, and the popover slides out of the button that way."
    ]
  }),
  component({
    slug: "progress",
    title: "Progress",
    summary: "How far along something is.",
    when: "Use it for work the page is doing. For the steps of a task a person is doing, use a route.",
    code: `s.progress({ label: "Uploading the report", value: 0.6 })\ns.progress({ label: "Saved towards the trip", value: 0.4, colour: "orange" })\ns.progress({ label: "Connecting" }) // how far is not known yet`,
    shown: (s, d) => [
      s.progress({ label: "Uploading the report", value: d.number("progress", 30) / 100 }),
      s.slider({
        name: "progress",
        label: "Set it to",
        value: d.number("progress", 30),
        min: 0,
        max: 100,
        onInput: d.setNumber("progress"),
        shown: `${d.number("progress", 30)}%`
      }),
      s.progress({ label: "Saved towards the trip", value: 0.4, colour: "orange" }),
      s.progress({ label: "Connecting" })
    ],
    options: [
      ["label", "string", "What is in progress."],
      ["value", "number?", "From 0 to 1. Without it, a block runs the length of the track."],
      ["colour", "Colour?", "The colour of the part that is done, for telling several apart. By default, the accent."]
    ],
    input: ["It is not interactive.", "The bar slides to a new value; it does not jump to it."]
  }),
  component({
    slug: "radar",
    title: "Radar",
    summary: "One to three things, measured on the same few scales.",
    when: "Use it seldom: for two or three things on four to eight scales of the same kind, such as homes on light, space, quiet and price. The shape it draws hangs on the order of the axes, so give them in an order that means something, and keep it. For an exact answer, the table is the way to read it.",
    code: `s.radar({\n  label: "Two homes", numbers: "The numbers", max: 5,\n  axes: { title: "Measure", names: ["Light", "Space", "Quiet", "Transport", "Price"] },\n  series: [\n    { name: "Flat A", values: [4, 3, 5, 2, 3] },\n    { name: "Flat B", values: [2, 5, 3, 4, 4] }\n  ]\n})`,
    shown: (s) => [
      s.radar({
        label: "Two homes",
        numbers: "The numbers",
        max: 5,
        axes: { title: "Measure", names: ["Light", "Space", "Quiet", "Transport", "Price"] },
        series: [
          { name: "Flat A", values: [4, 3, 5, 2, 3] },
          { name: "Flat B", values: [2, 5, 3, 4, 4] }
        ]
      })
    ],
    options: [
      ["label", "string", "What the chart shows. A screen reader says it."],
      [
        "axes",
        "{ title, names }",
        "The scales, in the order they go round, clockwise from twelve o'clock. Nothing changes the order."
      ],
      [
        "series",
        "{ name, values, colour? }[]",
        "One to three. The type refuses a fourth: more lines cross until none can be followed."
      ],
      ["numbers", "string", "The heading that opens the table of the numbers."],
      ["max", "number?", "The value at the end of every axis. By default, a round number past the largest value."],
      ["format", "(value) => string", "How a value is written in the table."]
    ],
    input: [
      "It is not interactive.",
      "The things are lines, not areas: flat colours are never laid over one another.",
      "The name of each axis is just past its end, so name an axis in one short word. The things are listed beside the chart, each with a square of the colour of its line; in a narrow place the list is under the chart.",
      ...chartRules.slice(4, 5),
      chartRules[6] ?? ""
    ]
  }),
  component({
    slug: "radial",
    title: "Radial",
    summary: "How far along one thing is, as a ring.",
    when: "Use it for one value out of a whole that is read at a glance beside others, such as how much of a deposit is saved. It is a progress bar bent into a ring, and has one value: rings inside rings cannot be read against each other. For work the page is doing, use progress.",
    code: `s.radial({ label: "Deposit saved", value: 0.62 })\ns.radial({ label: "Viewings booked", value: 0.3, text: "3 of 10", colour: "green" })`,
    shown: (s, d) => [
      s.radial({ label: "Deposit saved", value: d.number("radial", 62) / 100 }),
      s.slider({
        name: "radial",
        label: "Set it to",
        value: d.number("radial", 62),
        min: 0,
        max: 100,
        onInput: d.setNumber("radial"),
        shown: `${d.number("radial", 62)}%`
      }),
      s.radial({ label: "Viewings booked", value: 0.3, text: "3 of 10", colour: "green" })
    ],
    options: [
      ["label", "string", "What it measures, written under the value."],
      ["value", "number", "From 0 to 1."],
      ["text", "string?", "The value in words, beside the ring. By default, the per cent."],
      ["colour", "Colour?", "The colour of the part that is done. By default, the accent."]
    ],
    input: [
      "It is not interactive.",
      "A screen reader hears it as a progress bar, with its value in words.",
      "The ring starts at twelve o'clock and goes clockwise. It moves to a new value; it does not jump to it."
    ]
  }),
  component({
    slug: "route",
    title: "Route",
    summary: "The steps of something with an order, and the one it has reached.",
    when: "Use it for anything with an order and a position: the steps of a task, the stages of an order, the events of a day. It answers “where am I, and what is ahead”.",
    code: `s.route({\n  label: "Order 4127", colour: "green",\n  at: 2, onSelect: (index) => Message.ChoseStop({ index }),\n  stops: [{ name: "Basket" }, { name: "Address", note: "Billing and delivery" }, …]\n})`,
    shown: (s, d) => [
      s.route({
        label: "Order 4127",
        colour: "green",
        at: d.number("route", 2),
        onSelect: d.setNumber("route"),
        stops
      }),
      s.route({
        label: "Order",
        axis: "horizontal",
        at: d.number("route", 2),
        stops: stops.map((stop) => ({ name: stop.name }))
      })
    ],
    options: [
      ["stops", "{ name, note? }[]", "In order."],
      ["at", "number?", "The step reached. Those before it are done."],
      ["onSelect", "(index) => Msg", "Makes each step a button."],
      ["line", "Colour?", "The colour of the line."],
      ["axis", '"vertical" | "horizontal"', "Horizontal on a wide page only: it becomes vertical on a narrow one."]
    ],
    input: [
      "With onSelect each step is a button across its whole row.",
      "The step reached is announced as the current one.",
      "Steps that are done are muted in colour and also come first, so the state does not depend on colour alone."
    ]
  }),
  component({
    slug: "sheet",
    title: "Sheet",
    summary: "The place next to the page: a task, some detail, or the navigation.",
    when: "Use it for detail, a short task, or the contents of an app. It comes in front of the page, and the page it came from is still there behind it, turned away.",
    code: `s.sheet(\n  { open, title: "Order 4127", close: { label: "Close", onPress: Message.Closed() } },\n  s.route({ label: "Progress", stops })\n)`,
    shown: (s, d) => [
      s.button({ onClick: d.setFlag("sheet")(true) }, "Show the order"),
      s.sheet(
        {
          open: d.flag("sheet"),
          title: "Order 4127",
          close: { label: "Close", onPress: d.setFlag("sheet")(false) },
          actions: [
            { label: "Copy the number", icon: "content-copy", onPress: d.toast("Number copied") },
            { label: "Order again", icon: "refresh", primary: true, onPress: d.toast("Ordered again") }
          ]
        },
        s.route({ label: "Progress", colour: "green", at: 2, stops })
      )
    ],
    options: [
      ["open", "boolean", "Held by the Model."],
      ["title", "string", "Where you now are."],
      ["close", "{ label, onPress }", "The way back, always in the same corner."],
      ["side", '"start" | "end"', "Which side of the page it is on. The end by default."],
      [
        "actions",
        "[Action] | [Action, Action]",
        "What ends the task: large buttons across its bottom, edge to edge, the same as a dialog's answers, and in view whatever it is scrolled to. One with no onPress submits the form it is in."
      ]
    ],
    input: [
      "With a mouse it opens at the side. On a narrow screen it comes down out of the navigator's top bar and fills the window down to its tabs; both bars stay where they are.",
      "On a narrow screen its title and its button stay at its top, and its actions at its bottom, whatever the sheet is scrolled to.",
      "Escape, a press on the page behind, and its own button all ask to close it.",
      "The focus is kept inside and returned when it closes.",
      "The sheet turns in on the navigator, as the next leaf of a revolving door, and the page turns away on the same post, and back when the sheet closes. At rest the sheet is never over the navigator. While it turns up it is over everything; while it turns down it goes under the navigator. A page with no navigator slides away by exactly as much as the sheet slides in."
    ]
  }),
  component({
    slug: "signage",
    title: "Signage",
    summary: "A bullet that tells things of a kind apart, and an arrow that says which way.",
    when: "Use a bullet where things of a kind need telling apart: each is known by its letter and by its colour, both. Use an arrow where a direction is meant, not as ornament.",
    code: `s.text("body", s.bullet({ colour: "green" }, "A"), " in review ", s.arrow("up-right"))`,
    shown: (s) => [
      s.text("lead", s.bullet({ colour: "green" }, "A"), " in review ", s.arrow("up-right")),
      s.text(
        "lead",
        ...(["up", "up-right", "right", "down-right", "down", "down-left", "left", "up-left"] as const).flatMap(
          (direction) => [s.arrow(direction), "  "]
        )
      )
    ],
    options: [
      ["bullet: line", "Colour?", "Its colour. Without one, the colour of the text."],
      ["arrow: direction", "one of eight", "Where it points."],
      ["arrow: label", "string?", "Read out. Without it the arrow is for the eye only."]
    ],
    input: ["Neither is interactive."]
  }),
  component({
    slug: "skeleton",
    title: "Skeleton",
    summary: "Where content will be, while it loads.",
    when: "Use it when the shape of what is coming is known. It holds the place, so nothing moves when the content arrives.",
    code: `s.skeleton({ label: "Loading orders", lines: 3 })`,
    shown: (s) => [s.skeleton({ label: "Loading orders", lines: 3 })],
    options: [
      ["label", "string", "Read out while it waits."],
      ["lines", "1 | 2 | 3 | 4", "How many lines to hold."]
    ],
    input: [
      "It is not interactive.",
      "A block runs along each line, and stays still for anyone who asks for less motion."
    ]
  }),
  component({
    slug: "slider",
    title: "Slider",
    summary: "A number picked along a track.",
    when: "Use it when the feel of the amount matters more than the number. Where the exact number matters, use a field.",
    code: `s.slider({ name: "walk", label: "Remind me after", value, min: 0, max: 30, step: 5, onInput, shown: \`\${value} min\` })`,
    shown: (s, d) => [
      s.slider({
        name: "walk",
        label: "Remind me after",
        value: d.number("slider", 10),
        min: 0,
        max: 30,
        step: 5,
        onInput: d.setNumber("slider"),
        shown: `${d.number("slider", 10)} min`
      })
    ],
    options: [
      ["value, min, max, step", "number", "Held by the Model."],
      ["onInput", "(value) => Msg", "Sent as it moves."],
      ["shown", "string?", "The value, written beside the label."]
    ],
    input: [
      "Dragged by a mouse or a finger; a press on the track jumps to it.",
      "The arrow keys move it one step; Home and End go to the ends.",
      "The track is as tall as a full target, and a vertical swipe across it still scrolls the page."
    ]
  }),
  component({
    slug: "stepper",
    title: "Stepper",
    summary: "A small whole number, set one step at a time.",
    when: "Use it for how many of a thing: cups in an order, seats at a table. For a number picked from a wide range, use a slider; for one that is typed, a field.",
    code: `s.stepper({ label: "How many: Flat white", value, min: 1, max: 9, onChange: (value) => Message.Counted({ value }), less: "One less", more: "One more" })`,
    shown: (s, d) => [
      s.stepper({
        label: "How many: Flat white",
        value: d.number("stepper", 1),
        min: 1,
        max: 9,
        onChange: d.setNumber("stepper"),
        less: "One less",
        more: "One more"
      }),
      s.stepper({
        label: "Sugar",
        value: d.number("stepper-sugar", 0),
        max: 3,
        onChange: d.setNumber("stepper-sugar"),
        less: "Less sugar",
        more: "More sugar",
        shown: `${d.number("stepper-sugar", 0)} g`
      })
    ],
    options: [
      ["label", "string", "What is counted. It is not shown: put the stepper beside the thing it counts."],
      ["value", "number", "Held by the Model."],
      ["min, max, step", "number?", "From 0, with no upper limit, one at a time, unless set."],
      ["onChange", "(value) => Msg", "Given the number to go to."],
      ["less, more", "string", "The names of the two buttons."],
      ["shown", "string?", "The value as it is written between the buttons."]
    ],
    input: [
      "Two buttons, each a full target: Space and Enter press them.",
      "At either end, the button that would go further is disabled and muted.",
      "The number is an output that says itself when it changes.",
      "The number keeps its width, so the buttons stay under the finger."
    ]
  }),
  component({
    slug: "tabs",
    title: "Tabs",
    summary: "Which of several views is shown.",
    when: "Use them for views of the same thing, side by side. The selected view is always marked, so there is never any doubt which one is shown.",
    code: `s.tabs({\n  name: "view", label: "View", value, onChange,\n  items: [{ value: "inbox", label: "Inbox" }, { value: "sent", label: "Sent" }]\n})`,
    shown: (s, d) => [
      s.tabs({
        name: "tabs",
        label: "View",
        value: d.text("tabs", "inbox"),
        onChange: d.setText("tabs"),
        items: views
      }),
      s.text("body", "Showing: ", s.em("strong", d.text("tabs", "inbox")), ".")
    ],
    options: [
      ["name, label", "string", "Names the group, and the label shown on it."],
      ["value, onChange", "A, (value: A) => Msg", "Held by the Model."],
      [
        "items",
        "{ value, label, icon?, disabled? }[]",
        "The views, in order. A pictogram goes before a label, for every view or for none."
      ]
    ],
    input: [
      "Native radio buttons: one tab stop, then the arrow keys, which select as they move.",
      "When the row does not fit, it scrolls under a finger and snaps to a tab.",
      "One mark for the row, which slides to the selected view."
    ]
  }),
  component({
    slug: "tag",
    title: "Tag",
    summary: "A word that says what state or kind a thing is, and a key of the keyboard.",
    when: "Use a tag for a state that has a name. The word carries the meaning; a colour may support it.",
    code: `s.text("body", "Order 4128 ", s.tag({ colour: "red" }, "Late"))\ns.text("body", "Press ", s.key("Esc"), " to close.")`,
    shown: (s) => [
      s.text(
        "body",
        "Order 4127 ",
        s.tag({ colour: "green" }, "Shipped"),
        "  Order 4128 ",
        s.tag({ colour: "red" }, "Late"),
        "  Order 4129 ",
        s.tag({ icon: "edit" }, "Draft")
      ),
      s.text("body", "Press ", s.key("Esc"), " to close, or ", s.key("Tab"), " to move on.")
    ],
    options: [
      ["tag: colour", "Colour?", "Fills it with the colour. Without it, a block a step from the ground."],
      ["tag: icon", "Icon?", "A pictogram before the word."],
      ["key", "string", "The name on the key."]
    ],
    input: ["Neither is interactive."]
  }),
  component({
    slug: "tile",
    title: "Tile",
    summary: "One large thing to press.",
    when: "Use it where a few destinations each deserve a large target. It is a button, or with an href a link: it holds a pictogram, a number, a name and a note, and nothing else can be put in it. What is done to the thing it shows goes in its actions, not in buttons beside it.",
    code: `s.tile({ label: "Drafts", icon: "edit", value: "3", note: "Press to open", colour: "green", onPress })`,
    shown: (s, d) => [
      s.grid(
        { gap: 2 },
        ...(
          [
            ["12", "Inbox", "red", "mail"],
            ["3", "Drafts", "green", "edit"],
            ["48", "Archive", "blue", "folder"]
          ] as const
        ).map(([value, label, line, icon]) =>
          s.col(
            { span: 4 },
            s.tile({
              label,
              value,
              icon,
              note: "Press to open",
              colour: line,
              onPress: d.toast(`${label}: ${value} items`)
            })
          )
        )
      ),
      s.grid(
        { gap: 2 },
        s.col(
          { span: 4 },
          s.tile({
            label: "Report",
            icon: "edit",
            note: "Saved yesterday",
            onPress: d.toast("Report opened"),
            actions: [{ label: "Remove", icon: "delete", onPress: d.toast("Report removed") }]
          })
        ),
        s.col(
          { span: 4 },
          s.tile({
            label: "Invoice",
            icon: "mail",
            note: "Not sent yet",
            onPress: d.toast("Invoice opened"),
            actions: [
              { label: "Remove", icon: "delete", onPress: d.toast("Invoice removed") },
              { label: "Send", icon: "send", primary: true, onPress: d.toast("Invoice sent") }
            ]
          })
        ),
        s.col(
          { span: 4 },
          s.tile({
            label: "Archive",
            icon: "folder",
            note: "48 items",
            colour: "blue",
            onPress: d.toast("Archive opened"),
            actions: [
              { label: "Empty", icon: "delete", onPress: d.toast("Archive emptied") },
              { label: "Share", icon: "send", primary: true, onPress: d.toast("Archive shared") }
            ]
          })
        )
      )
    ],
    options: [
      ["label", "string", "Its name."],
      [
        "value, note",
        "string?",
        "A large number above the name, a note below it. A value longer than eight characters, such as an amount of money, is set a step smaller."
      ],
      ["icon", "Icon?", "A pictogram at its top."],
      [
        "image",
        "{ src, alt, srcset?, sizes? }?",
        "A picture across its top, edge to edge: what the tile leads to, when that is a thing to be seen. srcset gives the same picture at other widths, as { src, width }, and the browser loads the one that fits."
      ],
      ["colour", "Colour?", "The colour it is filled with."],
      ["tone", "Tone?", "Its ground, when it has no colour. By default, the one it is on."],
      ["onPress", "Msg?", "What pressing it sends."],
      ["href", "string?", "Where it leads, in place of onPress: the tile is then a link."],
      [
        "actions",
        "[Action] | [Action, Action]",
        "What can be done to the thing the tile shows, such as removing it: large buttons across the tile's foot, edge to edge, the same as a dialog's answers. Use them in place of buttons set under the tile, which do not say what they act on. Two at most: the one that does not go on first, and the primary one last. On a surface up to 36rem wide they share the whole foot, one filling it and two taking half each; on a wider one each is 16rem wide, at the end."
      ]
    ],
    input: [
      "The whole surface is the target.",
      "Each action is a block of its own across the foot, a step from the tile's surface; whichever is pressed, the whole gives as one.",
      "When pressed, it darkens and gives a little, by any input.",
      "Enter and Space press it."
    ]
  }),
  component({
    slug: "toasts",
    title: "Toasts",
    summary: "What just happened, said in the top corner of the window.",
    when: "Use them to confirm something a person just did. They are notices the Model holds, so the Model decides how long they stay. Never put in one something a person must read.",
    code: `s.page({},\n  …,\n  // the last child of the page\n  s.toasts({ label: "Notifications" },\n    ...model.toasts.map((toast) =>\n      s.notice({ key: toast.id, title: toast.text, dismiss: { label: "Dismiss", onPress: Message.Dismissed({ id: toast.id }) } })\n    )\n  )\n)`,
    shown: (s, d) => [s.button({ onClick: d.toast("Saved to your files") }, "Save")],
    options: [
      ["label", "string", "The name of the region."],
      ["children", "notices", "The notices to show, oldest first."]
    ],
    input: [
      "They take no room in the page, and they are over everything else in the window, always: over a sheet, over a dialog, and over whatever is turning.",
      "They are in the top corner of the window, at the end of the line: under a bar along the top, and against the window's edge. They are one under another with no room between them: a hairline tells one from the next.",
      "Each one turns in on the window's edge, as a small door does, and turns out the same way when it is taken away. Give each notice a key, such as its id, so that the one taken away is the one that turns out.",
      "The toasts under one that goes stay where they are until it is out, and then move up into its place.",
      "The button that dismisses one is reached by Tab like any other."
    ]
  }),
  component({
    slug: "toggle",
    title: "Toggle",
    summary: "Something that is on or off, and takes effect at once.",
    when: "Use it for a setting that applies the moment it is switched. For something that waits for a form to be sent, use a check.",
    code: `s.toggle({ label: "Unread only", on, onChange: (on) => Message.Switched({ on }) })`,
    shown: (s, d) => [
      s.toggle({ label: "Unread only", on: d.flag("toggle"), onChange: d.setFlag("toggle") }),
      s.toggle({
        label: "Sync over mobile data (not on this plan)",
        on: false,
        onChange: d.setFlag("toggle-off"),
        disabled: true
      })
    ],
    options: [
      ["label", "string", "Part of the target."],
      ["on", "boolean", "Held by the Model."],
      ["onChange", "(on) => Msg", "Given the new state."]
    ],
    input: [
      "It is a button with the role of a “switch”: Space and Enter switch it on or off.",
      "The block slides from one end of the track to the other, so you see the change happen.",
      "The state is the block's position and the track's fill, not a colour alone."
    ]
  }),
  component({
    slug: "trail",
    title: "Trail",
    summary: "Where you came from: the way here from the top.",
    when: "Use it where places really are nested, to show the way down from the top. This site is flat, so it has none.",
    code: `s.trail({\n  label: "Example trail",\n  steps: [{ label: "Projects", href: "/" }, { label: "Standard", href: "/docs/button" }],\n  here: "README"\n})`,
    shown: (s) => [
      s.trail({
        label: "Example trail",
        steps: [
          { label: "Files", href: doc("trail") },
          { label: "Projects", href: doc("trail") },
          { label: "Standard", href: doc("trail") }
        ],
        here: "README"
      })
    ],
    options: [
      ["label", "string", "The name of the landmark."],
      ["steps", "{ label, href }[]", "From the top down. Each is a link back."],
      ["here", "string", "The page being read. It is not a link."]
    ],
    input: ["The steps are ordinary links.", "It wraps onto another line; no step is cut short."]
  })
]

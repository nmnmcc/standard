import type { Page } from "../model.ts"
import { component } from "../parts.ts"
import { Message } from "../model.ts"
import { DocsRoute } from "../routes.ts"

const doc = (slug: string) => DocsRoute.Doc.href({ params: { slug } })

const views = [{ value: "inbox", label: "Inbox" }, { value: "sent", label: "Sent" }, { value: "drafts", label: "Drafts" }]
const stops = [{ name: "Basket" }, { name: "Address", note: "Billing and delivery" }, { name: "Payment" }, { name: "Review" }, { name: "Done", note: "Confirmation by email" }]

export const components: ReadonlyArray<Page> = [
  component({
    slug: "avatar",
    title: "Avatar",
    summary: "A person, by picture or by initials.",
    when: "Use it beside a name, never in place of one. It is a square: Standard has no rounded corners to give it.",
    code: `s.text("body", s.avatar({ name: "Josef Müller" }), " Josef Müller")`,
    shown: (s) => [s.text("body", s.avatar({ name: "Josef Müller" }), " Josef Müller"), s.text("body", s.avatar({ name: "Emil Ruder" }), " Emil Ruder")],
    options: [["name", "string", "Read out, and the source of the initials."], ["src", "string?", "A picture, cropped to the square."]],
    input: ["It is not interactive. Put it in a link or a tile to make it so."]
  }),
  component({
    slug: "board",
    title: "Board",
    summary: "A list scanned for one row: short text, in tabular figures.",
    when: "Use it for a list that is scanned for one row and then acted on: orders, jobs, messages. For a table that is only read, use the plain table.",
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
        columns: [{ title: "Order" }, { title: "Customer" }, { title: "Items", numeric: true }, { title: "Total", numeric: true }],
        rows: [
          { cells: [s.bullet({ colour: "green" }, "A"), "Müller-Brockmann", "3", "148.00"], onSelect: d.toast("Order A: three items, paid") },
          { cells: [s.bullet({ colour: "red" }, "B"), "Ruder", "1", "36.50"], onSelect: d.toast("Order B: one item, unpaid") },
          { cells: [s.bullet({ colour: "blue" }, "C"), "Hofmann", "12", s.em("accent", "1 204.00")], onSelect: d.toast("Order C: twelve items, on hold") }
        ]
      })
    ],
    options: [["label", "string", "The name of the table."], ["columns", "{ title, numeric? }[]", "Numeric columns are flush right."], ["rows", "{ cells, onSelect? }[]", "A cell is text or an inline node. A row with onSelect can be pressed."], ["tone", "Tone?", "The ground. The one it is on unless said otherwise."]],
    input: ["The whole row takes a press, so a finger has the full width to aim at.", "The keyboard reaches a row by the button in its first cell. There is one tab stop per row.", "It is a real table: a screen reader announces the column of every cell.", "Too wide for the page, it scrolls sideways inside its own edges."]
  }),
  component({
    slug: "button",
    title: "Button",
    summary: "The plainest thing to press. It belongs to the language itself, in the Standard module.",
    when: "Use the primary kind for the one thing a region is for, and the secondary kind for everything else. A button says what it does: “Save address”, not “OK”.",
    code: `s.button({ onClick: Message.Saved(), icon: "save" }, "Save address")\ns.button({ kind: "secondary", onClick: Message.Cancelled() }, "Cancel")`,
    shown: (s, d) => [s.row({ gap: 2 }, s.button({ onClick: d.toast("Address saved"), icon: "save" }, "Save address"), s.button({ kind: "secondary", onClick: d.toast("Cancelled") }, "Cancel"), s.button({ disabled: true }, "Unavailable"))],
    options: [["onClick", "Msg?", "The message it sends."], ["kind", "\"primary\" | \"secondary\"", "Filled, or outlined."], ["type", "\"button\" | \"submit\"", "Submit sends its form's onSubmit."], ["disabled", "boolean?", "Muted, and does nothing."], ["icon", "Icon?", "A pictogram before the label. It never stands in for the label."]],
    input: ["Pressed, by a finger, a mouse button or the space bar, it fills with the accent and gives a little. A pointer resting on it changes nothing.", "Enter and Space both press it."]
  }),
  component({
    slug: "card",
    title: "Card",
    summary: "A surface that sets some content apart.",
    when: "Use it to group what belongs together. It is not pressed: a surface that is pressed is a tile, and looks like one.",
    code: `s.card({ colour: "green" },\n  s.text("label", "Today"),\n  s.text("heading", "Design review"),\n  s.text("body", "At ten, in the large room.")\n)`,
    shown: (s) => [s.grid({ gap: 2 }, s.col({ span: 6 }, s.card({ colour: "green" }, s.text("label", "Today"), s.text("heading", "Design review"), s.text("body", "At ten, in the large room."))), s.col({ span: 6 }, s.card({ tone: "ink", colour: "red" }, s.text("label", "Tomorrow"), s.text("heading", "Planning"), s.text("body", "At nine, online."))))],
    options: [["colour", "Colour?", "The colour it is filled with. Without one it is a tint of the page."], ["tone", "Tone?", "Its ground, when it has no colour."], ["gap", "Space?", "The distance between its children."]],
    input: ["It is not interactive. What is inside it keeps its own behaviour."]
  }),
  component({
    slug: "carousel",
    title: "Carousel",
    summary: "Several of a kind, one after another.",
    when: "Use it when the items are alike and any one will do to start from. Do not hide in it something a person has to find: what is off the edge is not seen.",
    code: `s.carousel({ label: "Projects" },\n  s.card({ colour: "red" }, …),\n  s.card({ colour: "green" }, …)\n)`,
    shown: (s) => [s.carousel({ label: "Projects" }, ...(["red", "green", "blue", "purple", "orange"] as const).map((line, index) => s.card({ colour: line, tone: "ink" }, s.text("title", String(index + 1)), s.text("body", "One of several."))))],
    options: [["label", "string", "The name of the region."]],
    input: ["Under a finger it is swiped, and stops on each item.", "It takes the focus, and the arrow keys scroll it.", "A mouse without a sideways wheel has a thin bar to drag.", "Scrolling stops at its edges and does not carry on into the page."]
  }),
  component({
    slug: "check",
    title: "Check",
    summary: "Something agreed to or not, as part of a form.",
    when: "Use it for a choice that is sent with a form. For a setting that takes effect at once, use a toggle.",
    code: `s.check({ name: "alerts", label: "Tell me when an order ships", checked, onChange })`,
    shown: (s, d) => [s.check({ name: "alerts", label: "Tell me when an order ships", checked: d.flag("check", true), onChange: d.setFlag("check") }), s.check({ name: "terms", label: "Not available on this plan", checked: false, onChange: d.setFlag("check-off"), disabled: true })],
    options: [["name", "string", "The name it is sent under."], ["label", "string", "Pressing it checks the box too."], ["checked", "boolean", "Held by the Model."], ["onChange", "(checked) => Msg", "Given the new state."]],
    input: ["The label is part of the target.", "Space checks and unchecks it.", "The box fills from its middle, so the change is seen to happen."]
  }),
  component({
    slug: "choice",
    title: "Choice",
    summary: "Which of a few values a setting has.",
    when: "Use it for two to five short values that fit on a line. For more, or for longer ones, use options or a select.",
    code: `s.choice({\n  name: "show", label: "Show", value, onChange,\n  items: [{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "closed", label: "Closed" }]\n})`,
    shown: (s, d) => [s.choice({ name: "choice", label: "Show", value: d.text("choice", "all"), onChange: d.setText("choice"), items: [{ value: "all", label: "All" }, { value: "open", label: "Open" }, { value: "closed", label: "Closed" }, { value: "archived", label: "Archived", disabled: true }] })],
    options: [["name", "string", "Names the group."], ["label", "string", "Shown above it."], ["value", "A", "The value chosen, held by the Model."], ["onChange", "(value: A) => Msg", "Given the value pressed."], ["items", "{ value, label, disabled? }[]", "The values, in order."]],
    input: ["It is a group of native radio buttons: Tab reaches the group once, and the arrow keys move between the values.", "Each segment is a full target under a finger.", "The values wrap onto another line rather than shrink."]
  }),
  component({
    slug: "dialog",
    title: "Dialog",
    summary: "A question that needs an answer before anything else.",
    when: "Use it rarely: for something that cannot be undone, or cannot go on without an answer. For a task with room to work in, use a sheet.",
    code: `s.dialog(\n  {\n    open, alert: true, title: "Delete this draft?",\n    close: { label: "Close", onPress: Message.Kept() },\n    actions: {\n      secondary: { label: "Keep it", onPress: Message.Kept() },\n      primary: { label: "Delete draft", icon: "delete", onPress: Message.Deleted() }\n    }\n  },\n  s.text("body", "A deleted draft cannot be brought back.")\n)`,
    shown: (s, d) => [
      s.button({ onClick: d.setFlag("dialog")(true) }, "Delete draft"),
      s.dialog({ open: d.flag("dialog"), alert: true, title: "Delete this draft?", close: { label: "Close", onPress: d.setFlag("dialog")(false) }, actions: { secondary: { label: "Keep it", onPress: d.setFlag("dialog")(false) }, primary: { label: "Delete draft", icon: "delete", onPress: d.setFlag("dialog")(false) } } }, s.text("body", "A deleted draft cannot be brought back."))
    ],
    options: [["open", "boolean", "Held by the Model: it is open while this is true."], ["title", "string", "Says what is being asked."], ["close", "{ label, onPress }", "The way back, always in the same corner."], ["alert", "boolean?", "A press beside it no longer dismisses it."], ["actions", "{ primary, secondary? }?", "The answers, as two large buttons across its foot, edge to edge and touching. Each is { label, onPress, icon? }. The primary one goes on and is at the end; alone, it keeps its half."]],
    input: ["The focus moves into it, stays inside it, and goes back to where it was when it closes.", "Escape asks to close it. The Model decides.", "It sits flush with the page's margin near the top, where it is read first, let down from above the window.", "While it is open the page behind it steps back, under a veil of its own ground: it pales in the light and darkens in the dark.", "It leaves upward, the way it came. Neither it nor the veil fades."]
  }),
  component({
    slug: "disclosure",
    title: "Disclosure",
    summary: "More, on request: a heading that opens what is under it.",
    when: "Use it for detail most people will not need. Disclosures that share a name are an accordion: opening one closes the others.",
    code: `s.disclosure({ name: "faq", title: "Can I change my plan later?" },\n  s.text("body", "At any time. The change applies from the next bill.")\n)`,
    shown: (s) => [
      s.stack({ gap: 0 },
        s.disclosure({ name: "faq", title: "Can I change my plan later?", open: true }, s.text("body", "At any time. The change applies from the next bill.")),
        s.disclosure({ name: "faq", title: "Is there a discount for a year?" }, s.text("body", "Yes: two months free.")),
        s.disclosure({ name: "faq", title: "How do I leave?" }, s.text("body", "From Settings, in one step. Your files stay yours."))
      )
    ],
    options: [["title", "string", "The heading that is pressed."], ["name", "string?", "Disclosures with the same name open one at a time."], ["open", "boolean?", "Open to begin with."]],
    input: ["The whole heading is the target.", "Enter and Space open and close it.", "The content grows down from the heading and goes back up into it. The arrow turns to point the way it will go.", "It is a native details element: find-in-page opens it when the match is inside."]
  }),
  component({
    slug: "field",
    title: "Field",
    summary: "A labelled input: a line of text, several lines, or a pick from a list. It belongs to the language itself, in the Standard module.",
    when: "Every field has a label that stays in view. The Model holds the value and the error: the browser's own validation is off, so the message is yours.",
    code: `s.field({\n  name: "city", label: "Send to", value, onInput,\n  hint: "A city or a postcode",\n  suggestions: ["Basel", "Bern", "Zürich"],\n  error: value === "" ? "Say where to send it" : null\n})\ns.select({ name: "plan", label: "Plan", value, onChange, options })\ns.textarea({ name: "note", label: "Note", value, onInput })`,
    shown: (s, d) => [
      s.field({ name: "city", label: "Send to", value: d.text("field", "Zür"), onInput: d.setText("field"), hint: "A city or a postcode", suggestions: ["Basel", "Bern", "Geneva", "Zürich"], error: d.text("field", "Zür") === "" ? "Say where to send it" : null }),
      s.field({ name: "date", label: "On", type: "date", value: d.text("field-date", "2026-12-06"), onInput: d.setText("field-date") }),
      s.select({ name: "plan", label: "Plan", value: d.text("field-zone", "b"), onChange: d.setText("field-zone"), options: [{ value: "a", label: "Free" }, { value: "b", label: "Team" }, { value: "c", label: "Company" }] }),
      s.textarea({ name: "note", label: "Note for the courier", value: d.text("field-note"), onInput: d.setText("field-note"), placeholder: "It grows with what is typed" })
    ],
    options: [["name, label", "string", "The name it is sent under, and what it is called."], ["value, onInput", "string, (value) => Msg", "Held by the Model."], ["type", "\"text\" | \"email\" | \"date\" | …", "Dates and times use the browser's own picker."], ["hint", "string?", "What to enter, said under the field."], ["suggestions", "string[]?", "Values the browser offers as the person types."], ["error", "string | null", "Colours the field and is read out."]],
    input: ["A press on the label puts the caret in the field.", "On a phone the type chooses the keyboard, and a date or a select opens the system's own wheel.", "Suggestions are the browser's: arrow keys and Enter under a keyboard, a list above the keyboard under a finger.", "The focus is shown by the rule under the field taking the accent."]
  }),
  component({
    slug: "flap",
    title: "Flap",
    summary: "A readout that rolls to a new value.",
    when: "Use it for a value that changes while it is watched: minutes left, a count, a status. It rolls to the new value through every glyph between, so a number is seen to count. ",
    code: `s.text("title", s.flap(String(minutes).padStart(2, "0")), " min")`,
    shown: (s, d) => [
      s.text("title", s.flap(String(d.number("flap", 7)).padStart(2, "0")), " min ", s.flap(["OPEN   ", "PACKED ", "SENT   ", "ARRIVED"][d.number("flap", 7) % 4] ?? "")),
      s.row({ gap: 2 }, s.button({ onClick: d.setNumber("flap")(Math.max(0, d.number("flap", 7) - 1)) }, "A minute passes"), s.button({ kind: "secondary", onClick: d.setNumber("flap")(48) }, "Set to 48"))
    ],
    options: [["text", "string", "Figures, capitals, space and / : - . are on the reel. Keep the length the same from one value to the next."]],
    input: ["It is not interactive.", "A screen reader is given the value as text, not the cells.", "It rolls; it does not fade. With “reduce motion” set, it changes at once."]
  }),
  component({
    slug: "menu",
    title: "Menu",
    summary: "A few things to do, behind one button.",
    when: "Use it for actions that are wanted now and then. What is wanted every time is a button of its own.",
    code: `s.menu({\n  name: "order", label: "Order",\n  items: [\n    { label: "Duplicate", icon: "content-copy", onPress: Message.Duplicated() },\n    { label: "Send by email", icon: "send", onPress: Message.Sent() }\n  ]\n})`,
    shown: (s, d) => [s.menu({ name: "order", label: "Order", items: [{ label: "Duplicate", icon: "content-copy", onPress: d.toast("Duplicated") }, { label: "Send by email", icon: "send", onPress: d.toast("Sent by email") }, { label: "Refund", icon: "refresh", onPress: d.toast("Refunded"), disabled: true }] })],
    options: [["name", "string", "Names the menu on the page."], ["label", "string", "The button. Its arrow points the way the menu will open: down, or up when that is where the room is."], ["items", "{ label, onPress, icon?, disabled? }[]", "What can be done. Give a pictogram to every item or to none."]],
    input: ["It opens under its button, or over it when there is no room under and more above. The arrow already points that way before it is pressed, and the menu is drawn out of the button that way.", "Escape, a press elsewhere, or a choice closes it, and the focus goes back to the button.", "Tab moves through the items.", "It is drawn down out of the button and back up into it."]
  }),
  component({
    slug: "navigator",
    title: "Navigator",
    summary: "Everywhere one can go, in two layers: a bar of groups, and a pane with the places of one of them. At the side, along the head, or along the foot.",
    when: "Use one for an app or a site with more places than a row can hold. The bar has each group, by a pictogram and its name; the pane has the places of the group that was pressed. It takes one of three places. At the side, the bar is a rail as wide as its pictograms until it is opened, and the pane is beside it. Along the top, the bar is a row and the pane hangs under the group that is shown, its places in a list read down, as a menu does. Along the bottom, where a thumb is, the bar is a row of tabs and the pane rises from behind it; a narrow window always has it there. Shut, there is only the bar. The group shown, and the pane with its places, are a block of colour: the group's own if it has one, the accent if not. The place one is at is the two colours turned round: a block of what the colour carries, with its name in the colour. The one around this page is the example.",
    code: `s.page({},\n  s.navigator(\n    {\n      label: "Contents",\n      brand: { name: "Mail", colour: "blue" },\n      place: "side", // or "top", or "bottom"\n      mode: "docked", // or "sheet"\n      shown: model.group, onShow: (index, as) => Message.ShowedGroup({ index, as }),\n      open: model.pane !== null, // shut until the button or a group is pressed\n      toggle: { label: "Contents", onToggle: (open, as) => Message.ToggledPane({ open, as }) },\n      groups: [\n        { label: "Folders", icon: "folder", colour: "blue", links: [{ label: "Inbox", href: "/inbox", current: true }, { label: "Drafts", href: "/drafts" }] },\n        { label: "Calendar", icon: "calendar-today", colour: "green", links: [{ label: "Week", href: "/week" }] }\n      ]\n    },\n    s.section({ as: "main" }, …),\n    s.toasts({ label: "Notifications" })\n  )\n)`,
    shown: (s, d) => [
      s.text("body", "The navigator around this page is the example. On a narrow window it stays along the bottom, whatever is chosen here."),
      s.choice({ name: "navigator-place", label: "Place", value: d.text("navigator-place", "side"), onChange: d.setText("navigator-place"), items: [{ value: "side", label: "Side" }, { value: "top", label: "Top" }, { value: "bottom", label: "Bottom" }] }),
      s.toggle({ label: "As a sheet", on: d.flag("navigator-sheet"), onChange: d.setFlag("navigator-sheet") }),
      s.row({ gap: 2 }, s.button({ onClick: Message.ToggledPane({ open: true, as: d.flag("navigator-sheet") || d.text("navigator-place", "side") === "bottom" ? "sheet" : "docked" }) }, "Open it"), s.button({ kind: "secondary", onClick: Message.ToggledPane({ open: false, as: "docked" }) }, "Shut it"))
    ],
    options: [["label", "string", "The name of the landmark."], ["groups", "{ label, icon, colour?, links }[]", "Links are { label, href, icon?, current? }. A group needs a pictogram: it is all there is of it in a rail that is shut. A group's colour, if it has one, is what it and its pane are set on when it is shown."], ["brand", "{ name, icon?, src?, colour? }?", "Whose app this is: a mark and a name at the head of the bar, in place of the three bars, and the button that opens and shuts the navigator. The mark is a picture, a pictogram, or with neither a square of colour. Along the bottom there is no room for it."], ["shown", "number", "The index of the group whose places are in the pane. The Model keeps it."], ["onShow", "(index, as) => Msg", "Sent when a group is pressed. Have the Model open the navigator on it as well."], ["place", "\"side\" | \"top\" | \"bottom\"", "Where it is. At the side unless said otherwise; along the bottom on a narrow window, whatever is said."], ["mode", "\"docked\" | \"sheet\"", "At the side: whether the open pane takes its room from the page, or the window moves over to it. Docked unless said otherwise. Along the bottom it is always a sheet; along the top it hangs over the page and counts as one."], ["open", "boolean?", "Whether it is open: the pane, and at the side the names in the rail. Shut unless said otherwise."], ["toggle", "{ label, onToggle }", "The button's name, and what it sends: onToggle(open, as) is given the state to go to. Like onShow, it is told whether the window it was pressed in has the navigator docked or as a sheet."], ["tone", "Tone?", "Its ground. The one it is on unless said otherwise."], ["children", "blocks", "The page. Toasts go last."]],
    input: ["Pressing a group shows its places and goes nowhere; shut, it opens the navigator. Pressing the group that is shown, while it is open, shuts it. Pressing a place goes to it.", "At the side and along the top, a button of three bars opens and shuts it, and says whether it is expanded. Along the bottom the tabs do.", "At the side, docked, it opens by its edges moving; as a sheet, it and the page move together, the same distance. Along the bottom the pane rises and the page goes up by as much. Along the top the pane is drawn down out of the bar, under the group pressed, and moves nothing.", "Going to a place and shutting the navigator are never one movement. Docked, it stays and the window travels. As a sheet, the window coming back from it is the movement, and the page has changed by then.", "A change of group moves the lists the way the groups lie.", "The block that marks where one is sweeps from the row left to the row arrived at, in step with the page; no name moves.", "A list longer than its pane scrolls by itself, and keeps the place one is at in view."]
  }),
  component({
    slug: "notice",
    title: "Notice",
    summary: "Something a person should know before going on.",
    when: "Use it for something a person should know before going on. Caution is for what changes their plans; everything else is information.",
    code: `s.notice(\n  { title: "The export is taking longer than usual", level: "caution", dismiss: { label: "Dismiss", onPress: Message.Dismissed() } },\n  s.text("body", "Large files add about five minutes.")\n)`,
    shown: (s, d) => [
      !d.flag("notice-gone") && s.notice({ title: "The export is taking longer than usual", level: "caution", dismiss: { label: "Dismiss", onPress: d.setFlag("notice-gone")(true) } }, s.text("body", "Large files add about five minutes.")),
      d.flag("notice-gone") && s.button({ kind: "secondary", onClick: d.setFlag("notice-gone")(false) }, "Show it again"),
      s.notice({ title: "New prices from 14 December" }, s.text("body", "The yearly plan costs less."))
    ],
    options: [["icon", "Icon?", "The pictogram before the title. Left out, it is info, or warning for a caution."], ["title", "string", "What happened, in a line."], ["level", "\"info\" | \"caution\"", "Caution is the yellow and black of a warning sign, and is read out at once."], ["dismiss", "{ label, onPress }?", "A button that puts it away."]],
    input: ["The button that dismisses it is an ordinary button, in the same corner every time.", "A caution is announced to a screen reader when it appears; information waits its turn."]
  }),
  component({
    slug: "options",
    title: "Options",
    summary: "Which of several values, as a list down the page.",
    when: "Use it where a choice has more than a few values, or their names are long. The values stay in view, unlike in a select.",
    code: `s.options({ name: "plan", label: "Plan", value, onChange, items })`,
    shown: (s, d) => [s.options({ name: "options", label: "Plan", value: d.text("options", "day"), onChange: d.setText("options"), items: [{ value: "single", label: "Free, for one person" }, { value: "day", label: "Team, up to ten people" }, { value: "week", label: "Company, any number" }, { value: "month", label: "Custom, on request" }] })],
    options: [["name, label", "string", "Names the group, and what it is called."], ["value, onChange", "A, (value: A) => Msg", "Held by the Model."], ["items", "{ value, label, disabled? }[]", "The values, in order."]],
    input: ["Native radio buttons: one tab stop, then the arrow keys.", "Each row is a full target across its whole width.", "One mark for the group, which slides to the value chosen."]
  }),
  component({
    slug: "pager",
    title: "Pager",
    summary: "The page before and the page after, by name.",
    when: "Use it at the foot of a page that has neighbours. It says what next is, not only that there is one. The one at the foot of this page is an example.",
    code: `s.pager({\n  label: "Pages",\n  previous: { label: "Previous", title: "Options", href },\n  next: { label: "Next", title: "Pagination", href }\n})`,
    shown: (s) => [s.pager({ label: "Example pages", previous: { label: "Previous", title: "Chapter two", href: doc("pager") }, next: { label: "Next", title: "Chapter four", href: doc("pager") } })],
    options: [["label", "string", "The name of the landmark."], ["previous, next", "{ label, title, href }?", "Left out at either end of the line."], ["axis", "\"horizontal\" | \"vertical\"", "Which way the arrows point: along the line, or up and down a list."]],
    input: ["Each half is one large link.", "The arrow says which way the page lies."]
  }),
  component({
    slug: "pagination",
    title: "Pagination",
    summary: "Which page of several, by number.",
    when: "Use it for a long list cut into numbered pages. The first, the last and the neighbours of the current page are always shown.",
    code: `s.pagination({ label: "Results", page, count: 12, onChange, previous: "Previous page", next: "Next page" })`,
    shown: (s, d) => [s.pagination({ label: "Results", page: d.number("pagination", 5), count: 12, onChange: d.setNumber("pagination"), previous: "Previous page", next: "Next page" })],
    options: [["page, count", "number", "The current page, from 1, and how many there are."], ["onChange", "(page) => Msg", "Given the page pressed."], ["previous, next", "string", "What the two arrows are called."]],
    input: ["Every number is a full square target.", "The arrows are disabled at either end rather than removed, so nothing shifts under the pointer."]
  }),
  component({
    slug: "popover",
    title: "Popover",
    summary: "More about something, behind one button, next to it.",
    when: "Use it for a short aside. It replaces the tooltip, which Standard does not have: a finger cannot hover, so nothing is shown by hovering alone.",
    code: `s.popover({ name: "plans", label: "About plans" },\n  s.text("body", "A plan covers everyone in the team.")\n)`,
    shown: (s) => [s.popover({ name: "plans", label: "About plans" }, s.text("body", "A plan covers everyone in the team, on every device."))],
    options: [["name", "string", "Names it on the page."], ["label", "string", "The button."]],
    input: ["A press opens it, by any input.", "Escape or a press elsewhere closes it, and the focus goes back to the button.", "It opens under its button, or over it when there is no room under and more above. The arrow already points that way before it is pressed, and the popover is drawn out of the button that way."]
  }),
  component({
    slug: "progress",
    title: "Progress",
    summary: "How far along something is.",
    when: "Use it for work the page is doing. For the steps of a task a person is doing, use a route.",
    code: `s.progress({ label: "Uploading the report", value: 0.6 })\ns.progress({ label: "Connecting" }) // not yet known how far`,
    shown: (s, d) => [s.progress({ label: "Uploading the report", value: d.number("progress", 30) / 100 }), s.slider({ name: "progress", label: "Set it", value: d.number("progress", 30), min: 0, max: 100, onInput: d.setNumber("progress"), shown: `${d.number("progress", 30)}%` }), s.progress({ label: "Connecting" })],
    options: [["label", "string", "What is in progress."], ["value", "number?", "From 0 to 1. Without it, a block runs the length of the track."]],
    input: ["It is not interactive.", "The bar moves to a new value rather than jumping to it."]
  }),
  component({
    slug: "route",
    title: "Route",
    summary: "The steps of something with an order, and the one it has reached.",
    when: "Use it for anything with an order and a position: the steps of a task, the stages of an order, the events of a day. It answers “where am I, and what is ahead”.",
    code: `s.route({\n  label: "Order 4127", colour: "green",\n  at: 2, onSelect: (index) => Message.ChoseStop({ index }),\n  stops: [{ name: "Basket" }, { name: "Address", note: "Billing and delivery" }, …]\n})`,
    shown: (s, d) => [s.route({ label: "Order 4127", colour: "green", at: d.number("route", 2), onSelect: d.setNumber("route"), stops }), s.route({ label: "Order", axis: "horizontal", at: d.number("route", 2), stops: stops.map((stop) => ({ name: stop.name })) })],
    options: [["stops", "{ name, note? }[]", "In order."], ["at", "number?", "The step reached. Those before it are done."], ["onSelect", "(index) => Msg", "Makes each step a button."], ["line", "Colour?", "The colour of the line."], ["axis", "\"vertical\" | \"horizontal\"", "Horizontal on a wide page only: it turns upright on a narrow one."]],
    input: ["With onSelect each step is a button across its whole row.", "The step reached is announced as the current one.", "Steps done are muted in colour and also come first, so the state does not rest on colour alone."]
  }),
  component({
    slug: "sheet",
    title: "Sheet",
    summary: "The place next to the page: a task, some detail, or the navigation.",
    when: "Use it for detail, a short task, or the contents of an app. It is not a layer over the page but the place next to it: the window moves over, and the page it came from is still there at its side.",
    code: `s.sheet(\n  { open, title: "Order 4127", close: { label: "Close", onPress: Message.Closed() } },\n  s.route({ label: "Progress", stops })\n)`,
    shown: (s, d) => [
      s.button({ onClick: d.setFlag("sheet")(true) }, "Show the order"),
      s.sheet({ open: d.flag("sheet"), title: "Order 4127", close: { label: "Close", onPress: d.setFlag("sheet")(false) } }, s.route({ label: "Progress", colour: "green", at: 2, stops }))
    ],
    options: [["open", "boolean", "Held by the Model."], ["title", "string", "Where one now is."], ["close", "{ label, onPress }", "The way back, always in the same corner."], ["side", "\"start\" | \"end\"", "Which side of the page it lies on. The end, unless said otherwise."]],
    input: ["Under a mouse it opens at the side. On a narrow screen it comes up from the bottom edge, where a thumb is, and clears the home indicator.", "Escape, a press on the page behind, and its own button all ask to close it.", "The focus is kept inside and handed back on closing.", "The page slides away by exactly as much as the sheet slides in, and back on closing: one window, one movement. Nothing is dimmed."]
  }),
  component({
    slug: "signage",
    title: "Signage",
    summary: "A bullet that tells things of a kind apart, and an arrow that says which way.",
    when: "Use a bullet where things of a kind are told apart: each is known by its letter and by its colour, both. Use an arrow where a direction is meant, not as decoration.",
    code: `s.text("body", s.bullet({ colour: "green" }, "A"), " in review ", s.arrow("up-right"))`,
    shown: (s) => [s.text("lead", s.bullet({ colour: "green" }, "A"), " in review ", s.arrow("up-right")), s.text("lead", ...(["up", "up-right", "right", "down-right", "down", "down-left", "left", "up-left"] as const).flatMap((direction) => [s.arrow(direction), "  "]))],
    options: [["bullet: line", "Colour?", "Its colour. Without one, the colour of the text."], ["arrow: direction", "one of eight", "Where it points."], ["arrow: label", "string?", "Read out. Without it the arrow is for the eye only."]],
    input: ["Neither is interactive."]
  }),
  component({
    slug: "skeleton",
    title: "Skeleton",
    summary: "Where content will be, while it loads.",
    when: "Use it when the shape of what is coming is known. It holds the place, so nothing moves when the content arrives.",
    code: `s.skeleton({ label: "Loading orders", lines: 3 })`,
    shown: (s) => [s.skeleton({ label: "Loading orders", lines: 3 })],
    options: [["label", "string", "Read out while it waits."], ["lines", "1 | 2 | 3 | 4", "How many lines to hold."]],
    input: ["It is not interactive.", "A block runs along each line, and is still for whoever asks for less motion."]
  }),
  component({
    slug: "slider",
    title: "Slider",
    summary: "A number picked along a track.",
    when: "Use it when the feel of the amount matters more than the figure. Where the exact number matters, use a field.",
    code: `s.slider({ name: "walk", label: "Remind me after", value, min: 0, max: 30, step: 5, onInput, shown: \`\${value} min\` })`,
    shown: (s, d) => [s.slider({ name: "walk", label: "Remind me after", value: d.number("slider", 10), min: 0, max: 30, step: 5, onInput: d.setNumber("slider"), shown: `${d.number("slider", 10)} min` })],
    options: [["value, min, max, step", "number", "Held by the Model."], ["onInput", "(value) => Msg", "Sent as it moves."], ["shown", "string?", "The value as written beside the label."]],
    input: ["Dragged by a mouse or a finger; a press on the track jumps to it.", "The arrow keys move it a step; Home and End go to the ends.", "The track is a full target tall, and a vertical swipe across it still scrolls the page."]
  }),
  component({
    slug: "tabs",
    title: "Tabs",
    summary: "Which of several views is shown.",
    when: "Use them for views of the same thing, side by side. The view chosen is always marked, so it is never in doubt which one is on show.",
    code: `s.tabs({\n  name: "view", label: "View", value, onChange,\n  items: [{ value: "inbox", label: "Inbox" }, { value: "sent", label: "Sent" }]\n})`,
    shown: (s, d) => [s.tabs({ name: "tabs", label: "View", value: d.text("tabs", "inbox"), onChange: d.setText("tabs"), items: views }), s.text("body", "Showing: ", s.em("strong", d.text("tabs", "inbox")), ".")],
    options: [["name, label", "string", "Names the group, and what it is called."], ["value, onChange", "A, (value: A) => Msg", "Held by the Model."], ["items", "{ value, label, icon?, disabled? }[]", "The views, in order. A pictogram goes before a label, for every view or for none."]],
    input: ["Native radio buttons: one tab stop, then the arrow keys, which choose as they move.", "When the row does not fit, it scrolls under a finger and snaps.", "One mark for the row, which slides to the view chosen."]
  }),
  component({
    slug: "tag",
    title: "Tag",
    summary: "A word that says what state or kind a thing is, and a key of the keyboard.",
    when: "Use a tag for a state that has a name. The word carries the meaning; a colour may back it up.",
    code: `s.text("body", "Order 4128 ", s.tag({ colour: "red" }, "Late"))\ns.text("body", "Press ", s.key("Esc"), " to close.")`,
    shown: (s) => [s.text("body", "Order 4127 ", s.tag({ colour: "green" }, "Shipped"), "  Order 4128 ", s.tag({ colour: "red" }, "Late"), "  Order 4129 ", s.tag({ icon: "edit" }, "Draft")), s.text("body", "Press ", s.key("Esc"), " to close, or ", s.key("Tab"), " to move on.")],
    options: [["tag: colour", "Colour?", "Fills it with the colour. Without it, an outline."], ["tag: icon", "Icon?", "A pictogram before the word."], ["key", "string", "The name on the key."]],
    input: ["Neither is interactive."]
  }),
  component({
    slug: "tile",
    title: "Tile",
    summary: "One large thing to press.",
    when: "Use it where a few destinations deserve a large target each. It is a button: what it holds is a pictogram, a figure, a name and a note, and nothing else can be put in it.",
    code: `s.tile({ label: "Drafts", icon: "edit", value: "3", note: "Press to open", colour: "green", onPress })`,
    shown: (s, d) => [s.grid({ gap: 2 }, ...([["12", "Inbox", "red", "mail"], ["3", "Drafts", "green", "edit"], ["48", "Archive", "blue", "folder"]] as const).map(([value, label, line, icon]) => s.col({ span: 4 }, s.tile({ label, value, icon, note: "Press to open", colour: line, onPress: d.toast(`${label}: ${value} items`) }))))],
    options: [["label", "string", "Its name."], ["value, note", "string?", "A large figure above the name, a note below."], ["icon", "Icon?", "A pictogram at its head."], ["colour", "Colour?", "The colour it is filled with."], ["tone", "Tone?", "Its ground, when it has no colour. The one it is on unless said otherwise."], ["onPress", "Msg", "What pressing it sends."]],
    input: ["The whole surface is the target.", "Pressed, it darkens and gives a little, by any input.", "Enter and Space press it."]
  }),
  component({
    slug: "toasts",
    title: "Toasts",
    summary: "What just happened, said at the foot of the window.",
    when: "Use them to confirm something a person just did. They are notices the Model holds, so the Model decides how long they stay. Never put in one what must be read.",
    code: `s.page({},\n  …,\n  // the last child of the page\n  s.toasts({ label: "Notifications" },\n    ...model.toasts.map((toast) =>\n      s.notice({ title: toast.text, dismiss: { label: "Dismiss", onPress: Message.Dismissed({ id: toast.id }) } })\n    )\n  )\n)`,
    shown: (s, d) => [s.button({ onClick: d.toast("Saved to your files") }, "Save")],
    options: [["label", "string", "The name of the region."], ["children", "notices", "The notices to show, oldest first."]],
    input: ["They sit at the bottom left, clear of the home indicator, and take no room in the page.", "Each comes up from the foot of the window.", "The button that dismisses one is reached by Tab like any other."]
  }),
  component({
    slug: "toggle",
    title: "Toggle",
    summary: "Something that is on or off, and takes effect at once.",
    when: "Use it for a setting that applies the moment it is switched. For something that waits for a form to be sent, use a check.",
    code: `s.toggle({ label: "Unread only", on, onChange: (on) => Message.Switched({ on }) })`,
    shown: (s, d) => [s.toggle({ label: "Unread only", on: d.flag("toggle"), onChange: d.setFlag("toggle") }), s.toggle({ label: "Sync over mobile data (not on this plan)", on: false, onChange: d.setFlag("toggle-off"), disabled: true })],
    options: [["label", "string", "Part of the target."], ["on", "boolean", "Held by the Model."], ["onChange", "(on) => Msg", "Given the new state."]],
    input: ["It is a button with the role of a switch: Space and Enter flip it.", "The block slides from one end of the track to the other, so the change is seen to happen.", "The state is the block's position and the track's fill, not a colour alone."]
  }),
  component({
    slug: "trail",
    title: "Trail",
    summary: "Where one came from: the way here from the top.",
    when: "Use it where places really are nested, to show the way down from the top. This site is flat, so it has none.",
    code: `s.trail({\n  label: "You are here",\n  steps: [{ label: "Standard", href: "/" }, { label: "Components", href: "/docs/button" }],\n  here: "Trail"\n})`,
    shown: (s) => [s.trail({ label: "Example trail", steps: [{ label: "Files", href: doc("trail") }, { label: "Projects", href: doc("trail") }, { label: "Standard", href: doc("trail") }], here: "README" })],
    options: [["label", "string", "The name of the landmark."], ["steps", "{ label, href }[]", "From the top down. Each is a link back."], ["here", "string", "The page being read. It is not a link."]],
    input: ["The steps are ordinary links.", "It wraps onto another line rather than cut a step short."]
  })
]

import { Palette, Standard } from "@nmnmcc/standard"
import { Option, Schema } from "effect"
import { browsers, touches } from "../../../standard/browsers.ts"
import type { Block, Page, S } from "../model.ts"
import { example, gridPicture, options, part, points } from "../parts.ts"
import { DocsRoute } from "../routes.ts"

const doc = (slug: string) => DocsRoute.Doc.href({ params: { slug } })

/** One of the five ideas: what it means, where Metro went wrong with it, what Standard does, and the rules that carry it out. */
const idea = (
  s: S,
  spec: {
    readonly title: string
    readonly meaning: string
    readonly wrong: string
    readonly here: string
    readonly rules: string
  }
): Block =>
  part(
    s,
    spec.title,
    s.text("body", spec.meaning),
    s.facts(
      {},
      { name: "Where Metro went wrong", value: spec.wrong },
      { name: "What Standard does", value: spec.here },
      { name: "The rules that carry it out", value: spec.rules }
    )
  )

/** The names of the browsers, as `browsers.ts` gives them. */
const browserNames: Readonly<Record<string, string>> = {
  safari: "Safari on a Mac",
  ios: "Safari on iPhone and iPad",
  chrome: "Chrome",
  edge: "Edge",
  firefox: "Firefox"
}

/** Each browser Standard works in, by name, and its oldest version. */
const oldest = browsers.map((target): readonly [string, string] => {
  const [, name = target, version = ""] = /^([a-z]+)([\d.]+)$/.exec(target) ?? []
  return [browserNames[name] ?? name, version]
})

export const language: ReadonlyArray<Page> = [
  {
    slug: "",
    group: "Introduction",
    title: "Overview",
    summary: "A design language for interfaces, and the libraries that hold a page to it.",
    body: (s) => [
      s.text(
        "lead",
        "Standard is the Swiss Style of graphic design, taken as far as an interface needs: a grid, one typeface, flat colour that means something, and no ornament. Its ideas are the five of Metro, worked out again for today. An app built with it is one canvas, with the navigator staying in the window and every view moving across it; its components are built around what a person does; and nobody in it gets lost."
      ),
      s.grid(
        {},
        s.col(
          { span: 3, fill: true },
          s.card(
            { colour: "red" },
            s.text("label", "01"),
            s.text("heading", "Principles"),
            s.text("body", "Five ideas from Metro, worked out again, and the eight rules that carry them out.")
          ),
          s.text("body", s.link({ href: doc("principles") }, "Read the principles"))
        ),
        s.col(
          { span: 3, fill: true },
          s.card(
            { colour: "blue" },
            s.text("label", "02"),
            s.text("heading", "Foundations"),
            s.text("body", "The grid, the type, the colours, the pictograms and the motion every page is made of.")
          ),
          s.text("body", s.link({ href: doc("layout") }, "Start with layout"))
        ),
        s.col(
          { span: 3, fill: true },
          s.card(
            { colour: "green" },
            s.text("label", "03"),
            s.text("heading", "Components"),
            s.text(
              "body",
              "Things to press, choose, switch, follow and dismiss, the same under a mouse, a finger and a keyboard."
            )
          ),
          s.text("body", s.link({ href: doc("button") }, "See the components"))
        )
      ),
      part(
        s,
        "How this site is put together",
        s.text(
          "body",
          "The navigator has one layer: the four places of the site, each a pictogram and its name, and each one press away. The site has one colour, the accent of its theme: the place you are at is a block of it. A place starts with what is in it, the pages of its group, each by its name. On a narrow window the places are a row of tabs along the bottom. Go to another place, and it is there at once. Go to the page before or after this one, at the foot of the page, and it comes in at the side, whole, as the page you leave goes out."
        )
      ),
      part(
        s,
        "Examples",
        s.text(
          "body",
          "Six apps built with the package, served beside this site. The bank, the estate agency, the café and the blog are whole products, and were built to find out what the language was missing."
        ),
        s.list(
          { marker: "none", ruled: true },
          s.text(
            "body",
            s.link({ href: "examples/bank/", external: true }, "Bank"),
            s.br,
            s.em(
              "muted",
              "Sign-in, accounts, transfers, payees, cards, goals and settings. Any customer number and any six digits sign you in."
            )
          ),
          s.text(
            "body",
            s.link({ href: "examples/estate/", external: true }, "Estate agency"),
            s.br,
            s.em(
              "muted",
              "A search with filters, homes with pictures, viewings to book, a mortgage calculator and a valuation in three steps."
            )
          ),
          s.text(
            "body",
            s.link({ href: "examples/cafe/", external: true }, "Café"),
            s.br,
            s.em(
              "muted",
              "A menu to order from, drinks made your way, a basket, a checkout, an order you can follow, and a stamp card."
            )
          ),
          s.text(
            "body",
            s.link({ href: "examples/blog/", external: true }, "Blog"),
            s.br,
            s.em(
              "muted",
              "Articles set as long text, an archive with a search, comments, a reading list, and a place to write with a preview."
            )
          ),
          s.text(
            "body",
            s.link({ href: "examples/station/", external: true }, "Station"),
            s.br,
            s.em("muted", "Departures, lines and settings of one station, with the Ui module.")
          ),
          s.text(
            "body",
            s.link({ href: "examples/poster/", external: true }, "Poster"),
            s.br,
            s.em("muted", "A poster page, with the Standard module only.")
          )
        )
      ),
      part(
        s,
        "One package and this site",
        s.table({
          columns: [{ title: "Package" }, { title: "What it holds" }],
          rows: [
            [
              "@nmnmcc/standard",
              "The library. Its Standard module is the language itself: grid, type, colour, text, forms, and the motion of a change of view. Its Ui module adds interactive components in that language."
            ],
            [
              "@nmnmcc/standard-docs",
              "This site. It is built with the package above and nothing else, and is meant to be read as an example."
            ]
          ]
        })
      )
    ]
  },
  {
    slug: "principles",
    group: "Introduction",
    title: "Principles",
    summary: "Five ideas, where Metro went wrong with them, and the eight rules that carry them out here.",
    body: (s) => [
      s.text(
        "lead",
        "Standard starts from five ideas. They are the ideas of Metro, the design language of Windows Phone. The ideas were right; the way Metro carried them out was not. Standard keeps the ideas, leaves the look, and works each idea out again for today: for a finger, a mouse and a keyboard at the same time, for a window of any size, for light and dark, for people who use a screen reader, and with a type system that keeps every page to them."
      ),
      idea(s, {
        title: "Clean, light, open, fast",
        meaning: "Nothing is on a page that does not need to be there, and what is there answers at once.",
        wrong:
          "Its panoramas and hubs were open, but they kept the structure out of sight. A few screens in, a person no longer knew where they were, or the way back.",
        here: "Open does not mean hidden. The grid and the door make the structure plain, and the navigator, the pager and the trail say it in words. A press answers at once, with no wait for a second tap. One stylesheet, Effect as the only dependency, and pages that can be made on the server keep it fast.",
        rules: "1. Everything sits on the grid. 4. No ornament. 7. Nobody gets lost."
      }),
      idea(s, {
        title: "Celebrate typography",
        meaning: "Type is the picture. A page gets its force from the size and the weight of its letters.",
        wrong:
          "It used type as an ornament: thin weights, every word in small letters, and headings cut off at the edge of the screen. That was hard to read, and every app had to use the same typeface.",
        here: "Type is celebrated by being read. There are two weights, regular and bold, and no thin one; there are seven sizes and no others. Text is flush left, and a line has 68 characters at most. Every app chooses its own family.",
        rules: "2. One typeface, two weights, a fixed scale."
      }),
      idea(s, {
        title: "Alive in motion",
        meaning: "Movement says what happened, and where things went.",
        wrong:
          "Every screen had a show of its own. Live tiles moved all the time so that they would be looked at, and things faded in and out.",
        here: "A change of view is one movement, the same everywhere, and which way it goes comes from the history. A thing moves only when it changes place, and nothing fades. Hold Shift down to see a movement slowly; with reduced motion there is none.",
        rules: "6. The app is one canvas. 8. Things move. Nothing fades."
      }),
      idea(s, {
        title: "Content, not chrome",
        meaning:
          "What a person came for comes first. The parts of the interface that are not content, the chrome, are kept to what is needed.",
        wrong:
          "In taking the chrome away, it took away the signs of what can be pressed. Commands were behind “…”, the charms were behind the corners and the edges of the screen, and words that could be pressed looked like any other words.",
        here: "Less chrome, but never less of what says that a thing can be pressed. A control is a solid block, one step from its ground. What can be done to a thing is part of its surface. Nothing is behind a hover, a long press, a corner or a swipe. The navigator is the one piece of chrome that stays in the window.",
        rules: "5. Around the component, not the screen. 6. The app is one canvas."
      }),
      idea(s, {
        title: "Authentically digital",
        meaning: "A screen is not paper, leather or glass, and does not act as if it were.",
        wrong:
          "It went so flat that it lost depth and contrast together. Its colours were picked by eye, and an accent used as text was often too light to read.",
        here: "Digital means worked out and checked. Every colour comes from a hue by an algorithm, and can be read at 4.5 to 1, in light and in dark. There is no depth to act out: nothing is seen at an angle and nothing casts a shade. What is in front of the page is told apart by a veil of the page's own ground, flat, at half strength.",
        rules: "3. Colour is flat, and means something. 4. No ornament."
      }),
      s.text(
        "body",
        "One thing copies a real object, on purpose: the ",
        s.link({ href: doc("flap") }, "flap"),
        " readout. It is the split-flap board of a station or an airport, and it is the bridge between the things people know from life and the digital system. Nothing else copies a real object."
      ),
      part(
        s,
        "Across all five",
        s.text(
          "body",
          "Metro was made for phones of a few fixed sizes, and for a finger. Its rules were advice, and an app kept them or did not. Standard is made for a window of any size, and a finger, a mouse and a keyboard get the same states from it. Its rules are kept by the types and the tests: a page made with s cannot break them."
        )
      ),
      s.rule({}),
      s.text(
        "lead",
        "The eight rules that carry out the five ideas. The first four are the Swiss style; the last four are what an interface adds to a poster."
      ),
      part(
        s,
        "1. Everything sits on the grid",
        s.text(
          "body",
          "A page has twelve columns. Content takes a whole number of them and starts on one of them. A grid nested in a column continues the columns above it, so alignment holds at any depth of nesting. Nothing is positioned freely, and nothing is centred."
        )
      ),
      part(
        s,
        "2. One typeface, two weights, a fixed scale",
        s.text(
          "body",
          "The app chooses the typeface; a neo-grotesque is what the language was designed for. Hierarchy comes from size, weight and position, in that order. There are seven steps of size and no others. Text is set flush left and ragged right, because that is how it is read."
        )
      ),
      part(
        s,
        "3. Colour is flat, and means something",
        s.text(
          "body",
          "An app has one theme, and the theme has one colour: the accent. It is everywhere, faintly, in the paper, the ink and every surface, and fully in what is active, so the app is one thing wherever you are in it. A palette of eight is there for marks that tell things of one kind apart, such as a tag or a series of a chart. What Standard asks is that colour be flat, and be there to tell things apart or to say what is active. A colour that only decorates is noise."
        )
      ),
      part(
        s,
        "4. No ornament",
        s.text(
          "body",
          "No shadows, no rounded corners, no textures. If a thing needs separating, a rule or a ground does it. Type is the picture: where a page needs force, it gets it from the size and the weight of its letters."
        )
      ),
      part(
        s,
        "5. Around the component, not the screen",
        s.text(
          "body",
          "Design languages that start from the screen — panoramas, hubs, walls of tiles, bars pinned to its edges — fill the space well and then leave a person to work out what in it can be touched. Standard starts from the other end. Each component is one thing a person does: press, choose, switch, follow, dismiss. It looks and behaves the same wherever the grid puts it, and it has the same four states under a mouse, a finger and a keyboard."
        )
      ),
      part(
        s,
        "6. The app is one canvas",
        s.text(
          "body",
          "The app is one canvas, and the screen is a window onto it. One thing stays where it is in the window: the navigator, which says where you are and has the places of the app, each one press away. Only when one thing is given the whole window does it step aside, and the way out stays in view. A change of view is one movement, always the same: the window moves on across the canvas, so the new view comes in at one side as the one you leave goes out at the other, and when you go back it moves the other way. Nothing turns, and nothing is seen at an angle. What opens comes in from the edge of the window, in front of the page. The page stays where it is, under a veil of half its own ground: paler in the light scheme, darker in the dark scheme. So what is in front is what stands out."
        ),
        s.text("body", s.link({ href: doc("canvas") }, "Canvas"), " sets out what follows from this.")
      ),
      part(
        s,
        "7. Nobody gets lost",
        s.text(
          "body",
          "A few steps into an interface that hides its structure, a person no longer knows where they are or how they got there. At any moment a page says three things, and says them plainly."
        ),
        points(s, [
          "Where you are: in the navigator, your place is a block of the accent. A page the navigator names starts with what is on it, and does not say its name again; a page under it has its own name, in the largest type on it.",
          "Where you can go: every place of the app is in the navigator, one press away, and the pages under the place you are at are at the top of the page, or down its side. The page before and the page after are at its foot, by name.",
          "Where you came from: it went off the way you saw it go. Going back moves the window the other way."
        ]),
        s.text("body", s.link({ href: doc("wayfinding") }, "Wayfinding"), " sets these out in full.")
      ),
      part(
        s,
        "8. Things move. Nothing fades.",
        s.text(
          "body",
          "A fade is a thing disappearing in one place and appearing in another, with nothing said about how. Standard does not use one anywhere. A state changes at once; a thing that changes place moves there, whole, and the eye can follow it. The veil behind a dialog is there at once and gone at once. Nothing moves just to be looked at. For anyone who asks for reduced motion, there is no motion at all."
        ),
        s.text("body", s.link({ href: doc("motion") }, "Motion"), " lists every motion and its reason.")
      ),
      part(
        s,
        "What Standard takes from public transport, and what it leaves",
        s.text(
          "body",
          "The signage of a transport network is the best-tested interface there is: read by anyone, in a hurry, from a distance, the first time. Standard takes how it works, not how it looks."
        ),
        points(s, [
          "Taken: one thing said per sign, in words, at a size that can be read at a glance.",
          "Taken: direction is said by position and by an arrow, never by a picture of something.",
          "Taken: colour tells things of one kind apart, and is never the only thing that does.",
          "Taken: at every point you can tell where you are and what comes next, without having to remember.",
          "Left: lines, stations and network maps. An app is not a network and its views are not stops. Its places are in one order, and the window moves between them."
        ])
      )
    ]
  },
  {
    slug: "installation",
    group: "Introduction",
    title: "Installation",
    summary: "One package, one stylesheet, a typeface you choose, and no build step of your own.",
    body: (s) => [
      part(
        s,
        "Add the package",
        s.text("body", "Standard needs Effect 4.2.1 or a later release of Effect 4."),
        s.listing({ label: "Install" }, "pnpm add @nmnmcc/standard effect")
      ),
      part(
        s,
        "Load the stylesheet",
        s.text("body", "It is one ordinary CSS file, for the language and the components alike."),
        s.listing({ label: "Stylesheet" }, `import "@nmnmcc/standard/standard.css"`)
      ),
      part(
        s,
        "Choose a typeface",
        s.text(
          "body",
          "Standard leaves the typeface to you. Load one, a neo-grotesque if possible, and name it. Without this the page is set in the one the system has."
        ),
        s.listing(
          { label: "Typeface" },
          `:root {\n  --s-font: "Geist Variable";\n  --s-font-mono: "Geist Mono Variable"; /* optional: for code */\n}`
        )
      ),
      part(
        s,
        "Write a component",
        s.text(
          "body",
          "The logic is plain Effect UI: Schemas, ",
          s.code("init"),
          " and ",
          s.code("update"),
          ". The view is not. In place of ",
          s.code("h"),
          " it gets ",
          s.code("s"),
          ", which has no class and no style to reach for."
        ),
        s.listing(
          { label: "A component" },
          `import { Ui } from "@nmnmcc/standard"
import { Schema } from "effect"
import { Component } from "effect/ui"

const Logic = Component.define({
  name: "Unread",
  model: Schema.Boolean,
  message: Schema.Literal("Switched")
}).logic({ init: () => false, update: ($) => !$.model })

export const Unread = Ui.component(Logic, (s, on) =>
  s.page({},
    s.section({ as: "main" },
      s.grid({},
        s.col({ span: 6 },
          s.text("title", "Inbox"),
          s.toggle({ label: "Unread only", on, onChange: () => "Switched" })
        )
      )
    )
  )
)`
        )
      ),
      part(
        s,
        "Mount it",
        s.listing({ label: "Mount" }, `BrowserHost.mount(Unread, {}, document.getElementById("app"))`),
        s.text(
          "body",
          "From here on it is an ordinary Effect UI component: it can be placed in another, rendered on a server, and tested without a browser."
        )
      ),
      part(
        s,
        "Browsers",
        s.text(
          "body",
          "Standard works in these browsers, and in every later version of them. In each, a page does all it does in the newest version of the same browser, and moves in the same way."
        ),
        s.table({ columns: [{ title: "Browser" }, { title: "From version", numeric: true }], rows: oldest }),
        s.text(
          "body",
          "A few finishing touches came to these browsers later. Without one, nothing stops working and nothing is out of place. Something that is not in the newest version of a browser either is not on this list: there, every version is the same."
        ),
        s.table({
          columns: [{ title: "Not in" }, { title: "What is seen in place of it" }],
          rows: touches.map((touch) => [touch.in, touch.seen])
        })
      )
    ]
  },
  {
    slug: "canvas",
    group: "Foundations",
    title: "Canvas",
    summary:
      "The app is one canvas, and the screen is a window onto it. The navigator stays; everything else moves across.",
    body: (s) => [
      s.text(
        "body",
        "Everything else in Standard follows from where it starts. It does not start with a screen to fill. It starts with one canvas, a window of any size onto it, and one thing that stays in that window: the navigator. A change of view moves the window across the canvas, and going back moves it the other way."
      ),
      part(
        s,
        "What follows from it",
        points(s, [
          "One thing stays in the window: the navigator, at one edge of it. Everything else is on the page, and scrolls and moves with it. There is no second bar along another edge.",
          "One thing can be given the whole window: a picture, a map, a chart. It moves and grows from its place on the page to the edges of the window, over the navigator too, and goes back the same way. Its way out never hides.",
          "A view that moves, moves across the window, and that is all it does. On, and the new view comes in from the side where a line ends, as the old one goes out at the side where it starts; back, and they move the other way. The two are side by side all the way, and they go under the navigator, which stays. Nothing turns, nothing is at an angle, and nothing fades.",
          "Which way is said by where the two views are. From one place of the navigator to another, the view does not move at all: the new one is there at once. Between two pages under one place, it moves by their order there. Anywhere else, it moves by the history: on when it goes on, back when it goes back.",
          "What opens comes in front of the page: a dialog. It moves in from the edge of the window, and out the same way. A menu and a popover are small, and belong to their button.",
          "The page behind a dialog stays where it is. A veil of half the page's own ground is over it, and over everything else in the window: so the page is paler in the light scheme and darker in the dark scheme, and the dialog is what stands out. The veil is there at once, and gone at once.",
          "The navigator is a surface with a block of colour on it, not a list behind a line: the places of the app, at the side, along the top, or along the bottom. Every place is one press away. A place may have pages under it; the navigator puts those at the top of the page, or in a column down its side, and they are one press away too.",
          "The way back is the way you came: closing moves a dialog back out, and going back a page moves the window the other way.",
          "From one place of the navigator to another, the view does not move: the new one is there at once. Between two pages under one place, it moves by their order there: on to a later one, back to an earlier one, the way the row of pages moves. Anywhere else it moves by the history.",
          "Components do not know where the window is. Each is the same wherever the grid puts it."
        ])
      ),
      example(
        s,
        "A view moves",
        `// in the Model: the entry of the history the page is at
at: Schema.Number

// the router says the entry with every address
Navigated: { route: AppRoute, at: Schema.Number }

// in update: three rules, by where the two views are
Navigated: ($, { route, at }) =>
  $.evolve({ route, at }).viewTransition(
    placeOf(route) !== placeOf($.model.route)
      ? []                                              // another place of the navigator: at once
      : orderOf(route) !== orderOf($.model.route)
        ? Standard.travel(orderOf($.model.route), orderOf(route)) // two pages under one place: by their order
        : Standard.travel($.model.at, at)               // anywhere else: by the history
  )

// in the view: nothing to mark. What is in the window moves, and the navigator stays
s.page({},
  s.navigator({ label: "Contents", home, links },
    s.section({ as: "main" }, …)
  )
)`,
        s.text(
          "body",
          "Press the page before or after this one, at the foot of the page. It comes in at the side as this one goes out, by its order among the pages. Then choose another place in the navigator: it is there at once. The navigator stays where it is."
        )
      ),
      part(
        s,
        "Why not screens",
        s.text(
          "body",
          "An interface built as a set of screens has no space between them. Each one replaces the last inside a frame that stays, and layers pile up on top of it. After a few steps there is nothing to say where you are or how you got there. A canvas has an order: what you went on to is to one side of where you were, and where you were is still at the other. So there is always a way back, and it is the way you came."
        )
      )
    ]
  },
  {
    slug: "layout",
    group: "Foundations",
    title: "Layout",
    summary: "A page, its regions, and the twelve columns everything sits on.",
    body: (s) => [
      example(
        s,
        "Columns",
        `s.grid({},
  s.col({ span: 4 }, …),
  s.col({ span: 8 },
    // A grid in a column continues the twelve above it.
    s.grid({}, s.col({ span: 4 }, …), s.col({ span: 4 }, …))
  )
)`,
        s.grid(
          { gap: 2 },
          s.col({ span: 4 }, s.card({ tone: "ink" }, s.text("label", "span 4"))),
          s.col(
            { span: 8 },
            s.grid(
              { gap: 2 },
              s.col({ span: 4 }, s.card({ tone: "accent" }, s.text("label", "span 4"))),
              s.col({ span: 4 }, s.card({ tone: "accent" }, s.text("label", "span 4")))
            ),
            s.card({ tone: "ink" }, s.text("label", "span 8"))
          )
        )
      ),
      part(
        s,
        "The builders",
        s.table({
          columns: [{ title: "Builder" }, { title: "What it is" }],
          rows: [
            [
              "s.page({ scheme? })",
              "The root. It sets the type and the ground, and its width is what makes columns collapse."
            ],
            [
              "s.section({ as?, tone?, pad?, gap?, label?, select? })",
              "A full-width region with its own ground. Its children stack. With select, its text can be selected and copied: nothing on a page can be, unless a region says so."
            ],
            ["s.grid({ gap?, align? })", "The twelve columns."],
            [
              "s.col({ span, start?, gap?, align?, only?, sticky?, fill? })",
              "A run of columns. Its children stack. With fill, its first child takes the height left over in the row, so cards side by side are the same height."
            ],
            ["s.stack({ gap?, only?, select? })", "Children one under the other."],
            ["s.row({ gap?, align? })", "Children side by side from the left, wrapping when the line is full."],
            ["s.rule({ weight?, accent? })", "A horizontal line."]
          ]
        })
      ),
      part(
        s,
        "Narrow pages",
        s.text(
          "body",
          "Under 48rem of page width every column takes the full width, in source order. It is the page that is measured, not the viewport, so a page placed in a narrow pane collapses in the same way. ",
          s.code('only: "wide"'),
          " and ",
          s.code('only: "narrow"'),
          " show a column in one state only, for the few things that only make sense at one width."
        ),
        s.text(
          "body",
          "Distances are steps of a scale in half-baselines: 0, 1, 2, 3, 4, 6, 8, 12, 16, 24. There is no 5."
        )
      )
    ]
  },
  {
    slug: "typography",
    group: "Foundations",
    title: "Typography",
    summary: "One family in two weights, on a scale of seven steps. You choose the family.",
    body: (s) => [
      example(
        s,
        "The scale",
        `s.text("title", "Title")\ns.text("heading", "Heading")\ns.text("lead", "Lead: the sentence that says what the page is for.")\ns.text("body", "Body, with a ", s.em("strong", "strong"), " run.")\ns.text("caption", "Caption: a note under a thing.")\ns.text("label", "Label")`,
        s.text("title", "Title"),
        s.text("heading", "Heading"),
        s.text("lead", "Lead: the sentence that says what the page is for."),
        s.text(
          "body",
          "Body, with ",
          s.em("strong", "strong"),
          ", ",
          s.em("muted", "muted"),
          " and ",
          s.em("accent", "accent"),
          " runs, a ",
          s.link({ href: doc("typography"), current: true }, "link"),
          " and some ",
          s.code("code"),
          "."
        ),
        s.text("caption", "Caption: a note under a thing."),
        s.text("label", "Label")
      ),
      part(
        s,
        "The typeface",
        s.text(
          "body",
          "Standard does not come with a typeface, and does not require one: there are too many good ones. An app names its typeface in ",
          s.code("--s-font"),
          ", and one for code in ",
          s.code("--s-font-mono"),
          " if it wants one. With none named, the page is set in the neo-grotesque the system has."
        ),
        s.listing(
          { label: "Choosing a typeface" },
          `:root {\n  --s-font: "Geist Variable";\n  --s-font-mono: "Geist Mono Variable"; /* optional: for code */\n}`
        ),
        points(s, [
          "A neo-grotesque is recommended: Helvetica, Univers, Akzidenz-Grotesk and their descendants. Plain and even, with no quirks of its own, it is what the scale, the weights and the pictograms were designed to go with.",
          "Choose one family and keep to it. A second one for headings is ornament.",
          "A family with a regular and a bold is best. One that comes in a single weight still works: the bold is then drawn by the browser.",
          "This site is set in Geist, with Geist Mono for code, as variable fonts: one file holds every weight, and both the regular and the bold are drawn by its designers."
        ])
      ),
      part(
        s,
        "Rules",
        points(s, [
          "Display, title and heading are bold. Everything else is regular, with bold for emphasis.",
          "Text is flush left, and is never justified or centred. Lines of body text stop at 68 characters.",
          "Headings balance their lines; body text avoids a short last line.",
          "A link is in the accent and bold. It is not underlined. One that leaves the site ends in a pictogram that says so, and the one to the current page is a block of the accent."
        ])
      ),
      example(
        s,
        "Lists, facts and tables",
        `s.list({ marker: "number" }, "Grid", "Type", "Colour")\ns.facts({ beside: true }, { name: "Office", value: "Basel" }, { name: "Opened", value: "1958" })\ns.table({ columns: [{ title: "Office" }, { title: "People", numeric: true }], rows: [["Basel", "4"]] })`,
        s.list({ marker: "number" }, "Grid", "Type", "Colour"),
        s.facts({ beside: true }, { name: "Office", value: "Basel" }, { name: "Opened", value: "1958" }),
        s.table({
          columns: [{ title: "Office" }, { title: "People", numeric: true }],
          rows: [
            ["Basel", "4"],
            ["Bern", "6"],
            ["Zürich", "8"]
          ]
        })
      ),
      example(
        s,
        "A picture",
        `s.image({\n  src: "/grid-600.png",\n  alt: "Twelve columns",\n  ratio: "3/2",\n  caption: "The grid",\n  srcset: [\n    { src: "/grid-600.png", width: 600 },\n    { src: "/grid-1200.png", width: 1200 }\n  ],\n  sizes: "(min-width: 48rem) 50vw, 100vw"\n})`,
        s.image({
          src: gridPicture(600),
          alt: "Twelve columns, every other one in red",
          ratio: "3/2",
          caption: "The grid",
          srcset: [
            { src: gridPicture(600), width: 600 },
            { src: gridPicture(1200), width: 1200 }
          ],
          sizes: "(min-width: 48rem) 50vw, 100vw"
        }),
        s.text(
          "caption",
          "A picture is cropped to a ratio, and loaded only when it comes near the window. Give the same picture at other widths in srcset, and the browser loads the smallest that fills its place on that screen. Say how wide it is on the page in sizes; where the browser can see that for itself, it does."
        )
      ),
      example(
        s,
        "Code",
        `s.listing({ label: "Install" }, "pnpm add @nmnmcc/standard")`,
        s.listing({ label: "Install" }, "pnpm add @nmnmcc/standard")
      ),
      example(
        s,
        "A quotation",
        `s.quote({ by: "Josef Müller-Brockmann", from: "Grid Systems in Graphic Design" }, "The grid system is an aid, not a guarantee.")`,
        s.quote(
          { by: "Josef Müller-Brockmann", from: "Grid Systems in Graphic Design" },
          "The grid system is an aid, not a guarantee."
        ),
        s.text(
          "caption",
          "Somebody else's words are on a surface of their own, in the size of a lead. Who said it is a label under them, and where is optional."
        )
      )
    ]
  },
  {
    slug: "colour",
    group: "Foundations",
    title: "Colour",
    summary:
      "Black, white, the one colour of the app's theme, and a palette of eight flat colours for marks, all worked out so that each is vivid and whatever is set on it or in it can be read.",
    body: (s, d) => [
      example(
        s,
        "The theme",
        `// The root component of the app\nStandard.component(Logic, view, {\n  head: () => [Standard.theme("#0a7cff")]\n})`,
        s.text(
          "body",
          "An app has one theme, and the theme has one colour: the accent. Every page, every region and every place of the navigator is in it; none has a colour of its own. With no theme it is the red. Give any colour, as a hex code, and the rest of the theme is worked out from it: how light the block of it is, what is written on it, muted text on it, and the colour as text on paper and on ink. Only its hue and how much chroma it has are taken, so all of it can be read. Give one here, and this site is in it until you clear it."
        ),
        s.field({
          name: "theme",
          label: "The colour of the theme",
          value: d.text("theme"),
          onInput: d.setText("theme"),
          hint: "A hex code, such as #0a7cff",
          error:
            d.text("theme") === "" || Option.isSome(Schema.decodeUnknownOption(Standard.Hex)(d.text("theme")))
              ? null
              : "Write it as # and six digits, such as #0a7cff"
        }),
        // Some to try with one press, and the way back to the red.
        s.row(
          { gap: 2 },
          ...(
            [
              ["Blue", "#0a7cff"],
              ["Green", "#0a8f4e"],
              ["Purple", "#7a3cff"],
              ["Coffee", "#a0522d"]
            ] as const
          ).map(([name, code]) => s.button({ kind: "secondary", onClick: d.setText("theme")(code) }, name)),
          s.button({ kind: "secondary", onClick: d.setText("theme")("") }, "The red again")
        ),
        s.text(
          "caption",
          "The whole site is in the colour you give, until you take it away: the navigator, the paper and the ink, every surface, and this page."
        ),
        s.grid(
          { gap: 2 },
          s.col(
            { span: 6 },
            s.card({ tone: "accent" }, s.text("label", "accent"), s.text("body", "The colour as ground."))
          ),
          s.col(
            { span: 6 },
            s.card({}, s.text("label", "as text"), s.text("body", "The colour as ", s.em("accent", "text"), "."))
          )
        )
      ),
      example(
        s,
        "The palette",
        `s.card({ colour: "green" }, …)     // one thing of a kind\ns.bullet({ colour: "green" }, "4")`,
        s.text(
          "body",
          "The eight colours of the palette are not part of the theme, and no region takes one. They are for marks that tell things of one kind apart: a tag, a bullet, a card, a tile, a series of a chart."
        ),
        s.grid(
          { gap: 2 },
          ...(["red", "orange", "yellow", "green", "teal", "blue", "purple", "grey"] as const).map((colour) =>
            s.col({ span: 3 }, s.card({ colour: colour }, s.text("label", colour)))
          )
        ),
        s.text(
          "body",
          ...(["red", "orange", "yellow", "green", "teal", "blue", "purple", "grey"] as const).flatMap(
            (colour, index) => [s.bullet({ colour: colour }, String(index + 1)), " "]
          )
        )
      ),
      example(
        s,
        "Light and dark",
        `s.page({ scheme: "auto" }, …) // or "light", or "dark"`,
        s.text(
          "body",
          "A page is light or dark, all of it. In the light scheme it is ink on paper. In the dark scheme, ink and paper swap places, and every ground, surface and text set in them follows: nothing dark is left in the light scheme, and nothing light in the dark, except the text. With no scheme set, a page follows the reader's system."
        ),
        s.choice({
          name: "scheme",
          label: "This site",
          value: d.text("scheme", "auto"),
          onChange: d.setText("scheme"),
          items: [
            { value: "auto", label: "Same as system" },
            { value: "light", label: "Light" },
            { value: "dark", label: "Dark" }
          ]
        })
      ),
      part(
        s,
        "Light and dark, by rule",
        points(s, [
          "Paper is what a page is printed on and ink what it is printed in. They are the same two neutral tones in both schemes, the other way round.",
          "A surface, such as a card, a notice, a dialog or the navigator's bar, is its ground taken one step towards its text. So it is light in the light scheme and dark in the dark.",
          "The colours of the palette are the same in both: a block of red is that red, and has that white on it. What changes is the colour as text, which is the one that can be read on the ground it is on.",
          "A ground of ink is the scheme turned round, for one region. It is there if you ask for it, and nothing uses it unasked."
        ])
      ),
      part(
        s,
        "Grounds",
        s.text(
          "body",
          "A region is set on one of three grounds: ",
          s.code("paper"),
          ", ",
          s.code("ink"),
          " or ",
          s.code("accent"),
          ". Text, rules and the focus ring take the colour that can be read on the ground, so nothing has to be recoloured by hand."
        ),
        s.grid(
          { gap: 2 },
          s.col({ span: 4 }, s.card({ tone: "paper" }, s.text("label", "paper"), s.text("body", "Ink on paper."))),
          s.col({ span: 4 }, s.card({ tone: "ink" }, s.text("label", "ink"), s.text("body", "Paper on ink."))),
          s.col(
            { span: 4 },
            s.card({ tone: "accent" }, s.text("label", "accent"), s.text("body", "The colour as ground."))
          )
        )
      ),
      part(
        s,
        "How the colours are made",
        s.text(
          "body",
          "No colour in the palette was picked by eye. Each is worked out from a hue, in OKLCH, where lightness, chroma and hue can each be changed without changing the others. Legibility is measured by the WCAG contrast ratio: 4.5 to 1, the ratio required for body text. The algorithm is the ",
          s.code("Palette"),
          " module, and the tests check its guarantees for every hue, one degree apart."
        ),
        s.list(
          { marker: "number" },
          s.text(
            "body",
            s.em("strong", "The block."),
            " At every lightness, take the most chroma a screen can show for the hue, up to a limit past which a colour glares. Of those, find the most vivid that paper can be read on, and the most vivid that ink can be read on. The more vivid of the two is the block, and whichever can be read on it is what it carries; where they are equally vivid, it carries paper. So yellow, which is only itself when light, is light and carries ink, and blue, which is itself when deep, is deep and carries paper."
          ),
          s.text(
            "body",
            s.em("strong", "The colour as text."),
            " A block's colour is often no colour to write in: yellow on paper cannot be read. So each hue has two more colours, the most vivid of the hue that can be read on paper, and on ink. A link, an emphasised word and the focus ring take these, depending on the ground they are on."
          ),
          s.text(
            "body",
            s.em("strong", "What matters less."),
            " Muted text is the text's colour taken towards its ground until just before it can no longer be read. Where the text is already at the least contrast, as paper on a red block is, nothing is taken off."
          )
        ),
        s.text(
          "body",
          s.em("strong", "The theme."),
          " ",
          s.code("Palette.like"),
          " takes the hue of any colour and its chroma, up to the same limit, and makes the colours of the theme the same way. A colour with little chroma gives a quiet theme, and a grey gives the greys. ",
          s.code("Standard.theme"),
          " puts what it makes in a stylesheet in the head of the document, not in a style on an element, so it works under a Content Security Policy that allows no inline style: ",
          s.code("effect/ui"),
          " gives the stylesheet the page's nonce. On a page with such a policy and no nonce, the page gives the same text to the document as a stylesheet made by script, which the policy allows."
        ),
        s.table({
          columns: [{ title: "Guarantee, for every hue" }, { title: "Held to" }],
          rows: [
            ["A block is vivid", "Chroma of at least 0.14, and all its lightness allows"],
            ["What is set on a block can be read", "4.5 to 1 or more"],
            [
              "The colour as text can be read on paper and on ink",
              "4.5 to 1 or more, also on a tinted surface such as a card"
            ],
            ["Muted text can be read on every ground", "4.5 to 1 or more"]
          ]
        }),
        s.listing(
          { label: "The algorithm" },
          `import { Palette } from "@nmnmcc/standard"\n\nconst orange = Palette.swatch(55)\nPalette.hex(orange.fill)                 // "#fe8400", the block\nPalette.contrast(orange.on, orange.fill)  // at least 4.5\nPalette.hex(orange.onWhite)              // "#954b00", orange as text on paper\n\nconst given = Palette.oklch("#0a7cff")  // any colour; undefined if it is not a hex code\nconst ours = given && Palette.like(given)`
        )
      ),
      part(
        s,
        "Rules",
        points(s, [
          "Colour is flat. There is no transparency for effect.",
          "Colour tells things apart or says what is active. It is never the only sign: a thing told apart by colour also has a name, and a state also has a word.",
          "The yellow and black of a caution notice are fixed, whatever the page's colour."
        ])
      )
    ]
  },
  {
    slug: "icons",
    group: "Foundations",
    title: "Icons",
    summary:
      "Pictograms from Material Symbols, in its sharp, filled, bold style: the one that goes well with a bold grotesque.",
    body: (s, d) => [
      example(
        s,
        "A pictogram is a glyph",
        `s.text("body", s.icon("schedule"), " Leaves in 4 minutes")\ns.button({ icon: "download", onClick }, "Download the report")\ns.icon("lock", "Locked") // on its own: the label is what a screen reader reads out`,
        s.text("lead", s.icon("schedule"), " Leaves in 4 minutes"),
        s.row(
          { gap: 2 },
          s.button({ icon: "download", onClick: d.toast("Downloading") }, "Download the report"),
          s.button({ kind: "secondary", icon: "share", onClick: d.toast("Shared") }, "Share")
        ),
        s.text(
          "body",
          "Order 4128 ",
          s.tag({ colour: "red", icon: "warning" }, "Late"),
          "  Folder ",
          s.icon("lock", "Locked")
        )
      ),
      part(
        s,
        "Rules",
        points(s, [
          "A pictogram goes beside a word, not in place of one. The word carries the meaning; the pictogram lets the eye find it sooner.",
          "It is set in the line like a letter: as high as the text, in the text's colour, one flat shape. It has no colour, size or weight of its own to choose.",
          "Within one list, every item has a pictogram or none has. The names then start on the same line.",
          "On its own, as on the button that folds the navigator, it is given a label, and the label is what a screen reader reads out.",
          "Direction is not a pictogram: it is said by the arrow, which can point eight ways."
        ])
      ),
      part(
        s,
        "Where they already are",
        s.text(
          "body",
          "A notice starts with one that says how serious it is. The buttons that close a dialog and a notice have a cross before their word. A link that leaves the site ends in one. The link home in a navigator is a house. Buttons, tiles, tags, menu items, tabs, and the groups and places of a navigator take one when given an ",
          s.code("icon"),
          "."
        )
      ),
      part(
        s,
        "The set",
        s.text(
          "body",
          "A small selection, under the family's own names. The set is a token like any other: a name that is not in it does not compile. One that is missing is added in ",
          s.code("src/standard/icon"),
          "."
        ),
        s.grid(
          { gap: 2 },
          ...Standard.Icon.literals.map((name) => s.col({ span: 3 }, s.text("body", s.icon(name), " ", s.code(name))))
        )
      )
    ]
  },
  {
    slug: "wayfinding",
    group: "Foundations",
    title: "Wayfinding",
    summary: "A person always knows where they came from, where they are, and where they can go.",
    body: (s) => [
      s.text("body", "Three questions, at every moment. A page answers them itself, with as little as will do."),
      part(
        s,
        "Where am I?",
        s.text(
          "body",
          "In the ",
          s.link({ href: doc("navigator") }, "navigator"),
          " your place is a block of the accent. A page the navigator names does not say its name again: it starts with what is on it. A page under it, such as this one, has its own name, the largest thing on it. A task with ordered steps shows its position as a ",
          s.link({ href: doc("route") }, "route"),
          ": the steps done, the step you are on, the steps still to come."
        ),
        s.card(
          {},
          s.route({
            label: "Order",
            axis: "horizontal",
            at: 1,
            stops: [
              { name: "Basket" },
              { name: "Address", note: "You are here" },
              { name: "Payment" },
              { name: "Done" }
            ]
          })
        )
      ),
      part(
        s,
        "Where can I go?",
        s.text(
          "body",
          "The ",
          s.link({ href: doc("pager") }, "pager"),
          " at the foot names the page before and the page after: not just “next”, but what is next. Every place of the app is in the navigator, one press away, and the pages under a place are at the top of its pages or down their side, or listed on it."
        ),
        s.card(
          {},
          s.pager({
            label: "Example pager",
            previous: { label: "Previous", title: "Colour", href: doc("colour") },
            next: { label: "Next", title: "Motion", href: doc("motion") }
          })
        )
      ),
      part(
        s,
        "Where did I come from?",
        s.text(
          "body",
          "The page you left went off one way, and you saw it go. Going back moves the window the other way and it is there. Where places really are nested, a ",
          s.link({ href: doc("trail") }, "trail"),
          " gives the way down from the top."
        )
      ),
      part(
        s,
        "Rules",
        points(s, [
          "The navigator says where you are, among everywhere else there is. A page it names does not say it again; a page it does not name says its own name, in its largest type.",
          "What is current is a block of colour, the full size of its place. It is never a line under a word or beside one.",
          "The app has one colour, the accent of its theme, and what is current is in it: no place has a colour of its own.",
          "Every place is one press away. There is no button that goes back: the browser has one.",
          "Anything that comes in front of the page, a dialog, has a title, a way back that is always in the same place, and returns the focus to where it was.",
          "A link says where it goes before you follow it. One that leaves the site has a pictogram that says so.",
          "A change of page between two pages under one place moves the whole page across, by their order. From one place to another the page changes at once.",
          "Nothing is shown or changed on hover."
        ])
      )
    ]
  },
  {
    slug: "motion",
    group: "Foundations",
    title: "Motion",
    summary: "Things move, and nothing fades. Motion says where a thing came from and where it went.",
    body: (s, d) => [
      example(
        s,
        "A state changes at once",
        `s.tabs({ name: "view", label: "View", value, onChange, items })`,
        s.tabs({
          name: "motion-tabs",
          label: "View",
          value: d.text("motion-tabs", "inbox"),
          onChange: d.setText("motion-tabs"),
          items: [
            { value: "inbox", label: "Inbox" },
            { value: "sent", label: "Sent" },
            { value: "drafts", label: "Drafts" },
            { value: "settings", label: "Settings" }
          ]
        }),
        s.text(
          "caption",
          "What is selected is a block of colour the moment it is selected. One colour never blends into another, so a selection has no motion of its own: only a thing that changes place moves."
        )
      ),
      example(
        s,
        "A change of view moves across",
        `// in update: the history says whether the view moves in or out
Navigated: ($, { route, at }) =>
  $.evolve({ route, at }).viewTransition(Standard.travel($.model.at, at))`,
        s.text(
          "body",
          "Press a page at the foot of this one. It comes in at the side as this one goes out, as it is, wherever it was scrolled to. Go back, and they move the other way. The navigator stays where it is, and so does a toast. ",
          s.code("Standard.travel"),
          " says which way, from two numbers that say an order: the entries of the history, or the places two pages have under one place of the navigator. With no way given, the view changes at once: that is how this site goes from one place of the navigator to another."
        )
      ),
      example(
        s,
        "A dialog comes in from the edge",
        `s.dialog({ open, title: "Order 4127", close: { label: "Close", onPress } }, …)`,
        s.button({ onClick: d.setFlag("motion-dialog")(true) }, "Open a dialog"),
        s.dialog(
          {
            open: d.flag("motion-dialog"),
            title: "Order 4127",
            close: { label: "Close", onPress: d.setFlag("motion-dialog")(false) }
          },
          s.text(
            "body",
            "This is in front of the page. It moved in from the edge of the window, and the page stayed where it is, under a veil of half its own ground. Closing moves it back out. A menu slides down out of its button, a toast moves in from the edge of the window, a disclosure down from its heading."
          )
        )
      ),
      example(
        s,
        "One thing takes the window",
        `s.fullscreen({ open, label, enter, leave }, s.image({ src, alt }))`,
        s.fullscreen(
          {
            open: d.flag("motion-fullscreen"),
            label: "The grid",
            enter: { label: "Full screen", onPress: d.setFlag("motion-fullscreen")(true) },
            leave: { label: "Back to the page", onPress: d.setFlag("motion-fullscreen")(false) },
            ratio: "3/2"
          },
          s.image({ src: gridPicture(1200), alt: "Twelve columns, every other one in red" })
        ),
        s.text(
          "caption",
          "It is one thing changing place, so it moves: whole, from its place to the edges of the window, and back the same way. Nothing else moves for it."
        )
      ),
      example(
        s,
        "A value counts",
        `s.flap("C 12/31")`,
        s.text("title", s.flap(String(d.number("motion-flap", 12)).padStart(2, "0")), " min"),
        s.button(
          { kind: "secondary", onClick: d.setNumber("motion-flap")((d.number("motion-flap", 12) + 7) % 60) },
          "Seven minutes later"
        ),
        s.text(
          "caption",
          "The digits roll through every number between the old value and the new, like a split-flap departure board."
        )
      ),
      part(
        s,
        "The tokens",
        options(s, [
          ["--s-quick", "60ms", "A part of a control moving: a block along its track, a box filling."],
          ["--s-move", "140ms", "A thing changing place on the page: a toast, a menu, a disclosure."],
          [
            "--s-travel",
            "260ms",
            "The window itself: a change of view, a dialog coming in, one thing taking the window; and the block that marks where you are."
          ],
          ["--s-ease", "cubic-bezier(0.2, 0, 0, 1)", "Starts fast and settles slowly: a thing arriving."],
          [
            "--s-glide",
            "cubic-bezier(0.6, 0, 0.2, 1)",
            "Starts slowly and brakes at the end: a heavy thing set moving and brought to rest."
          ]
        ])
      ),
      part(
        s,
        "Rules",
        points(s, [
          "Hold Shift down, and every movement takes ten times as long, so that it can be looked at. A link of the app pressed with Shift down is followed in this window.",
          "Nothing fades, in or out, anywhere. A colour does not ease into another: a state changes at once. The veil behind a dialog is there at once, and gone at once.",
          "A motion has a from and a to. Without both, it is ornament, and is left out.",
          "In a change of view both views move, by as much and the same way: they are side by side all the way.",
          "Nothing turns and nothing is seen at an angle. The one thing that turns is a split flap, which is a real thing that turns.",
          "With the system's “reduce motion” setting on, every duration is zero and every change is instant."
        ])
      )
    ]
  },
  {
    slug: "input",
    group: "Foundations",
    title: "Input",
    summary: "One interaction model for a mouse, a finger and a keyboard.",
    body: (s, d) => [
      s.text(
        "body",
        "Every component is a control, or is made of controls, and a control has the same states whatever reaches it. Try them on this one with each kind of input you have."
      ),
      example(
        s,
        "A control",
        `s.toggle({ label: "Unread only", on, onChange })`,
        s.toggle({ label: "Unread only", on: d.flag("input-toggle"), onChange: d.setFlag("input-toggle") })
      ),
      part(
        s,
        "The states",
        s.table({
          columns: [{ title: "State" }, { title: "Mouse" }, { title: "Touch" }, { title: "Keyboard" }],
          rows: [
            ["Pressed", "Button down", "Finger down", "Space or Enter down"],
            ["Focused", "No ring", "No ring", "A ring, drawn inside the control"],
            ["Chosen", "The same under all three", "", ""],
            ["Disabled", "Muted, and does nothing", "The same", "The same"]
          ]
        }),
        s.text(
          "body",
          "A control has no hover state. A finger cannot hover, so a hover state is one that some people never see. A control changes when it is pressed, and at once."
        )
      ),
      part(
        s,
        "Rules",
        points(s, [
          "A target is at least 44px, and 48px under a coarse pointer, such as a finger.",
          "Keyboard behaviour is the browser's own wherever it has one: arrow keys in a group of radio buttons, Escape and the focus trap of a dialog, the picker of a select.",
          "A press responds at once: there is no wait for a second tap.",
          "What scrolls sideways snaps to fixed points, stays inside its own edges, and shows a scrollbar for a mouse with no sideways wheel.",
          "A dialog opens at the side under a mouse. It goes from the top of the window, over the top bar. On a narrow screen it comes down from there, and its actions are across the bottom, where a thumb is.",
          "Nothing is shown only on hover. What grows under a pointer can be pressed at its small size too, with a full target under a finger."
        ])
      )
    ]
  }
]

import type { Page } from "../model.ts"
import { part, points } from "../parts.ts"

export const reference: ReadonlyArray<Page> = [
  {
    slug: "guarantees",
    group: "Reference",
    title: "Guarantees",
    summary: "What a page built with Standard cannot do, and what holds it to that.",
    body: (s) => [
      s.text(
        "body",
        "Standard is strict on purpose: it fixes the floor so your mind is free for the real design of your product. A view gets ",
        s.code("s"),
        " in place of the usual ",
        s.code("h"),
        ", and ",
        s.code("s"),
        " has no class, no style and no attribute to reach for. Every visual choice is a token, and the stylesheet is the only place a token gets a value."
      ),
      part(
        s,
        "Checked by the compiler",
        points(s, [
          "A span is one of the twelve columns, a distance is a step of the scale, a colour is one of the palette: anything else does not compile.",
          "Text holds runs of text, not blocks. A message is one of the component's own.",
          "The stylesheets are typed CSS Modules: a token with no class in the stylesheet, or a misspelt class, does not compile.",
          "A node cannot be written by hand. Only a builder makes one.",
          "Neither library contains a cast, an any or a non-null assertion."
        ])
      ),
      part(
        s,
        "Checked by the tests",
        points(s, [
          "For every hue, one degree apart: a block of the colour is vivid, text on it reaches 4.5 to 1, and so does the colour as text on paper and on ink. The palette in the stylesheet is what the algorithm gives.",
          "No builder writes an inline style, or a class from outside the stylesheet.",
          "The stylesheet contains no shadow and no centred or justified text. The only curves are true circles: the roundel, the stop marker, and the circle of a pie or a radial.",
          "No rule in it responds to a pointer at rest: there is no hover style."
        ])
      ),
      part(
        s,
        "The door",
        s.text(
          "body",
          "Standard governs the frame, the layout, the text and the controls — not every domain instrument a product may need. ",
          s.code("s.child"),
          " places any Effect UI component cleanly on the grid, which is where a map, a drawing canvas or a custom instrument belongs. To build a reusable layer above the language, import ",
          s.code("@nmnmcc/standard/Extend"),
          " (the way the Ui module itself is built), which turns what ",
          s.code("h"),
          " builds into nodes. Whoever imports it is responsible for keeping the result true to the language; a page that does not import it cannot leave the system."
        )
      )
    ]
  },
  {
    slug: "not-provided",
    group: "Reference",
    title: "Not provided",
    summary: "What other libraries have and Standard does not, and what to use instead.",
    body: (s) => [
      s.text(
        "body",
        "Every omission here follows from the first principles: if a pattern hides structure, relies on hover, or adds ornament without meaning, Standard leaves it out and gives a direct way instead."
      ),
      s.table({
        columns: [{ title: "Elsewhere" }, { title: "Here" }, { title: "Why" }],
        rows: [
          [
            "Tooltip, hover card, hover states",
            "The readout of a chart, a popover, or a hint under a field",
            "A finger cannot hover. Nothing is shown only to a resting pointer, and no control changes under one. A chart says the values at the point chosen in its readout, in one place, the same for every kind of input."
          ],
          [
            "Combobox, command palette",
            "Field with suggestions",
            "The browser's own list has the right keyboard and touch behaviour on every platform."
          ],
          [
            "Date picker, calendar",
            "Field of type date",
            "The system's date picker is the one a person already knows."
          ],
          ["Select with a custom list", "Select", "The same reason: a wheel under a finger, a list under a mouse."],
          [
            "Context menu",
            "Menu",
            "A menu behind a button can be found. One behind a right click or a long press cannot."
          ],
          [
            "A bar along more than one edge",
            "Navigator",
            "One navigator holds every place you can go, at one edge: the side, the top or the bottom. A second along another edge would say the same thing twice."
          ],
          ["Resizable panes", "The grid", "The same reason."],
          [
            "Underlines, side bars, top stripes",
            "A block of colour",
            "What is selected, current or set apart is filled, edge to edge. A line beside a word is an ornament."
          ],
          ["Drawer, Sheet", "Dialog", "It is one: at the side when wide, from the top when narrow."],
          [
            "Donut, stacked radial bars, 3D charts",
            "Pie, radial, bars",
            "A hole, rings inside rings and depth make sizes harder to compare, and only look good. A pie is whole, a radial has one value, and depth is never drawn."
          ]
        ]
      }),
      part(
        s,
        "Not yet",
        points(s, [
          "Arrow-key movement inside a menu: for now Tab moves through its items.",
          "Swiping a dialog away. It closes with Escape, a press outside it, or its button.",
          "Toasts that dismiss themselves. The Model holds them, so a timer in update can remove one."
        ])
      )
    ]
  }
]

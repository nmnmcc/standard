import type { Standard } from "@nmnmcc/standard"
import { DateTime, Option, pipe, Schema } from "effect"
import { Shape } from "./pictures.ts"
import scale from "./posts/a-scale-of-seven.txt?raw"
import block from "./posts/colour-as-a-block.txt?raw"
import ragged from "./posts/flush-left-ragged-right.txt?raw"
import one from "./posts/one-typeface-is-enough.txt?raw"
import hand from "./posts/set-it-by-hand-once.txt?raw"
import signs from "./posts/signs-that-say-less.txt?raw"
import clock from "./posts/the-clock-that-waits.txt?raw"
import eight from "./posts/the-eight-point-habit.txt?raw"
import grid from "./posts/the-grid-is-not-a-cage.txt?raw"
import ratio from "./posts/what-a-contrast-ratio-says.txt?raw"
import space from "./posts/white-space-is-not-empty.txt?raw"

/** The day this demo takes for today. It has no clock of its own: the dates in it would grow old. */
export const today = "2026-12-06"

export const Topic = Schema.Literals(["type", "grids", "colour", "signs", "craft"])
export type Topic = typeof Topic.Type

export const topics: Record<
  Topic,
  { readonly label: string; readonly colour: Standard.Colour; readonly icon: Standard.Icon; readonly about: string }
> = {
  type: { label: "Type", colour: "blue", icon: "title", about: "Typefaces, sizes, and how a column of text is set." },
  grids: { label: "Grids", colour: "red", icon: "grid-view", about: "Columns, units, and the space between things." },
  colour: {
    label: "Colour",
    colour: "orange",
    icon: "palette",
    about: "Flat colour, contrast, and what a colour is allowed to mean."
  },
  signs: {
    label: "Signs",
    colour: "green",
    icon: "explore",
    about: "Wayfinding: stations, clocks, arrows, and what they teach an interface."
  },
  craft: { label: "Craft", colour: "purple", icon: "edit", about: "Habits of work, old and new." }
}

export interface Author {
  readonly id: string
  readonly name: string
  readonly role: string
  readonly about: string
  readonly city: string
}

export const authors: ReadonlyArray<Author> = [
  {
    id: "lena",
    name: "Lena Brunner",
    role: "Editor",
    city: "Basel",
    about:
      "Lena started Raster in 2021. She taught typography for nine years, and still sets every issue of the letter herself."
  },
  {
    id: "jonas",
    name: "Jonas Egli",
    role: "Writes about type and code",
    city: "Zürich",
    about: "Jonas builds design systems for a living, and counts the font sizes in every stylesheet he opens."
  },
  {
    id: "mara",
    name: "Mara Vogt",
    role: "Writes about signs and colour",
    city: "Bern",
    about: "Mara designs wayfinding for stations and hospitals. She has missed trains while photographing the signs."
  }
]

/** The one who reads here, and writes: you. */
export const you = "you"

/** An article. The ones that come with the demo and the ones written in it have the same form. */
export const Post = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  summary: Schema.String,
  author: Schema.String,
  topic: Topic,
  /** The day it came out, as `2026-12-02`. */
  date: Schema.String,
  /** How many readers liked it before you came. */
  likes: Schema.Number,
  /** What stands for it in a list. */
  shape: Shape,
  /** Its text, with the marks `markup.ts` reads. */
  source: Schema.String
})
export type Post = typeof Post.Type

export const posts: ReadonlyArray<Post> = [
  {
    id: "the-grid-is-not-a-cage",
    title: "The grid is not a cage",
    summary: "A grid decides less than its critics think. It says where things may begin, and leaves the rest to you.",
    author: "lena",
    topic: "grids",
    date: "2026-12-02",
    likes: 48,
    shape: "grid",
    source: grid
  },
  {
    id: "one-typeface-is-enough",
    title: "One typeface is enough",
    summary: "Contrast comes from size, weight and space. One family has all three.",
    author: "jonas",
    topic: "type",
    date: "2026-11-24",
    likes: 61,
    shape: "letters",
    source: one
  },
  {
    id: "the-clock-that-waits",
    title: "The clock that waits",
    summary: "Why the second hand of a Swiss station clock stops at twelve, and what that teaches about signs.",
    author: "mara",
    topic: "signs",
    date: "2026-11-11",
    likes: 112,
    shape: "clock",
    source: clock
  },
  {
    id: "flush-left-ragged-right",
    title: "Flush left, ragged right",
    summary: "Of the four ways to set a column, one is right on a screen nearly every time.",
    author: "lena",
    topic: "type",
    date: "2026-10-29",
    likes: 37,
    shape: "letters",
    source: ragged
  },
  {
    id: "colour-as-a-block",
    title: "Colour as a block",
    summary: "A thin line of colour is a hint. A block of colour is a statement, and it can carry text.",
    author: "mara",
    topic: "colour",
    date: "2026-10-14",
    likes: 54,
    shape: "circles",
    source: block
  },
  {
    id: "a-scale-of-seven",
    title: "A scale of seven",
    summary: "Seven sizes of type are enough for a whole site, if each of them has a job.",
    author: "jonas",
    topic: "type",
    date: "2026-09-30",
    likes: 29,
    shape: "steps",
    source: scale
  },
  {
    id: "signs-that-say-less",
    title: "Signs that say less",
    summary: "In a station nobody reads. What works there works on a screen.",
    author: "mara",
    topic: "signs",
    date: "2026-09-08",
    likes: 44,
    shape: "arrow",
    source: signs
  },
  {
    id: "white-space-is-not-empty",
    title: "White space is not empty",
    summary: "The ground of a page is a material, and the cheapest way to show what belongs together.",
    author: "lena",
    topic: "grids",
    date: "2026-08-19",
    likes: 73,
    shape: "diagonal",
    source: space
  },
  {
    id: "what-a-contrast-ratio-says",
    title: "What a contrast ratio says",
    summary: "What the 4.5 is a ratio of, where the thresholds come from, and what the number leaves out.",
    author: "jonas",
    topic: "colour",
    date: "2026-07-03",
    likes: 86,
    shape: "stripes",
    source: ratio
  },
  {
    id: "set-it-by-hand-once",
    title: "Set it by hand, once",
    summary: "Six hours in a letterpress workshop, and what one paragraph of metal type teaches.",
    author: "lena",
    topic: "craft",
    date: "2025-11-20",
    likes: 95,
    shape: "grid",
    source: hand
  },
  {
    id: "the-eight-point-habit",
    title: "The eight-point habit",
    summary: "One unit for every distance on the page, and why the steps grow as they go.",
    author: "jonas",
    topic: "craft",
    date: "2025-06-05",
    likes: 33,
    shape: "steps",
    source: eight
  }
]

export const author = (id: string): Option.Option<Author> =>
  Option.fromNullishOr(authors.find((entry) => entry.id === id))
export const topic = (id: string): Option.Option<Topic> => Schema.decodeUnknownOption(Topic)(id)

const format = (date: string, options: Intl.DateTimeFormatOptions): string =>
  pipe(
    DateTime.make(date),
    Option.map((at) => DateTime.formatUtc(at, { locale: "en-GB", ...options })),
    Option.getOrElse(() => date)
  )

/** A date as it is written out: `2 December 2026`. */
export const day = (date: string): string => format(date, { day: "numeric", month: "long", year: "numeric" })

/** A date in a list: `2 Dec 2026`. */
export const short = (date: string): string => format(date, { day: "numeric", month: "short", year: "numeric" })

export const year = (date: string): string => date.slice(0, 4)

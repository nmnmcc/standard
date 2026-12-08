import { Standard } from "@nmnmcc/standard"
import { DateTime, Option, pipe, Schema } from "effect"
import type { Shape } from "./pictures.ts"

export const Deal = Schema.Literals(["buy", "rent"])
export type Deal = typeof Deal.Type

export const Kind = Schema.Literals(["Flat", "House", "Loft", "Studio"])
export type Kind = typeof Kind.Type

export const City = Schema.Literals(["Zürich", "Basel", "Bern", "Luzern"])
export type City = typeof City.Type

export const Feature = Schema.Literals(["Balcony", "Lift", "Parking", "Garden", "Pets welcome"])
export type Feature = typeof Feature.Type

export interface Stop {
  readonly line: string
  readonly colour: Standard.Colour
  readonly name: string
  readonly minutes: number
}

export interface Listing {
  readonly id: string
  readonly title: string
  readonly deal: Deal
  readonly kind: Kind
  readonly city: City
  readonly district: string
  readonly address: string
  /** In francs: the price to buy, or the rent for a month. */
  readonly price: number
  readonly rooms: number
  /** Living area, in square metres. */
  readonly area: number
  readonly floor: string
  readonly built: number
  readonly features: ReadonlyArray<Feature>
  readonly agent: string
  readonly colour: Standard.Colour
  readonly shape: Shape
  readonly about: string
  readonly stops: ReadonlyArray<Stop>
  readonly available: string
  /** The day it was listed, as `2026-12-06`. */
  readonly listed: string
}

export interface Agent {
  readonly id: string
  readonly name: string
  readonly role: string
  readonly city: City
  readonly phone: string
  readonly languages: ReadonlyArray<string>
}

export const Viewing = Schema.Struct({
  id: Schema.String,
  home: Schema.String,
  date: Schema.String,
  time: Schema.String,
  name: Schema.String,
  confirmed: Schema.Boolean
})
export type Viewing = typeof Viewing.Type

/** The day this demo takes place: it has no clock, so every screen is the same on every visit. */
export const today = "2026-12-06"

/** The times of day an agent shows a home. */
export const slots = ["09:00", "11:30", "14:00", "17:30"] as const

const figures = new Intl.NumberFormat("de-CH", { maximumFractionDigits: 0 })

/** A sum of francs: `CHF 1’250’000`. */
export const francs = (amount: number): string => `CHF ${figures.format(Math.round(amount))}`

/** What a home costs: its price, or its rent and for how long. */
export const price = (home: Listing): string =>
  home.deal === "rent" ? `${francs(home.price)} a month` : francs(home.price)

export const rooms = (count: number): string => `${count} ${count === 1 ? "room" : "rooms"}`

/** A day as it is read: `Mon 7 Dec 2026`. */
export const day = (date: string): string =>
  pipe(
    DateTime.make(date),
    Option.map((at) =>
      DateTime.formatUtc(at, { locale: "en-GB", weekday: "short", day: "numeric", month: "short", year: "numeric" })
    ),
    Option.getOrElse(() => date)
  )

/** Whole francs as typed: `120000` and `120’000` are both sums; anything else is not. */
export const parseFrancs = (typed: string): Option.Option<number> =>
  pipe(
    Schema.decodeUnknownOption(Schema.String.check(Schema.isPattern(/^\d{1,9}$/)))(
      typed.trim().replaceAll(/[’' ]/g, "")
    ),
    Option.flatMap(Schema.decodeUnknownOption(Schema.FiniteFromString))
  )

export const agents: ReadonlyArray<Agent> = [
  {
    id: "a1",
    name: "Selin Aydin",
    role: "Homes to buy, Zürich",
    city: "Zürich",
    phone: "+41 44 555 01 21",
    languages: ["German", "English", "Turkish"]
  },
  {
    id: "a2",
    name: "Marc Dubois",
    role: "Rentals, Zürich and Luzern",
    city: "Zürich",
    phone: "+41 44 555 01 22",
    languages: ["German", "French"]
  },
  {
    id: "a3",
    name: "Nora Stalder",
    role: "Homes to buy, Basel and Bern",
    city: "Basel",
    phone: "+41 61 555 01 23",
    languages: ["German", "English", "Italian"]
  },
  {
    id: "a4",
    name: "Luca Bernasconi",
    role: "Valuations",
    city: "Bern",
    phone: "+41 31 555 01 24",
    languages: ["German", "Italian", "English"]
  }
]

/** What a square metre sells for in each city, in francs: the start of a valuation. */
export const perSquareMetre: Record<City, number> = { Zürich: 15200, Basel: 10800, Bern: 9600, Luzern: 11400 }

/** The last twelve months, the oldest first, for the charts of the market. */
export const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

/**
 * What a square metre sold for in each city, month by month, and how many
 * homes were sold there: made up, as all the homes here are, but the same
 * every time.
 */
export const market: Record<
  City,
  { readonly perSquareMetre: ReadonlyArray<number>; readonly sold: ReadonlyArray<number> }
> = {
  Zürich: {
    perSquareMetre: [14650, 14700, 14820, 14790, 14900, 15010, 14980, 15060, 15120, 15090, 15160, 15200],
    sold: [212, 198, 241, 263, 250, 288, 301, 276, 259, 270, 233, 219]
  },
  Basel: {
    perSquareMetre: [10500, 10480, 10560, 10610, 10590, 10650, 10700, 10680, 10740, 10760, 10790, 10800],
    sold: [96, 88, 104, 117, 121, 130, 126, 119, 111, 108, 99, 92]
  },
  Bern: {
    perSquareMetre: [9420, 9450, 9430, 9480, 9510, 9500, 9540, 9560, 9550, 9580, 9590, 9600],
    sold: [74, 70, 82, 90, 95, 101, 97, 93, 88, 84, 79, 72]
  },
  Luzern: {
    perSquareMetre: [11020, 11060, 11110, 11090, 11180, 11230, 11260, 11240, 11300, 11330, 11380, 11400],
    sold: [41, 38, 46, 52, 55, 60, 58, 54, 50, 48, 44, 40]
  }
}

/** A number for a chart: in thousands, with a space between, which the split flaps of a readout can show. */
export const counted = (value: number): string => Math.round(value).toLocaleString("en").replaceAll(",", " ")

const tram = (line: string, colour: Standard.Colour, name: string, minutes: number): Stop => ({
  line,
  colour,
  name,
  minutes
})

export const listings: ReadonlyArray<Listing> = [
  {
    id: "limmat-12",
    title: "Flat above the Limmat",
    deal: "buy",
    kind: "Flat",
    city: "Zürich",
    district: "Wipkingen",
    address: "Dammstrasse 12, 8037 Zürich",
    price: 1480000,
    rooms: 3.5,
    area: 96,
    floor: "4th of 5",
    built: 2011,
    features: ["Balcony", "Lift", "Parking"],
    agent: "a1",
    colour: "blue",
    shape: "block",
    about:
      "A corner flat with the river on two sides. The living room faces south-west and opens onto a balcony the width of the flat. Both bedrooms are on the quiet side, away from the street.",
    stops: [
      tram("13", "yellow", "Wipkingerplatz", 3),
      tram("46", "blue", "Dammweg", 1),
      tram("S", "green", "Zürich Wipkingen", 6)
    ],
    available: "By arrangement",
    listed: "2026-12-04"
  },
  {
    id: "kreis5-loft",
    title: "Loft in a former foundry",
    deal: "buy",
    kind: "Loft",
    city: "Zürich",
    district: "Kreis 5",
    address: "Giessereistrasse 7, 8005 Zürich",
    price: 1950000,
    rooms: 2.5,
    area: 128,
    floor: "2nd of 3",
    built: 1924,
    features: ["Lift", "Parking"],
    agent: "a1",
    colour: "red",
    shape: "loft",
    about:
      "One room, four metres high, with the foundry's steel windows along the whole south wall. The kitchen and the bathroom stand in it as two blocks; everything else is open.",
    stops: [tram("4", "purple", "Schiffbau", 2), tram("17", "red", "Escher-Wyss-Platz", 4)],
    available: "1 March 2027",
    listed: "2026-11-28"
  },
  {
    id: "wiedikon-studio",
    title: "Studio near Idaplatz",
    deal: "rent",
    kind: "Studio",
    city: "Zürich",
    district: "Wiedikon",
    address: "Bertastrasse 31, 8003 Zürich",
    price: 1680,
    rooms: 1,
    area: 34,
    floor: "1st of 4",
    built: 1932,
    features: ["Pets welcome"],
    agent: "a2",
    colour: "orange",
    shape: "block",
    about:
      "A room with a parquet floor, a kitchen in a niche and a window onto the courtyard. The cellar has a locker and a place for a bicycle.",
    stops: [tram("9", "purple", "Bertastrasse", 2), tram("14", "blue", "Goldbrunnenplatz", 5)],
    available: "1 January 2027",
    listed: "2026-12-05"
  },
  {
    id: "seefeld-4",
    title: "Family flat in Seefeld",
    deal: "rent",
    kind: "Flat",
    city: "Zürich",
    district: "Seefeld",
    address: "Florastrasse 44, 8008 Zürich",
    price: 4350,
    rooms: 4.5,
    area: 118,
    floor: "3rd of 4",
    built: 1968,
    features: ["Balcony", "Lift", "Pets welcome"],
    agent: "a2",
    colour: "teal",
    shape: "block",
    about:
      "Three bedrooms, two bathrooms and a kitchen you can eat in. The lake is four minutes on foot, and the school is at the end of the street.",
    stops: [tram("2", "red", "Feldeggstrasse", 3), tram("4", "purple", "Fröhlichstrasse", 4)],
    available: "1 February 2027",
    listed: "2026-11-20"
  },
  {
    id: "hoengg-house",
    title: "House on the Hönggerberg",
    deal: "buy",
    kind: "House",
    city: "Zürich",
    district: "Höngg",
    address: "Rebbergstrasse 58, 8049 Zürich",
    price: 2850000,
    rooms: 6.5,
    area: 210,
    floor: "Three floors",
    built: 1987,
    features: ["Garden", "Parking", "Balcony"],
    agent: "a1",
    colour: "green",
    shape: "house",
    about:
      "A detached house among vineyards, with the city and the Alps in view from every floor. The garden faces south. It was renovated in 2019: new kitchen, new windows, a heat pump.",
    stops: [tram("13", "yellow", "Zwielplatz", 7), tram("46", "blue", "Rebbergsteig", 3)],
    available: "By arrangement",
    listed: "2026-11-11"
  },
  {
    id: "gundeli-3",
    title: "Flat in the Gundeli",
    deal: "buy",
    kind: "Flat",
    city: "Basel",
    district: "Gundeldingen",
    address: "Güterstrasse 201, 4053 Basel",
    price: 890000,
    rooms: 3.5,
    area: 88,
    floor: "2nd of 5",
    built: 1902,
    features: ["Balcony"],
    agent: "a3",
    colour: "purple",
    shape: "block",
    about:
      "High ceilings, the original doors and floors, and a kitchen from 2021. The balcony looks onto a courtyard with a plane tree in it.",
    stops: [tram("15", "green", "Tellplatz", 2), tram("16", "orange", "Bahnhof SBB", 8)],
    available: "1 April 2027",
    listed: "2026-12-01"
  },
  {
    id: "rhein-tower",
    title: "Two rooms over the Rhine",
    deal: "rent",
    kind: "Flat",
    city: "Basel",
    district: "Kleinbasel",
    address: "Unterer Rheinweg 90, 4057 Basel",
    price: 2240,
    rooms: 2.5,
    area: 61,
    floor: "11th of 14",
    built: 2018,
    features: ["Lift", "Balcony", "Parking"],
    agent: "a3",
    colour: "yellow",
    shape: "tower",
    about:
      "From the eleventh floor the river is the whole view. A loggia, a washing machine in the flat, and a concierge at the door on weekdays.",
    stops: [tram("8", "red", "Kaserne", 4), tram("17", "blue", "Feldbergstrasse", 5)],
    available: "Now",
    listed: "2026-12-03"
  },
  {
    id: "laenggasse",
    title: "Terraced house in the Länggasse",
    deal: "buy",
    kind: "House",
    city: "Bern",
    district: "Länggasse",
    address: "Hochfeldstrasse 16, 3012 Bern",
    price: 1620000,
    rooms: 5.5,
    area: 156,
    floor: "Three floors",
    built: 1911,
    features: ["Garden", "Pets welcome"],
    agent: "a3",
    colour: "orange",
    shape: "house",
    about:
      "The middle house of a terrace of five, with a small garden in front and a larger one behind. The university and the forest are both ten minutes away.",
    stops: [tram("12", "red", "Unitobler", 3), tram("20", "green", "Bern Bahnhof", 11)],
    available: "1 June 2027",
    listed: "2026-11-25"
  },
  {
    id: "breitsch",
    title: "Flat on the Breitenrainplatz",
    deal: "rent",
    kind: "Flat",
    city: "Bern",
    district: "Breitenrain",
    address: "Moserstrasse 9, 3014 Bern",
    price: 2090,
    rooms: 3,
    area: 72,
    floor: "Ground floor",
    built: 1955,
    features: ["Garden", "Pets welcome"],
    agent: "a2",
    colour: "green",
    shape: "block",
    about: "A ground-floor flat with its own piece of garden. The market is on the square on Saturdays.",
    stops: [tram("9", "blue", "Breitenrainplatz", 1)],
    available: "1 March 2027",
    listed: "2026-11-30"
  },
  {
    id: "tribschen",
    title: "Loft by the lake in Tribschen",
    deal: "rent",
    kind: "Loft",
    city: "Luzern",
    district: "Tribschen",
    address: "Werftstrasse 3, 6005 Luzern",
    price: 3180,
    rooms: 2.5,
    area: 104,
    floor: "1st of 2",
    built: 1949,
    features: ["Parking", "Balcony"],
    agent: "a2",
    colour: "blue",
    shape: "loft",
    about: "A former boat workshop. The lake is across the road, and the room is as wide as the building.",
    stops: [tram("6", "teal", "Werkhofstrasse", 4), tram("8", "red", "Wartegg", 6)],
    available: "1 February 2027",
    listed: "2026-12-02"
  },
  {
    id: "musegg",
    title: "Flat under the Musegg wall",
    deal: "buy",
    kind: "Flat",
    city: "Luzern",
    district: "Old town",
    address: "Museggstrasse 27, 6004 Luzern",
    price: 1180000,
    rooms: 4.5,
    area: 112,
    floor: "3rd of 3",
    built: 1896,
    features: ["Balcony"],
    agent: "a3",
    colour: "red",
    shape: "block",
    about:
      "The top floor of a town house, with the towers of the old wall behind and the roofs of the old town in front. No lift: sixty-two steps.",
    stops: [tram("1", "blue", "Löwenplatz", 5)],
    available: "By arrangement",
    listed: "2026-11-15"
  },
  {
    id: "oerlikon-new",
    title: "New flat in Oerlikon",
    deal: "buy",
    kind: "Flat",
    city: "Zürich",
    district: "Oerlikon",
    address: "Binzmühlestrasse 140, 8050 Zürich",
    price: 1090000,
    rooms: 2.5,
    area: 67,
    floor: "7th of 12",
    built: 2026,
    features: ["Lift", "Balcony", "Parking"],
    agent: "a1",
    colour: "teal",
    shape: "tower",
    about:
      "First occupation. A loggia facing west, underfloor heating, and a shared roof terrace on the twelfth floor.",
    stops: [tram("11", "green", "Bahnhof Oerlikon", 5), tram("S", "green", "Zürich Oerlikon", 6)],
    available: "1 May 2027",
    listed: "2026-12-06"
  }
]

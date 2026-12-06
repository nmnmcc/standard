import type { Standard } from "@nmnmcc/standard"
import { DateTime, Option, pipe, Schema } from "effect"
import type { Shape } from "./pictures.ts"

export const Category = Schema.Literals(["coffee", "tea", "cold", "bakery", "food"])
export type Category = typeof Category.Type

export const categories: Record<Category, { readonly label: string; readonly icon: Standard.Icon }> = {
  coffee: { label: "Coffee", icon: "local-cafe" },
  tea: { label: "Tea", icon: "eco" },
  cold: { label: "Cold", icon: "local-bar" },
  bakery: { label: "Bakery", icon: "bakery-dining" },
  food: { label: "Food", icon: "lunch-dining" }
}

export const Diet = Schema.Literals(["Vegan", "Vegetarian", "Gluten-free"])
export type Diet = typeof Diet.Type

export const Size = Schema.Literals(["small", "medium", "large"])
export type Size = typeof Size.Type

/** What a larger cup adds to the price, in Rappen. */
export const sizes: Record<Size, { readonly label: string; readonly volume: string; readonly add: number }> = {
  small: { label: "Small", volume: "2 dl", add: 0 },
  medium: { label: "Medium", volume: "3 dl", add: 80 },
  large: { label: "Large", volume: "4 dl", add: 150 }
}

export interface Choice {
  readonly id: string
  readonly label: string
  /** What it adds to the price, in Rappen. */
  readonly add: number
  /** Run out for today. */
  readonly out?: boolean
}

export const milks: ReadonlyArray<Choice> = [
  { id: "whole", label: "Whole milk", add: 0 },
  { id: "skimmed", label: "Skimmed milk", add: 0 },
  { id: "oat", label: "Oat drink", add: 60 },
  { id: "soya", label: "Soya drink", add: 60 },
  { id: "almond", label: "Almond drink", add: 60, out: true }
]

export const extras: ReadonlyArray<Choice> = [
  { id: "shot", label: "Extra shot", add: 100 },
  { id: "decaf", label: "Decaffeinated", add: 0 },
  { id: "vanilla", label: "Vanilla syrup", add: 70 },
  { id: "caramel", label: "Caramel syrup", add: 70 },
  { id: "cream", label: "Whipped cream", add: 80 },
  { id: "honey", label: "Honey", add: 50 },
  { id: "lemon", label: "Slice of lemon", add: 0 },
  { id: "warm", label: "Warmed", add: 0 },
  { id: "butter", label: "Butter", add: 50 },
  { id: "jam", label: "Apricot jam", add: 80 }
]

export interface Product {
  readonly id: string
  readonly name: string
  readonly category: Category
  /** In Rappen: the price of the smallest size, or of the only one. */
  readonly price: number
  readonly about: string
  /** It comes in three sizes. */
  readonly sized: boolean
  /** It is made with milk, and the milk can be chosen. */
  readonly milk: boolean
  /** The ids of the extras it can have. */
  readonly extras: ReadonlyArray<string>
  readonly diets: ReadonlyArray<Diet>
  readonly allergens: ReadonlyArray<string>
  readonly kcal: number
  readonly shape: Shape
  readonly colour: Standard.Colour
  /** Run out for today. */
  readonly out?: boolean
  /** It counts for a stamp. */
  readonly drink: boolean
}

const espresso = ["shot", "decaf", "vanilla", "caramel"]
const tea = ["honey", "lemon"]

export const products: ReadonlyArray<Product> = [
  {
    id: "espresso",
    name: "Espresso",
    category: "coffee",
    price: 420,
    about: "Two sips of the house blend: beans from Huila and Sidamo, roasted in Zürich on Tuesdays.",
    sized: false,
    milk: false,
    extras: ["shot", "decaf"],
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 3,
    shape: "black",
    colour: "red",
    drink: true
  },
  {
    id: "americano",
    name: "Americano",
    category: "coffee",
    price: 480,
    about: "An espresso let down with hot water. Black, long, and still strong.",
    sized: true,
    milk: false,
    extras: espresso,
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 5,
    shape: "black",
    colour: "orange",
    drink: true
  },
  {
    id: "flat-white",
    name: "Flat white",
    category: "coffee",
    price: 560,
    about:
      "A double shot under a thin layer of steamed milk. More coffee than a latte, and less foam than a cappuccino.",
    sized: true,
    milk: true,
    extras: espresso,
    diets: ["Vegetarian", "Gluten-free"],
    allergens: ["Milk"],
    kcal: 120,
    shape: "milk",
    colour: "orange",
    drink: true
  },
  {
    id: "cappuccino",
    name: "Cappuccino",
    category: "coffee",
    price: 540,
    about: "A third coffee, a third milk, a third foam. Dusted with cocoa if you ask at the counter.",
    sized: true,
    milk: true,
    extras: [...espresso, "cream"],
    diets: ["Vegetarian", "Gluten-free"],
    allergens: ["Milk"],
    kcal: 110,
    shape: "foam",
    colour: "red",
    drink: true
  },
  {
    id: "latte",
    name: "Caffè latte",
    category: "coffee",
    price: 580,
    about: "A shot in a tall cup of steamed milk. The mildest coffee on the board.",
    sized: true,
    milk: true,
    extras: [...espresso, "cream"],
    diets: ["Vegetarian", "Gluten-free"],
    allergens: ["Milk"],
    kcal: 160,
    shape: "milk",
    colour: "yellow",
    drink: true
  },
  {
    id: "filter",
    name: "Filter of the day",
    category: "coffee",
    price: 450,
    about: "Brewed by hand, one cup at a time. Today: a washed Kenyan, with a taste of blackcurrant.",
    sized: true,
    milk: false,
    extras: ["decaf"],
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 4,
    shape: "black",
    colour: "purple",
    drink: true
  },
  {
    id: "mocha",
    name: "Mocha",
    category: "coffee",
    price: 620,
    about: "Espresso, dark chocolate from Bern and steamed milk.",
    sized: true,
    milk: true,
    extras: [...espresso, "cream"],
    diets: ["Vegetarian"],
    allergens: ["Milk", "Soya"],
    kcal: 240,
    shape: "foam",
    colour: "purple",
    out: true,
    drink: true
  },

  {
    id: "earl-grey",
    name: "Earl Grey",
    category: "tea",
    price: 480,
    about: "Black tea with bergamot, in a pot for one. Leave it three minutes.",
    sized: false,
    milk: false,
    extras: tea,
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 2,
    shape: "tea",
    colour: "purple",
    drink: true
  },
  {
    id: "mint",
    name: "Fresh mint",
    category: "tea",
    price: 500,
    about: "A handful of mint from the Seeland, and hot water. Nothing else.",
    sized: false,
    milk: false,
    extras: tea,
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 2,
    shape: "tea",
    colour: "green",
    drink: true
  },
  {
    id: "chai",
    name: "Chai latte",
    category: "tea",
    price: 590,
    about: "Black tea cooked with cardamom, ginger and cinnamon, and topped up with steamed milk.",
    sized: true,
    milk: true,
    extras: ["shot", "vanilla", "honey"],
    diets: ["Vegetarian", "Gluten-free"],
    allergens: ["Milk"],
    kcal: 180,
    shape: "milk",
    colour: "teal",
    drink: true
  },
  {
    id: "matcha",
    name: "Matcha latte",
    category: "tea",
    price: 640,
    about: "Stone-ground green tea from Uji, whisked and poured into steamed milk.",
    sized: true,
    milk: true,
    extras: ["vanilla", "honey"],
    diets: ["Vegetarian", "Gluten-free"],
    allergens: ["Milk"],
    kcal: 150,
    shape: "foam",
    colour: "green",
    drink: true
  },

  {
    id: "cold-brew",
    name: "Cold brew",
    category: "cold",
    price: 560,
    about: "Steeped in cold water for eighteen hours, and served over ice.",
    sized: true,
    milk: false,
    extras: ["vanilla", "caramel"],
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 6,
    shape: "glass",
    colour: "red",
    drink: true
  },
  {
    id: "iced-latte",
    name: "Iced latte",
    category: "cold",
    price: 600,
    about: "A double shot over ice and cold milk.",
    sized: true,
    milk: true,
    extras: espresso,
    diets: ["Vegetarian", "Gluten-free"],
    allergens: ["Milk"],
    kcal: 130,
    shape: "glass",
    colour: "yellow",
    drink: true
  },
  {
    id: "lemonade",
    name: "Lemonade",
    category: "cold",
    price: 520,
    about: "Lemons, a little sugar, sparkling water. Pressed here every morning.",
    sized: true,
    milk: false,
    extras: [],
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 90,
    shape: "glass",
    colour: "green",
    drink: true
  },
  {
    id: "orange",
    name: "Orange juice",
    category: "cold",
    price: 650,
    about: "Four oranges, pressed when you order.",
    sized: false,
    milk: false,
    extras: [],
    diets: ["Vegan", "Gluten-free"],
    allergens: [],
    kcal: 110,
    shape: "glass",
    colour: "orange",
    drink: true
  },

  {
    id: "gipfeli",
    name: "Buttergipfeli",
    category: "bakery",
    price: 280,
    about: "A butter croissant from the bakery two doors down. In the oven at six, on the counter at seven.",
    sized: false,
    milk: false,
    extras: ["warm", "butter", "jam"],
    diets: ["Vegetarian"],
    allergens: ["Gluten", "Milk", "Egg"],
    kcal: 270,
    shape: "roll",
    colour: "yellow",
    drink: false
  },
  {
    id: "laugen",
    name: "Laugenbrezel",
    category: "bakery",
    price: 320,
    about: "A soft pretzel, with coarse salt.",
    sized: false,
    milk: false,
    extras: ["warm", "butter"],
    diets: ["Vegan"],
    allergens: ["Gluten"],
    kcal: 290,
    shape: "round",
    colour: "orange",
    drink: false
  },
  {
    id: "carrot",
    name: "Rüeblitorte",
    category: "bakery",
    price: 590,
    about: "Carrot cake as it is made in the Aargau: ground almonds, no flour, and a lemon glaze.",
    sized: false,
    milk: false,
    extras: ["cream"],
    diets: ["Vegetarian", "Gluten-free"],
    allergens: ["Nuts", "Egg"],
    kcal: 340,
    shape: "slice",
    colour: "orange",
    drink: false
  },
  {
    id: "brownie",
    name: "Brownie",
    category: "bakery",
    price: 480,
    about: "Dark chocolate and walnuts. Soft in the middle.",
    sized: false,
    milk: false,
    extras: ["warm", "cream"],
    diets: ["Vegetarian"],
    allergens: ["Gluten", "Milk", "Egg", "Nuts"],
    kcal: 410,
    shape: "slice",
    colour: "purple",
    drink: false
  },
  {
    id: "banana",
    name: "Banana bread",
    category: "bakery",
    price: 450,
    about: "A thick slice, made with oat drink and no egg.",
    sized: false,
    milk: false,
    extras: ["warm"],
    diets: ["Vegan"],
    allergens: ["Gluten", "Nuts"],
    kcal: 320,
    shape: "slice",
    colour: "yellow",
    out: true,
    drink: false
  },

  {
    id: "birchermuesli",
    name: "Birchermüesli",
    category: "food",
    price: 890,
    about: "Oats soaked overnight in milk and apple juice, with grated apple, hazelnuts and berries.",
    sized: false,
    milk: false,
    extras: [],
    diets: ["Vegetarian"],
    allergens: ["Gluten", "Milk", "Nuts"],
    kcal: 380,
    shape: "bowl",
    colour: "red",
    drink: false
  },
  {
    id: "cheese-toast",
    name: "Cheese toastie",
    category: "food",
    price: 1150,
    about: "Gruyère and Appenzeller between two slices of sourdough, pressed until it runs.",
    sized: false,
    milk: false,
    extras: [],
    diets: ["Vegetarian"],
    allergens: ["Gluten", "Milk"],
    kcal: 520,
    shape: "sandwich",
    colour: "yellow",
    drink: false
  },
  {
    id: "hummus",
    name: "Hummus sandwich",
    category: "food",
    price: 1090,
    about: "Hummus, roasted peppers and rocket in a seeded roll.",
    sized: false,
    milk: false,
    extras: [],
    diets: ["Vegan"],
    allergens: ["Gluten", "Sesame"],
    kcal: 430,
    shape: "sandwich",
    colour: "green",
    drink: false
  },
  {
    id: "soup",
    name: "Soup of the day",
    category: "food",
    price: 980,
    about: "Today: pumpkin and ginger, with a slice of bread. Ask for it without the bread and it is gluten-free.",
    sized: false,
    milk: false,
    extras: [],
    diets: ["Vegan"],
    allergens: ["Gluten"],
    kcal: 260,
    shape: "bowl",
    colour: "orange",
    drink: false
  }
]

export interface Stop {
  readonly line: string
  readonly colour: Standard.Colour
  readonly name: string
}

export interface Shop {
  readonly id: string
  readonly name: string
  readonly address: string
  readonly hours: string
  /** Whether it is open at the time this demo takes place. */
  readonly open: boolean
  readonly seats: number
  readonly colour: Standard.Colour
  readonly has: ReadonlyArray<string>
  readonly stops: ReadonlyArray<Stop>
  /** How long an order takes there just now, in minutes. */
  readonly wait: number
}

export const shops: ReadonlyArray<Shop> = [
  {
    id: "viadukt",
    name: "Bohne Viadukt",
    address: "Viaduktstrasse 61, 8005 Zürich",
    hours: "Every day, 7:00 to 19:00",
    open: true,
    seats: 34,
    colour: "orange",
    has: ["Step-free", "Wi-Fi", "Tables outside"],
    stops: [
      { line: "4", colour: "purple", name: "Löwenbräu" },
      { line: "13", colour: "yellow", name: "Dammweg" }
    ],
    wait: 6
  },
  {
    id: "seefeld",
    name: "Bohne Seefeld",
    address: "Seefeldstrasse 112, 8008 Zürich",
    hours: "Every day, 7:30 to 18:00",
    open: true,
    seats: 18,
    colour: "blue",
    has: ["Wi-Fi", "Dogs welcome"],
    stops: [{ line: "2", colour: "red", name: "Feldeggstrasse" }],
    wait: 11
  },
  {
    id: "bahnhof",
    name: "Bohne Bahnhof",
    address: "Hall, platform 3, 8001 Zürich",
    hours: "Monday to Saturday, 5:30 to 21:00",
    open: false,
    seats: 0,
    colour: "green",
    has: ["Step-free", "Take away only"],
    stops: [
      { line: "S", colour: "green", name: "Zürich HB" },
      { line: "11", colour: "green", name: "Bahnhofstrasse" }
    ],
    wait: 4
  }
]

/** The day and the time this demo takes place: it has no clock, so every screen is the same on every visit. */
export const today = "2026-12-06"
export const now = "10:02"

/** The times an order can be asked for. A time that is full takes no more orders. */
export const slots: ReadonlyArray<{ readonly time: string; readonly full?: boolean }> = [
  { time: "10:15" },
  { time: "10:30", full: true },
  { time: "10:45" },
  { time: "11:00" },
  { time: "11:15", full: true },
  { time: "11:30" }
]

/** The codes that take something off the price, and how many percent. */
export const codes: Record<string, number> = { BOHNE10: 10, MONTAG: 15 }

/** Value added tax, in percent: what you take away is taxed as food, what you have here as a service. */
export const vat = { away: 2.6, in: 8.1 } as const

const figures = new Intl.NumberFormat("de-CH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** A sum of Rappen as francs: `CHF 5.60`. */
export const francs = (rappen: number): string => `CHF ${figures.format(rappen / 100)}`

/** What is added to a price, if anything: `+ CHF 0.60`. */
export const added = (rappen: number): string => (rappen === 0 ? "" : ` + ${francs(rappen)}`)

/** Cash is counted in fives: a sum of Rappen, to the nearest five. */
export const fives = (rappen: number): number => Math.round(rappen / 5) * 5

/** A day as it is read: `Sun 6 Dec`. */
export const day = (date: string): string =>
  pipe(
    DateTime.make(date),
    Option.map((at) => DateTime.formatUtc(at, { locale: "en-GB", weekday: "short", day: "numeric", month: "short" })),
    Option.getOrElse(() => date)
  )

export const product = (id: string): Option.Option<Product> =>
  Option.fromNullishOr(products.find((entry) => entry.id === id))
export const shop = (id: string): Option.Option<Shop> => Option.fromNullishOr(shops.find((entry) => entry.id === id))

import { Schema } from "effect"
import { Route } from "effect/ui"

export const CafeRoute = Route.union({
  Menu: Route.make("/"),
  Item: Route.make("/menu/:id", { params: { id: Schema.String } }),
  Basket: Route.make("/basket"),
  Checkout: Route.make("/checkout"),
  Orders: Route.make("/orders"),
  Order: Route.make("/orders/:id", { params: { id: Schema.String } }),
  Rewards: Route.make("/rewards"),
  Cafes: Route.make("/cafes"),
  Details: Route.make("/details"),
  Display: Route.make("/display"),
  NotFound: Route.make("/*")
})

export type CafeRoute = typeof CafeRoute.Type

import { Schema } from "effect"
import { Route } from "effect/ui"

export const EstateRoute = Route.union({
  Search: Route.make("/"),
  Home: Route.make("/homes/:id", { params: { id: Schema.String } }),
  Saved: Route.make("/saved"),
  Viewings: Route.make("/viewings"),
  Agents: Route.make("/agents"),
  Valuation: Route.make("/valuation"),
  Mortgage: Route.make("/mortgage"),
  Alerts: Route.make("/alerts"),
  Display: Route.make("/display"),
  NotFound: Route.make("/*")
})

export type EstateRoute = typeof EstateRoute.Type

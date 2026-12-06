import { Schema } from "effect"
import { Route } from "effect/ui"

export const BankRoute = Route.union({
  Overview: Route.make("/"),
  Insights: Route.make("/insights"),
  Account: Route.make("/accounts/:id", { params: { id: Schema.String } }),
  Goals: Route.make("/goals"),
  Transfer: Route.make("/payments/transfer"),
  Payees: Route.make("/payments/payees"),
  Scheduled: Route.make("/payments/scheduled"),
  Card: Route.make("/cards/:id", { params: { id: Schema.String } }),
  Profile: Route.make("/settings/profile"),
  Security: Route.make("/settings/security"),
  Display: Route.make("/settings/display"),
  Help: Route.make("/help"),
  NotFound: Route.make("/*")
})

export type BankRoute = typeof BankRoute.Type

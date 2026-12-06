import { Schema } from "effect"
import { Route } from "effect/ui"

export const DocsRoute = Route.union({
  Home: Route.make("/"),
  Doc: Route.make("/docs/:slug", { params: { slug: Schema.String } }),
  NotFound: Route.make("/*")
})

export type DocsRoute = typeof DocsRoute.Type

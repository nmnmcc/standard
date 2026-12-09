import { Schema } from "effect"
import { Route } from "effect/ui"

export const DocsRoute = Route.union({
  Home: Route.make("/"),
  Doc: Route.make("/docs/:slug", { params: { slug: Schema.String } }),
  /** One of the navigator's places: the pages of a group, by name. */
  Contents: Route.make("/contents/:group", { params: { group: Schema.String } }),
  NotFound: Route.make("/*")
})

export type DocsRoute = typeof DocsRoute.Type

import { Schema } from "effect"
import { Route } from "effect/ui"

export const BlogRoute = Route.union({
  Latest: Route.make("/"),
  Post: Route.make("/posts/:id", { params: { id: Schema.String } }),
  Archive: Route.make("/archive"),
  Topics: Route.make("/topics"),
  Topic: Route.make("/topics/:id", { params: { id: Schema.String } }),
  Authors: Route.make("/authors"),
  Author: Route.make("/authors/:id", { params: { id: Schema.String } }),
  Saved: Route.make("/saved"),
  Write: Route.make("/write"),
  Newsletter: Route.make("/newsletter"),
  Display: Route.make("/display"),
  NotFound: Route.make("/*")
})

export type BlogRoute = typeof BlogRoute.Type

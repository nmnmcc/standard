import "@nmnmcc/standard/standard.css"
import "./font.css"
import { Effect, Layer, Option } from "effect"
import { Router } from "effect/ui"
import { BrowserHost, BrowserRouter } from "effect/ui/html"
import { Blog } from "./Blog.ts"
import { BlogRoute } from "./routes.ts"

Option.fromNullishOr(document.getElementById("app")).pipe(
  Effect.fromOption,
  Effect.map((container) => BrowserHost.mount(Blog, Router.props(BlogRoute), container)),
  Layer.unwrap,
  Layer.provide(BrowserRouter.layerHash({ routes: BlogRoute })),
  Layer.provide(BrowserHost.layer()),
  Layer.launch,
  Effect.runFork
)

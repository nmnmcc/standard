import "@nmnmcc/standard/standard.css"
import "./font.css"
import { Effect, Layer, Option } from "effect"
import { Router } from "effect/ui"
import { BrowserHost, BrowserRouter } from "effect/ui/html"
import { Estate } from "./Estate.ts"
import { EstateRoute } from "./routes.ts"

Option.fromNullishOr(document.getElementById("app")).pipe(
  Effect.fromOption,
  Effect.map((container) => BrowserHost.mount(Estate, Router.props(EstateRoute), container)),
  Layer.unwrap,
  Layer.provide(BrowserRouter.layerHash({ routes: EstateRoute })),
  Layer.provide(BrowserHost.layer()),
  Layer.launch,
  Effect.runFork
)

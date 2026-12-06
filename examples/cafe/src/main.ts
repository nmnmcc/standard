import "@nmnmcc/standard/standard.css"
import "./font.css"
import { Effect, Layer, Option } from "effect"
import { Router } from "effect/ui"
import { BrowserHost, BrowserRouter } from "effect/ui/html"
import { Cafe } from "./Cafe.ts"
import { CafeRoute } from "./routes.ts"

Option.fromNullishOr(document.getElementById("app")).pipe(
  Effect.fromOption,
  Effect.map((container) => BrowserHost.mount(Cafe, Router.props(CafeRoute), container)),
  Layer.unwrap,
  Layer.provide(BrowserRouter.layerHash({ routes: CafeRoute })),
  Layer.provide(BrowserHost.layer()),
  Layer.launch,
  Effect.runFork
)

import "@nmnmcc/standard/standard.css"
import "./font.css"
import { Effect, Layer, Option } from "effect"
import { Router } from "effect/ui"
import { BrowserHost, BrowserRouter } from "effect/ui/html"
import { Docs } from "./Docs.ts"
import { DocsRoute } from "./routes.ts"

Option.fromNullishOr(document.getElementById("app")).pipe(
  Effect.fromOption,
  Effect.map((container) => BrowserHost.mount(Docs, Router.props(DocsRoute), container)),
  Layer.unwrap,
  Layer.provide(BrowserRouter.layerHash({ routes: DocsRoute })),
  Layer.provide(BrowserHost.layer()),
  Layer.launch,
  Effect.runFork
)

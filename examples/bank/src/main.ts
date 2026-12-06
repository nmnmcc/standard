import "@nmnmcc/standard/standard.css"
import "./font.css"
import { Effect, Layer, Option } from "effect"
import { Router } from "effect/ui"
import { BrowserHost, BrowserRouter } from "effect/ui/html"
import { Bank } from "./Bank.ts"
import { BankRoute } from "./routes.ts"

Option.fromNullishOr(document.getElementById("app")).pipe(
  Effect.fromOption,
  Effect.map((container) => BrowserHost.mount(Bank, Router.props(BankRoute), container)),
  Layer.unwrap,
  Layer.provide(BrowserRouter.layerHash({ routes: BankRoute })),
  Layer.provide(BrowserHost.layer()),
  Layer.launch,
  Effect.runFork
)

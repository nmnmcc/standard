import "@nmnmcc/standard/standard.css"
import { Effect, Layer, Option } from "effect"
import { BrowserHost } from "effect/ui/html"
import { Poster } from "./Poster.ts"

Option.fromNullishOr(document.getElementById("app")).pipe(
  Effect.fromOption,
  Effect.map((container) => BrowserHost.mount(Poster, {}, container)),
  Layer.unwrap,
  Layer.provide(BrowserHost.layer()),
  Layer.launch,
  Effect.runFork
)

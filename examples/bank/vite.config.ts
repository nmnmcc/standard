import { defineConfig } from "vite"
import { browsers } from "../../packages/standard/browsers.ts"

// Routes live in the URL fragment, so the app can be served from any folder, or opened from disk.
// Made for the browsers Standard says it works in.
export default defineConfig({ base: "./", build: { target: [...browsers] } })

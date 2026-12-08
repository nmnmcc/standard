import { defineConfig } from "vite"
import { browsers } from "../standard/browsers.ts"

// Routes live in the URL fragment, so the site can be served from any folder, or opened from disk.
// Made for the browsers Standard says it works in.
export default defineConfig({ base: "./", build: { target: [...browsers] } })

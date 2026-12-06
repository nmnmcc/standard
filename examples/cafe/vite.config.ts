import { defineConfig } from "vite"

// Routes live in the URL fragment, so the app can be served from any folder, or opened from disk.
export default defineConfig({ base: "./" })

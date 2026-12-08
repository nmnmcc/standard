import { Features } from "lightningcss"
import { defineConfig } from "vitest/config"
import { browsers } from "./browsers.ts"

export default defineConfig({
  // Published class names are stable and readable: `.col` of the language is `s-col`, `.toggle` of the components is `s-ui-toggle`.
  css: {
    modules: { generateScopedName: (name, file) => (/\/src\/ui\//.test(file) ? `s-ui-${name}` : `s-${name}`) },
    // The published stylesheet has no nesting, though every browser in the list knows it, so that any tool an app builds it with can read it.
    lightningcss: { include: Features.Nesting }
  },
  build: {
    // The script and the stylesheet are made for the oldest browsers Standard says it works in.
    target: [...browsers],
    lib: {
      entry: {
        index: "src/index.ts",
        Standard: "src/Standard.ts",
        Ui: "src/Ui.ts",
        Extend: "src/Extend.ts",
        Palette: "src/Palette.ts"
      },
      formats: ["es"],
      cssFileName: "standard"
    },
    rollupOptions: { external: [/^effect(\/|$)/] }
  },
  // The tests see the published class names: the stylesheets are processed, not replaced with empty stubs.
  test: { css: { include: /.+/, modules: { classNameStrategy: "scoped" } } }
})

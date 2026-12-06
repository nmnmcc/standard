import { assert, describe, it } from "@effect/vitest"
import { Array } from "effect"
import { Palette, Standard } from "../src/index.ts"

/** Every stylesheet of the language, by file. */
const sheets = import.meta.glob("../src/standard/*/*.module.css", { query: "?raw", import: "default", eager: true })
// The tests read the rules as one line each, however the formatter sets them.
const css = Object.values(sheets).join("\n").replace(/\s+/g, " ")

/** Every hue, one degree apart. */
const hues = Array.makeBy(360, (hue) => hue)

const carried = (swatch: Palette.Swatch): string => (swatch.on === Palette.white ? "var(--s-white)" : "var(--s-black)")

describe("Palette", () => {
  it("makes a block vivid, whatever the hue", () => {
    for (const hue of hues) {
      const { fill } = Palette.swatch(hue)
      // Never a muddy colour: even the weakest hue stays well clear of grey.
      assert.isAtLeast(fill.c, 0.14, `hue ${hue}`)
      assert.isAtMost(fill.c, Palette.strongest + 0.0001, `hue ${hue}`)
    }
  })

  it("keeps the text on a block readable, whatever the hue", () => {
    for (const hue of hues) {
      const { fill, on, soft } = Palette.swatch(hue)
      assert.isAtLeast(Palette.contrast(on, fill), Palette.readable, `hue ${hue}`)
      assert.isAtLeast(Palette.contrast(soft, fill), Palette.readable, `hue ${hue}, muted text`)
    }
  })

  it("keeps the colour readable as text on paper and on ink, tinted or not, whatever the hue", () => {
    const tint = (ground: Palette.Oklch, text: Palette.Oklch) => Palette.between(ground, text, Palette.tinted)
    for (const hue of hues) {
      const { onBlack, onWhite } = Palette.swatch(hue)
      assert.isAtLeast(Palette.contrast(onWhite, Palette.white), Palette.readable, `hue ${hue} on the white`)
      assert.isAtLeast(
        Palette.contrast(onWhite, tint(Palette.white, Palette.black)),
        Palette.readable,
        `hue ${hue} on the white, tinted`
      )
      assert.isAtLeast(Palette.contrast(onBlack, Palette.black), Palette.readable, `hue ${hue} on the black`)
      assert.isAtLeast(
        Palette.contrast(onBlack, tint(Palette.black, Palette.white)),
        Palette.readable,
        `hue ${hue} on the black, tinted`
      )
    }
  })

  it("keeps the same promise for grey, and for muted text on paper and on ink", () => {
    const grey = Palette.swatch(0, 0)
    assert.strictEqual(grey.fill.c, 0)
    assert.isAtLeast(Palette.contrast(grey.on, grey.fill), Palette.readable)
    assert.isAtLeast(Palette.contrast(Palette.muted(Palette.black, Palette.white), Palette.white), Palette.readable)
    assert.isAtLeast(Palette.contrast(Palette.muted(Palette.white, Palette.black), Palette.black), Palette.readable)
    // And it is muted: not the colour of the text itself.
    assert.notStrictEqual(Palette.hex(Palette.muted(Palette.black, Palette.white)), Palette.hex(Palette.black))
  })

  it("is the source of every colour in the stylesheet", () => {
    const line = (name: string, swatch: Palette.Swatch) =>
      `.accent-${name} { --s-accent: ${Palette.hex(swatch.fill)}; --s-on-accent: ${carried(swatch)}; --s-accent-soft: ${Palette.hex(
        swatch.soft
      )}; --s-accent-on-white: ${Palette.hex(swatch.onWhite)}; --s-accent-on-black: ${Palette.hex(swatch.onBlack)}; }`
    for (const name of Standard.Colour.literals) {
      assert.include(
        css,
        name === "grey" ? line(name, Palette.swatch(0, 0)) : line(name, Palette.swatch(Palette.hues[name]))
      )
    }
    assert.include(css, `--s-soft-on-white: ${Palette.hex(Palette.muted(Palette.black, Palette.white))};`)
    assert.include(css, `--s-soft-on-black: ${Palette.hex(Palette.muted(Palette.white, Palette.black))};`)
    // What is wrong is said in the red, as text, whatever the accent is.
    assert.include(css, `--s-wrong-on-white: ${Palette.hex(Palette.swatch(Palette.hues.red).onWhite)};`)
    assert.include(css, `--s-wrong-on-black: ${Palette.hex(Palette.swatch(Palette.hues.red).onBlack)};`)
    assert.include(css, `--s-black: oklch(${Palette.black.l} ${Palette.black.c} ${Palette.black.h});`)
    assert.include(css, `--s-white: oklch(${Palette.white.l} ${Palette.white.c} ${Palette.white.h});`)
    // The colour for reading is never a blend: a `color-mix` at 0% or 100% takes one of the two colours whole, depending on the ground.
    for (const mix of css.match(/--s-(?:read|muted|wrong): [^;]+;/g) ?? []) {
      assert.deepStrictEqual(mix.match(/calc\(var\(--s-\w+\) \* [^)]*\)/g), [
        "calc(var(--s-flat) * 100%)",
        "calc(var(--s-dark) * 100%)"
      ])
    }
  })

  it("sets a page to the light or the dark scheme, or follows the reader's preference", () => {
    // In the dark scheme, ink and paper swap places, and every ground follows them.
    assert.match(
      css,
      /\.page\.scheme-dark \{\s+--s-ink: var\(--s-white\);\s+--s-paper: var\(--s-black\);\s+--s-night: 1;\s+color-scheme: dark;/
    )
    assert.match(
      css,
      /prefers-color-scheme: dark\) \{\s+\.page:not\(\.scheme-light\) \{\s+--s-ink: var\(--s-white\);\s+--s-paper: var\(--s-black\);\s+--s-night: 1;/
    )
    assert.include(css, ".tone-paper { --s-bg: var(--s-paper); --s-fg: var(--s-ink);")
    assert.include(css, "--s-dark: calc(1 - var(--s-night));")
    // The palette's colours do not: a block of red carries the same white in the dark scheme.
    assert.notMatch(css, /--s-on-accent: var\(--s-(?:ink|paper)\)/)
  })
})

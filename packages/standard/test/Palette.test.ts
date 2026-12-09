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

  it("reads a hex code as the colour it is, and refuses what is not one", () => {
    for (const hue of [0, 28, 98, 150, 262, 305]) {
      const { fill, onWhite } = Palette.swatch(hue)
      for (const colour of [fill, onWhite]) {
        const read = Palette.oklch(Palette.hex(colour))
        assert.isDefined(read)
        assert.strictEqual(read === undefined ? "" : Palette.hex(read), Palette.hex(colour))
      }
    }
    assert.strictEqual(Palette.hex(Palette.oklch("#fff") ?? Palette.black), "#ffffff")
    assert.deepStrictEqual(Palette.oklch("#808080")?.c, 0)
    for (const code of ["", "#", "#12", "#12345", "#1234567", "#ggg", "0a7cff", "red", "#0a7cff;color:red"]) {
      assert.isUndefined(Palette.oklch(code), code)
    }
  })

  it("keeps every promise for a palette like any colour, and takes no more chroma than it has", () => {
    // Every hue, 5 degrees apart, from grey to past what a screen can show, light and dark.
    for (let hue = 0; hue < 360; hue += 5) {
      for (const chroma of [0, 0.01, 0.04, 0.08, 0.12, 0.18, 0.3]) {
        for (const lightness of [0.3, 0.6, 0.9]) {
          const seed = { l: lightness, c: chroma, h: hue }
          const { fill, on, onBlack, onWhite, soft } = Palette.like(seed)
          const at = `hue ${hue}, chroma ${chroma}, lightness ${lightness}`
          assert.isAtMost(fill.c, Math.min(chroma, Palette.strongest) + 0.0001, at)
          assert.isAtLeast(Palette.contrast(on, fill), Palette.readable, at)
          assert.isAtLeast(Palette.contrast(soft, fill), Palette.readable, `${at}, muted text`)
          assert.isAtLeast(Palette.contrast(onWhite, Palette.white), Palette.readable, `${at} on the white`)
          assert.isAtLeast(Palette.contrast(onBlack, Palette.black), Palette.readable, `${at} on the black`)
        }
      }
    }
  })

  it("makes a palette like a colour of its own the same as that colour's, whatever its lightness", () => {
    // How light the given colour is is not taken: only its hue and its chroma.
    const one = Palette.like({ l: 0.3, c: 0.15, h: 200 })
    const other = Palette.like({ l: 0.9, c: 0.15, h: 200 })
    assert.strictEqual(Palette.hex(one.fill), Palette.hex(other.fill))
    // A colour with all the chroma there is gives the palette's own.
    assert.strictEqual(
      Palette.hex(Palette.like({ l: 0.5, c: 0.4, h: Palette.hues.blue }).fill),
      Palette.hex(Palette.swatch(Palette.hues.blue).fill)
    )
    // And a grey gives the greys.
    assert.strictEqual(
      Palette.hex(Palette.like(Palette.oklch("#777") ?? Palette.black).fill),
      Palette.hex(Palette.swatch(0, 0).fill)
    )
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

  it("tints the grounds of a theme with its hue, and keeps every colour readable on them, whatever the hue", () => {
    const tint = (ground: Palette.Oklch, text: Palette.Oklch) => Palette.between(ground, text, Palette.tinted)
    const palette = [...Object.values(Palette.hues).map((hue) => Palette.swatch(hue)), Palette.swatch(0, 0)]
    for (const hue of Array.makeBy(72, (step) => step * 5)) {
      const theme = Palette.themed({ l: 0.6, c: Palette.strongest, h: hue })
      const { black, white } = theme.grounds
      // In colour, but faintly: the hue is there, and it is not a colour of its own.
      assert.isAbove(white.c, 0.002, `hue ${hue}: the white has the hue`)
      assert.isAtMost(white.c, Palette.faint + 0.0001, `hue ${hue}: the white is faint`)
      assert.isAbove(black.c, 0.002, `hue ${hue}: the black has the hue`)
      assert.isAtMost(black.c, Palette.faint + 0.0001, `hue ${hue}: the black is faint`)
      // Never darker than the neutral white, never lighter than the neutral black.
      assert.isAtLeast(
        Palette.contrast(white, Palette.black),
        Palette.contrast(Palette.white, Palette.black),
        `hue ${hue}`
      )
      assert.isAtLeast(
        Palette.contrast(black, Palette.white),
        Palette.contrast(Palette.black, Palette.white),
        `hue ${hue}`
      )
      // The theme's own colours, on its own grounds and on surfaces tinted from them.
      const { accent } = theme
      assert.isAtLeast(Palette.contrast(accent.on, accent.fill), Palette.readable, `hue ${hue}: on the accent`)
      assert.isAtLeast(Palette.contrast(accent.soft, accent.fill), Palette.readable, `hue ${hue}: muted on the accent`)
      assert.isAtLeast(Palette.contrast(accent.onWhite, tint(white, black)), Palette.readable, `hue ${hue}`)
      assert.isAtLeast(Palette.contrast(accent.onBlack, tint(black, white)), Palette.readable, `hue ${hue}`)
      assert.isAtLeast(Palette.contrast(theme.softOnWhite, tint(white, black)), Palette.readable, `hue ${hue}`)
      assert.isAtLeast(Palette.contrast(theme.softOnBlack, tint(black, white)), Palette.readable, `hue ${hue}`)
      assert.isAtLeast(Palette.contrast(theme.wrongOnWhite, tint(white, black)), Palette.readable, `hue ${hue}`)
      assert.isAtLeast(Palette.contrast(theme.wrongOnBlack, tint(black, white)), Palette.readable, `hue ${hue}`)
      // The accent stays vivid: the grounds are faint, what is active is not.
      assert.isAtLeast(accent.fill.c, 0.14, `hue ${hue}: the accent is vivid`)
      // The colours of the palette are worked out on the neutrals, and are as readable on these.
      for (const mark of palette) {
        assert.isAtLeast(Palette.contrast(mark.onWhite, tint(white, black)), Palette.readable, `hue ${hue}`)
        assert.isAtLeast(Palette.contrast(mark.onBlack, tint(black, white)), Palette.readable, `hue ${hue}`)
        assert.isAtLeast(
          Palette.contrast(mark.on === Palette.white ? white : black, mark.fill),
          Palette.readable,
          `hue ${hue}: on a block of the palette`
        )
      }
    }
    // A grey gives the neutrals, and so does a colour with no chroma to give.
    assert.deepStrictEqual(Palette.grounds({ l: 0.5, c: 0, h: 0 }), Palette.neutral)
  })

  it("registers every colour a theme sets, so the root has them too", () => {
    const registered = (name: string, value: string) =>
      assert.include(css, `@property --s-${name} { syntax: "<color>"; inherits: true; initial-value: ${value}; }`)
    registered("white", `oklch(${Palette.white.l} ${Palette.white.c} ${Palette.white.h})`)
    registered("black", `oklch(${Palette.black.l} ${Palette.black.c} ${Palette.black.h})`)
    registered("soft-on-white", Palette.hex(Palette.muted(Palette.black, Palette.white)))
    registered("soft-on-black", Palette.hex(Palette.muted(Palette.white, Palette.black)))
    registered("wrong-on-white", Palette.hex(Palette.swatch(Palette.hues.red).onWhite))
    registered("wrong-on-black", Palette.hex(Palette.swatch(Palette.hues.red).onBlack))
    // A theme changes the colours at once: nothing fades.
    assert.notInclude(css, "transition-property: --s-")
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

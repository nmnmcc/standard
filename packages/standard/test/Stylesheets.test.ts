import { assert, describe, it } from "@effect/vitest"

/**
 * The tests here keep each thing the stylesheets do in one place. A case
 * that comes up in many components, such as a label, the room round a line
 * in a control, or the colours of a ground, is made once, and every
 * component that has the case uses that one. A second copy would be free to
 * go its own way, and then two things that are the same would not look the
 * same.
 */

/** Every stylesheet of the package, by file, with each rule on one line. */
const sheets = Object.entries(
  import.meta.glob("../src/**/*.module.css", { query: "?raw", import: "default", eager: true })
).map(([file, sheet]) => ({ file: file.replace("../src/", ""), css: String(sheet).replace(/\s+/g, " ") }))

/** The files in which something is written. */
const filesWith = (pattern: RegExp): ReadonlyArray<string> =>
  sheets.filter(({ css }) => pattern.test(css)).map(({ file }) => file)

describe("Stylesheets", () => {
  it("make each case in one place", () => {
    const once: ReadonlyArray<readonly [string, RegExp, string]> = [
      // The type of a label, a caption and a heading is in the text's roles; a component gives the role's class.
      ["the type of a label", /letter-spacing: 0\.08em/, "standard/text/text.module.css"],
      ["the type of a caption", /font-size: 0\.875rem; line-height: 1\.5rem;/, "standard/text/text.module.css"],
      ["the type of a heading", /font-size: 1\.5rem; line-height: 2rem;/, "standard/text/text.module.css"],
      // The room over and under a line in a control a finger high.
      ["the inset of a line", /var\(--s-target\) - 1\.5rem/, "standard/page/page.module.css"],
      // The colours that can be read on a ground are worked out on every element, from what it has.
      ["what can be read on a ground", /var\(--s-accent-on-black\)/, "standard/tokens/tokens.module.css"],
      // The ratio of a picture or a place is a token, as a span and a gap are.
      ["a ratio", /aspect-ratio: \d+ \/ \d+|--s-ratio: /, "standard/tokens/tokens.module.css"],
      // The arrow is drawn once; a trail, a disclosure and a popover put the arrow itself in.
      ["the shape of the arrow", /clip-path: polygon\(/, "ui/arrow/arrow.module.css"],
      // Waiting, in a skeleton and in a progress bar, is one block that runs.
      ["a block that runs", /inset-inline-start: -30%/, "ui/control/control.module.css"],
      // The line and the rules of a chart, of lines or of a radar.
      ["the line of a chart", /stroke-linejoin: miter/, "ui/plot/plot.module.css"],
      // The veil behind what is in front of the page, a dialog or the navigator's list of pages.
      ["the veil", /var\(--s-paper\) 50%/, "ui/modal/modal.module.css"]
    ]
    for (const [what, pattern, file] of once) {
      assert.deepStrictEqual(filesWith(pattern), [file], `${what} is made in ${file} only`)
    }
  })

  it("make a ground's colours one way", () => {
    // A surface on the page's own ground is `tone-paper` with its own step; a block of colour is `tone-accent`. Nothing sets the rest of a ground's colours by hand.
    for (const property of ["--s-read", "--s-muted", "--s-wrong", "--s-flat", "--s-dark"]) {
      assert.deepStrictEqual(
        filesWith(new RegExp(`${property}: `)).filter((file) => file !== "standard/page/page.module.css"),
        ["standard/tokens/tokens.module.css"],
        `${property} is set by the tokens only`
      )
    }
    // Actions step towards the text of their surface, and away from it on a block of colour: one rule says so.
    assert.deepStrictEqual(filesWith(/--s-ui-step: /), ["ui/control/control.module.css"])
  })

  it("take a class of another stylesheet from the builder, not by composing it", () => {
    // `composes` from another file puts that file's rules in again where it is used, and they then come after the rules that were to change them.
    assert.deepStrictEqual(filesWith(/composes:/), [])
  })
})

/**
 * The app's own colour: the accent of every page and region that is not
 * given one of the palette, worked out from any colour.
 *
 * @since 0.6.0
 */
import { HtmlHead } from "effect/ui/html"
import { hex, like, type Oklch, oklch, type Swatch } from "../colour/colour.ts"
import type { Hex } from "./tokens.ts"

const written = (colour: Oklch): string => `oklch(${colour.l} ${colour.c} ${colour.h})`

/**
 * The stylesheet that sets the accent to a swatch, on the root. It is in no
 * layer, so it comes before the initial value; a page or a region given a
 * colour of the palette still takes that one, as it is set on the page or
 * the region itself.
 */
export const sheet = (swatch: Swatch): string =>
  `:root{--s-accent:${hex(swatch.fill)};--s-on-accent:${written(swatch.on)};--s-accent-soft:${hex(
    swatch.soft
  )};--s-accent-on-white:${hex(swatch.onWhite)};--s-accent-on-black:${hex(swatch.onBlack)}}`

/** The stylesheets last made, by code: a view runs again at every change, and the algorithm takes about a millisecond. */
const made = new Map<string, string>()
const kept = 32

const sheetOf = (code: string): string => {
  const key = code.toLowerCase()
  const found = made.get(key)
  if (found !== undefined) {
    return found
  }
  const colour = oklch(key)
  const text = colour === undefined ? "" : sheet(like(colour))
  if (made.size >= kept) {
    const oldest = made.keys().next()
    if (oldest.done !== true) {
      made.delete(oldest.value)
    }
  }
  made.set(key, text)
  return text
}

/**
 * The app's own colour, for the `head` of its root component:
 * `head: () => [Standard.accent("#0a7cff")]`.
 *
 * Only the hue of the colour and how much chroma it has are taken. How
 * light the accent is, what is written on it, and the colour as text on
 * paper and on ink are worked out by `Palette.like`, so all of it is
 * readable at 4.5 to 1, whatever the colour.
 *
 * It is a stylesheet in the document's head, not a style on an element, so
 * a Content Security Policy that allows no inline style still lets it in:
 * `effect/ui` gives it the nonce of the page, on the server and in the
 * browser. It can change while the app runs, as a model changes.
 *
 * Give it once, at the root. A page or a region given a colour of the
 * palette (`accent: "blue"`) takes that colour, not this one. A code that is
 * not a hex code changes nothing.
 */
export const accent = (code: Hex): HtmlHead.Style => HtmlHead.style(sheetOf(code), { key: "s-accent" })

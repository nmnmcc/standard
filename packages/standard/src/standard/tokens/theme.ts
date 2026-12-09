/**
 * The app's theme: one colour, and every colour of the page worked out
 * from it.
 *
 * @since 0.6.0
 */
import { HtmlHead } from "effect/ui/html"
import { hex, type Oklch, oklch, type Theme, themed } from "../colour/colour.ts"
import type { Hex } from "./tokens.ts"

const written = (colour: Oklch): string => `oklch(${colour.l} ${colour.c} ${colour.h})`

/**
 * The stylesheet that sets every colour of a theme. It is in no layer, so it
 * comes before the values the stylesheets of the language give. It is set
 * on the root, for what is behind the page, and on the page itself, which
 * gives the neutrals their values.
 *
 * `seed` is the colour the theme was made from. The page keeps it, so that
 * the colours of what is on it can be mixed with it in the browser.
 */
export const sheet = (theme: Theme, seed?: Oklch): string =>
  `:root,.s-page{${seed === undefined ? "" : `--s-seed:${written(seed)};`}--s-white:${written(
    theme.grounds.white
  )};--s-black:${written(theme.grounds.black)};--s-soft-on-white:${hex(theme.softOnWhite)};--s-soft-on-black:${hex(
    theme.softOnBlack
  )};--s-wrong-on-white:${hex(theme.wrongOnWhite)};--s-wrong-on-black:${hex(theme.wrongOnBlack)};--s-accent:${hex(
    theme.accent.fill
  )};--s-on-accent:${written(theme.accent.on)};--s-accent-soft:${hex(theme.accent.soft)};--s-accent-on-white:${hex(
    theme.accent.onWhite
  )};--s-accent-on-black:${hex(theme.accent.onBlack)}}`

/**
 * The themes last made, by colour. A view runs again at every change, the
 * colour of the page can change as it is scrolled, and the algorithm takes
 * a few milliseconds. A colour is rounded first: to a degree of hue and a
 * step of chroma no eye can tell apart.
 */
const made = new Map<string, Theme>()
const kept = 128

export const themeOf = (colour: Oklch, ground: Oklch = colour): Theme => {
  const rounded = { l: 0.6, c: Math.round(colour.c * 200) / 200, h: Math.round(colour.h) % 360 }
  // The grounds have little chroma, and are rounded finer.
  const under = { l: 0.6, c: Math.round(Math.min(ground.c, 0.1) * 1000) / 1000, h: Math.round(ground.h) % 360 }
  const key = `${rounded.c} ${rounded.h} ${under.c} ${under.h}`
  const found = made.get(key)
  if (found !== undefined) {
    return found
  }
  const theme = themed(rounded, under)
  if (made.size >= kept) {
    const oldest = made.keys().next()
    if (oldest.done !== true) {
      made.delete(oldest.value)
    }
  }
  made.set(key, theme)
  return theme
}

const sheetOf = (code: string): string => {
  const colour = oklch(code)
  return colour === undefined ? "" : sheet(themeOf(colour), colour)
}

/**
 * The app's theme, for the `head` of its root component:
 * `head: () => [Standard.theme("#0a7cff")]`.
 *
 * An app has one theme, and one colour in it: the accent. Every page,
 * region and group of the navigator is in it. It is everywhere, faintly:
 * the paper, the ink and every surface take its hue. What is active is a
 * block of it at full strength. From the one colour given,
 * `Palette.themed` works out the rest: the paper and the ink, muted text
 * and the red of an error on each, how light the block of the accent is,
 * what is written on it, and the accent as text on paper and on ink. Only
 * the hue of the colour and how much chroma it has are taken, so all of it
 * is readable at 4.5 to 1, whatever the colour. With no theme, the accent
 * is the red, on neutral paper and ink.
 *
 * A picture given `sample` gives the page its colour, turned towards this
 * one, while it counts: see `s.image`.
 *
 * It is a stylesheet in the document's head, not a style on an element, so
 * a Content Security Policy that allows no inline style still lets it in:
 * `effect/ui` gives it the nonce of the page, on the server and in the
 * browser. It can change while the app runs, as a model changes.
 *
 * Give it once, at the root. A code that is not a hex code changes nothing.
 */
export const theme = (code: Hex): HtmlHead.Style => HtmlHead.style(sheetOf(code), { key: "s-theme" })

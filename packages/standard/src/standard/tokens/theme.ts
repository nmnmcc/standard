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

/** How the stylesheet of a theme starts. By this it is known in the head of a document, among other stylesheets. */
export const start = ":root,.s-page{--s-white:"

/**
 * The stylesheet that sets every colour of a theme. It is in no layer, so it
 * comes before the values the stylesheets of the language give. It is set
 * on the root, for what is behind the page, and on the page itself, which
 * gives the neutrals their values.
 */
export const sheet = (theme: Theme): string =>
  `${start}${written(
    theme.grounds.white
  )};--s-black:${written(theme.grounds.black)};--s-soft-on-white:${hex(theme.softOnWhite)};--s-soft-on-black:${hex(
    theme.softOnBlack
  )};--s-wrong-on-white:${hex(theme.wrongOnWhite)};--s-wrong-on-black:${hex(theme.wrongOnBlack)};--s-accent:${hex(
    theme.accent.fill
  )};--s-on-accent:${written(theme.accent.on)};--s-accent-soft:${hex(theme.accent.soft)};--s-accent-on-white:${hex(
    theme.accent.onWhite
  )};--s-accent-on-black:${hex(theme.accent.onBlack)}}`

/**
 * The themes last made, by code. A view runs again at every change, and
 * the algorithm takes a few milliseconds.
 */
const made = new Map<string, string>()
const kept = 32

const sheetOf = (code: string): string => {
  const key = code.toLowerCase()
  const found = made.get(key)
  if (found !== undefined) {
    return found
  }
  const colour = oklch(key)
  const text = colour === undefined ? "" : sheet(themed(colour))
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
 * The app's theme, for the `head` of its root component:
 * `head: () => [Standard.theme("#0a7cff")]`.
 *
 * An app has one theme, and one colour in it: the accent. Every page,
 * region and place of the navigator is in it. It is everywhere, faintly:
 * the paper, the ink and every surface take its hue. What is active is a
 * block of it at full strength. From the one colour given,
 * `Palette.themed` works out the rest: the paper and the ink, muted text
 * and the red of an error on each, how light the block of the accent is,
 * what is written on it, and the accent as text on paper and on ink. Only
 * the hue of the colour and how much chroma it has are taken, so all of it
 * is readable at 4.5 to 1, whatever the colour. With no theme, the accent
 * is the red, on neutral paper and ink.

 *
 * It is a stylesheet in the document's head, not a style on an element, so
 * a Content Security Policy that allows no inline style still lets it in:
 * `effect/ui` gives it the nonce of the page, on the server and in the
 * browser. A page with such a policy and no nonce, as a page of plain
 * files has, would have the stylesheet turned away. There `s.page` takes
 * what the stylesheet says and gives it to the document as a stylesheet
 * made by script, which the policy allows. It can change while the app
 * runs, as a model changes.
 *
 * Give it once, at the root. A code that is not a hex code changes nothing.
 */
export const theme = (code: Hex): HtmlHead.Style => HtmlHead.style(sheetOf(code), { key: "s-theme" })

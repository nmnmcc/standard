/**
 * The colour of the page, in the browser: the theme's own colour, mixed with
 * the colours of what is on the page that the app has said to sample.
 *
 * @since 0.6.0
 */
import { Effect, Schema, Stream } from "effect"
import { Component, Mount } from "effect/ui"
import { dominant, hues, mix, type Oklch, type Sample, strongest } from "../colour/colour.ts"
import { sheet, themeOf } from "./theme.ts"

/**
 * When a sampled thing counts. `visible`: while it is in the window, for as
 * much of the window as it fills, so the colour changes as the page is
 * scrolled. `mounted`: for as long as it is on the page, as much as a thing
 * that fills the window.
 */
export const When = Schema.Literals(["visible", "mounted"])
export type When = typeof When.Type

/** The accent of an app with no theme: the red. Its grounds have no colour. */
const red: Oklch = { l: 0.6, c: strongest, h: hues.red }
const none: Oklch = { l: 0.6, c: 0, h: 0 }

/** What is sampled now, by the element it was taken from. */
const samples = new Map<Element, Sample>()

/** The stylesheet the samples write. It is made by the script, not put in the document, so a Content Security Policy has nothing to refuse. */
let written: CSSStyleSheet | undefined
let frame: number | undefined
let watcher: MutationObserver | undefined

/** What the colour of the page needs from the browser. A browser without it keeps the theme as it is. */
const able = (): boolean =>
  typeof document !== "undefined" &&
  "adoptedStyleSheets" in document &&
  typeof CSSStyleSheet !== "undefined" &&
  "replaceSync" in CSSStyleSheet.prototype &&
  typeof IntersectionObserver !== "undefined" &&
  typeof MutationObserver !== "undefined"

/** The colour the theme was made from, as the page keeps it: `oklch(l c h)`. Nothing, for an app with no theme. */
const seed = (): Oklch | undefined => {
  const found = /oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)/.exec(
    getComputedStyle(document.documentElement).getPropertyValue("--s-seed")
  )
  return found === null ? undefined : { l: Number(found[1]), c: Number(found[2]), h: Number(found[3]) }
}

const write = () => {
  frame = undefined
  if (samples.size === 0) {
    // Nothing is sampled: the theme in the head is the colour of the page again.
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((one) => one !== written)
    watcher?.disconnect()
    watcher = undefined
    return
  }
  const own = written ?? new CSSStyleSheet()
  written = own
  const theme = seed()
  const { accent, ground } = mix(theme ?? red, [...samples.values()], theme ?? none)
  own.replaceSync(sheet(themeOf(accent, ground)))
  if (!document.adoptedStyleSheets.includes(own)) {
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, own]
  }
  // The theme in the head can change while there are samples: mix them with the new one.
  if (watcher === undefined) {
    watcher = new MutationObserver(later)
    watcher.observe(document.head, { childList: true, subtree: true, characterData: true })
  }
}

/** Once a frame at most, however many samples change in it. */
const later = () => {
  frame ??= requestAnimationFrame(write)
}

/** A picture, made small. Its colours are all that is wanted, and a few hundred pixels have them. */
const side = 24

/** The colour of a picture that has loaded, or nothing if the browser may not read it. */
const read = (picture: HTMLImageElement): Oklch | undefined => {
  const canvas = document.createElement("canvas")
  canvas.width = side
  canvas.height = side
  const context = canvas.getContext("2d", { willReadFrequently: true })
  if (context === null) return undefined
  try {
    context.drawImage(picture, 0, 0, side, side)
    return dominant(context.getImageData(0, 0, side, side).data)
  } catch {
    // A picture from another origin that did not say it may be read.
    return undefined
  }
}

/**
 * Reads a picture's colour, and gives it to `found`. A picture from another
 * origin can be read only with its leave (CORS): it is loaded again, asking
 * for that, and the picture on the page is left as it is. Without leave it
 * is not sampled.
 */
const colourOf = (picture: HTMLImageElement, found: (colour: Oklch) => void): (() => void) => {
  const direct = read(picture)
  if (direct !== undefined) {
    found(direct)
    return () => {}
  }
  const copy = new Image()
  copy.crossOrigin = "anonymous"
  const loaded = () => {
    const colour = read(copy)
    if (colour !== undefined) found(colour)
  }
  copy.addEventListener("load", loaded, { once: true })
  copy.src = picture.currentSrc || picture.src
  return () => {
    copy.removeEventListener("load", loaded)
    copy.src = ""
  }
}

/** Samples a picture for as long as it is on the page, and stops when it goes. */
const watch = (element: HTMLElement, when: When): (() => void) => {
  if (!able() || !(element instanceof HTMLImageElement)) return () => {}
  let colour: Oklch | undefined
  let weight = when === "mounted" ? 1 : 0
  let stopReading = () => {}
  const update = () => {
    if (colour === undefined || weight <= 0) samples.delete(element)
    else samples.set(element, { colour, weight })
    later()
  }
  // Again whenever the picture loads: with `srcset`, the browser may load another width of it.
  const loaded = () => {
    stopReading()
    stopReading = colourOf(element, (found) => {
      colour = found
      update()
    })
  }
  element.addEventListener("load", loaded)
  if (element.complete && element.naturalWidth > 0) loaded()
  const seen =
    when === "visible"
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              const room = (entry.rootBounds?.width ?? innerWidth) * (entry.rootBounds?.height ?? innerHeight)
              weight = room > 0 ? Math.min(1, (entry.intersectionRect.width * entry.intersectionRect.height) / room) : 0
            }
            update()
          },
          { threshold: Array.from({ length: 21 }, (_, step) => step / 20) }
        )
      : undefined
  seen?.observe(element)
  return () => {
    element.removeEventListener("load", loaded)
    stopReading()
    seen?.disconnect()
    samples.delete(element)
    later()
  }
}

/**
 * Samples the picture it is on: its colour is mixed into the colour of the
 * page, for as long as `when` says, and taken out again after.
 */
export const SampleColour = Mount.make(
  "SampleColour",
  { args: { when: When } },
  (element: HTMLElement, _args, changes) =>
    changes.pipe(
      Stream.switchMap(({ when }) =>
        Stream.callback<void>(() =>
          Effect.acquireRelease(
            Effect.sync(() => watch(element, when)),
            (stop) => Effect.sync(stop)
          )
        )
      ),
      Stream.runDrain,
      Effect.as(Component.noop)
    )
)

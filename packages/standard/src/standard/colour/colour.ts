/**
 * How the colours are made.
 *
 * A colour of the palette is not picked by eye: it is worked out from a hue,
 * so that whatever the hue, a block of it is vivid and whatever is written
 * on it or in it can be read. The stylesheet holds what this module gives
 * for the hues of the palette, and the tests check that it does, and check
 * the guarantees below for every hue there is.
 *
 * It works in OKLCH, where lightness, chroma and hue can each be changed
 * without changing the others, and it measures readability by the contrast
 * ratio of WCAG 2: 4.5 to 1, the ratio required for body text.
 *
 * @since 0.4.0
 */

/** A colour as lightness (0 to 1), chroma (0 to about 0.4) and hue (degrees). */
export interface Oklch {
  readonly l: number
  readonly c: number
  readonly h: number
}

/** The contrast every piece of text is given against what it is on. */
export const readable = 4.5

/**
 * The most chroma a colour is given. Past it the primaries of a screen
 * glare: a flat colour should look printed, not lit.
 */
export const strongest = 0.22

/** How much more chroma a block must gain by carrying ink before it gives up carrying paper. */
export const gain = 0.02

/** How far a surface on a ground may be tinted towards the text, as a card or a pressed control is. Text is readable on that too. */
export const tinted = 0.12

/**
 * The two neutrals, black and white. In the light scheme they are what is
 * printed and what it is printed on, ink and paper; in the dark scheme they
 * swap places.
 */
export const black: Oklch = { l: 0.16, c: 0, h: 0 }
export const white: Oklch = { l: 0.985, c: 0.003, h: 95 }

type Rgb = readonly [number, number, number]

/** Linear-light sRGB, which may be outside 0 to 1: then the screen can't show the colour. */
const linear = ({ c, h, l }: Oklch): Rgb => {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const long = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const medium = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const short = (l - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * long - 3.3077115913 * medium + 0.2309699292 * short,
    -1.2684380046 * long + 2.6097574011 * medium - 0.3413193965 * short,
    -0.0041960863 * long - 0.7034186147 * medium + 1.707614701 * short
  ]
}

const shown = (colour: Oklch): boolean => linear(colour).every((channel) => channel >= -0.0001 && channel <= 1.0001)

const clamp = (value: number): number => Math.min(1, Math.max(0, value))

/** The colour as it is written for a screen: `#rrggbb`. */
export const hex = (colour: Oklch): string =>
  `#${linear(colour)
    .map((channel) => {
      const value = clamp(channel)
      const encoded = value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055
      return Math.round(encoded * 255)
        .toString(16)
        .padStart(2, "0")
    })
    .join("")}`

/**
 * The colour a hex code stands for, `#rgb` or `#rrggbb`, or nothing if the
 * text is not one. `hex` goes the other way.
 */
export const oklch = (code: string): Oklch | undefined => {
  const digits = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(code)?.[1]
  if (digits === undefined) {
    return undefined
  }
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join("") : digits
  const [red, green, blue] = [0, 2, 4].map((at) => parseInt(full.slice(at, at + 2), 16))
  return fromBytes(red ?? 0, green ?? 0, blue ?? 0)
}

/** A byte of sRGB as linear light. */
const decoded = (byte: number): number => {
  const encoded = byte / 255
  return encoded <= 0.04045 ? encoded / 12.92 : ((encoded + 0.055) / 1.055) ** 2.4
}

/** The colour of three bytes of sRGB, each 0 to 255, as a screen or a picture gives them. */
const fromBytes = (red: number, green: number, blue: number): Oklch => {
  const r = decoded(red)
  const g = decoded(green)
  const b = decoded(blue)
  const long = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const medium = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const short = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const l = 0.2104542553 * long + 0.793617785 * medium - 0.0040720468 * short
  const x = 1.9779984951 * long - 2.428592205 * medium + 0.4505937099 * short
  const y = 0.0259040371 * long + 0.7827717662 * medium - 0.808675766 * short
  const c = Math.hypot(x, y)
  // A grey has no hue: what is left of one is only rounding.
  return c < 0.0001 ? { l, c: 0, h: 0 } : { l, c, h: ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360 }
}

/** How light a colour is to the eye, as WCAG measures it, from the colour a screen actually shows. */
const luminance = (colour: Oklch): number => {
  const [red, green, blue] = linear(colour).map(clamp)
  return 0.2126 * (red ?? 0) + 0.7152 * (green ?? 0) + 0.0722 * (blue ?? 0)
}

/** The contrast ratio of two colours, from 1 (the same) to 21 (black on white). */
export const contrast = (one: Oklch, other: Oklch): number => {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b)
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05)
}

/** The colour a part of the way from one to another, in a straight line through the colour space. */
export const between = (from: Oklch, to: Oklch, part: number): Oklch => {
  const point = (colour: Oklch) =>
    [
      colour.l,
      colour.c * Math.cos((colour.h * Math.PI) / 180),
      colour.c * Math.sin((colour.h * Math.PI) / 180)
    ] as const
  const [l1, a1, b1] = point(from)
  const [l2, a2, b2] = point(to)
  const a = a1 + (a2 - a1) * part
  const b = b1 + (b2 - b1) * part
  return { l: l1 + (l2 - l1) * part, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }
}

/** The most chroma a screen can show at a lightness and a hue, up to a limit. */
const fullest = (l: number, h: number, limit: number): Oklch => {
  const search = (low: number, high: number, steps: number): number =>
    steps === 0
      ? low
      : shown({ l, c: (low + high) / 2, h })
        ? search((low + high) / 2, high, steps - 1)
        : search(low, (low + high) / 2, steps - 1)
  return { l, c: shown({ l, c: limit, h }) ? limit : search(0, limit, 20), h }
}

/** Every lightness tried, from dark to light. */
const steps: ReadonlyArray<number> = Array.from({ length: 321 }, (_, index) => 0.18 + index * 0.0025)

/** The better of two colours: the one with more chroma, and of two with the same, the one `prefer` says. */
const better =
  (prefer: "lighter" | "darker") =>
  (best: Oklch | undefined, next: Oklch): Oklch =>
    best === undefined ||
    next.c > best.c + 0.0005 ||
    (Math.abs(next.c - best.c) <= 0.0005 && (prefer === "lighter") === next.l > best.l)
      ? next
      : best

/** The most vivid colour of a hue that `on` can be read on, or that can be read on `on`. */
const vivid = (h: number, limit: number, on: Oklch, prefer: "lighter" | "darker"): Oklch =>
  steps
    .map((l) => fullest(l, h, limit))
    .filter((colour) => contrast(colour, on) >= readable)
    .reduce<Oklch | undefined>(better(prefer), undefined) ?? on

/** What a ground looks like where it is tinted towards its text. */
const surface = (ground: Oklch, text: Oklch): Oklch => between(ground, text, tinted)

/** Text taken as far towards its ground as it can go and still be readable on it, tinted or not: for muted text. */
export const muted = (text: Oklch, ground: Oklch): Oklch =>
  Array.from({ length: 101 }, (_, index) => between(text, ground, index / 100))
    .filter((colour) => contrast(colour, ground) >= readable && contrast(colour, surface(ground, text)) >= readable)
    .at(-1) ?? text

/** What the algorithm gives for a hue. */
export interface Swatch {
  /** A block of the colour. */
  readonly fill: Oklch
  /** What is written on the block: the black or the white. */
  readonly on: Oklch
  /** Muted text, written on the block. */
  readonly soft: Oklch
  /** The colour as text or a thin mark, on the white. */
  readonly onWhite: Oklch
  /** The colour as text or a thin mark, on the black. */
  readonly onBlack: Oklch
}

/** The two grounds everything is set on: the paper and the ink of the light scheme, which swap places in the dark. */
export interface Grounds {
  /** The light one. */
  readonly white: Oklch
  /** The dark one. */
  readonly black: Oklch
}

/** The two neutrals, with no hue: the grounds of an app with no theme. */
export const neutral: Grounds = { white, black }

/** The colour of a hue as text or a thin mark: the most vivid that can be read on each ground, and on a surface tinted from it. */
const asText = (h: number, chroma: number, set: Grounds): Pick<Swatch, "onWhite" | "onBlack"> => ({
  onWhite: vivid(h, chroma, surface(set.white, set.black), "lighter"),
  onBlack: vivid(h, chroma, surface(set.black, set.white), "darker")
})

/**
 * The colours of a hue. `chroma` is the most it may have: leave it out for
 * a colour, pass 0 for a grey. `grounds` are what it is set on: left out,
 * the neutral white and black.
 *
 * 1. The block. Of every lightness, at the most chroma a screen can show
 *    there, take the most vivid colour that paper can be read on, and the
 *    most vivid that ink can be read on. The more vivid of the two is the
 *    block, and what can be read on it is what it carries. Where the two
 *    are equally vivid, it carries paper. So a hue that is only itself
 *    when light, as yellow is, is light and carries black, and one that is
 *    itself when deep, as blue is, is deep and carries paper.
 * 2. The colour as text. On the white ground, the most vivid colour of the
 *    hue that can be read there; on the black, the same. Neither has to be
 *    the block's colour.
 * 3. Muted text is the text's colour taken towards the ground, as far as
 *    it can go and still be read.
 *
 * So for any hue: the block has all the chroma its lightness allows,
 * text on it reaches 4.5 to 1, and so does the colour as text on the white
 * ground and on the black one.
 */
export const swatch = (h: number, chroma: number = strongest, set: Grounds = neutral): Swatch => {
  const light = vivid(h, chroma, set.black, "darker")
  const dark = vivid(h, chroma, set.white, "lighter")
  const carriesPaper = light.c <= dark.c + gain
  const fill = carriesPaper ? dark : light
  const on = carriesPaper ? set.white : set.black
  return { fill, on, soft: muted(on, fill), ...asText(h, chroma, set) }
}

/**
 * The colours of a palette like a given colour: of its hue, and with no
 * more chroma than it has. How light it is is not taken: the algorithm
 * picks that, as it does for every hue, so that everything stays readable.
 * A grey gives the greys.
 */
export const like = (colour: Oklch, set: Grounds = neutral): Swatch =>
  swatch(colour.h, Math.min(colour.c, strongest), set)

/**
 * How much chroma the grounds of a theme are given. Enough that the hue is
 * everywhere, in the paper, the ink and every surface; not so much that it
 * is a colour of its own. What is active is a block of the accent, at all
 * its chroma, and is still the one thing in colour.
 */
export const faint = 0.016

/**
 * The grounds of a colour: the white and the black, given its hue at a
 * faint chroma. A colour with less chroma than that gives them less, and a
 * grey gives the neutrals.
 *
 * The white is never darker than the neutral white, and the black never
 * lighter than the neutral black, to the eye. So what can be read on the
 * neutrals can be read on these: the colours of the palette, which are
 * worked out for the neutrals, stay readable in any theme.
 */
export const grounds = (colour: Oklch): Grounds => {
  const chroma = Math.min(colour.c, faint)
  if (chroma < 0.0005) {
    return neutral
  }
  const lightest = luminance(white)
  const darkest = luminance(black)
  const paper = Array.from({ length: 61 }, (_, index) => fullest(white.l + index * 0.00025, colour.h, chroma)).find(
    (candidate) => luminance(candidate) >= lightest
  )
  const ink = Array.from({ length: 61 }, (_, index) => fullest(black.l - index * 0.001, colour.h, chroma)).find(
    (candidate) => luminance(candidate) <= darkest
  )
  return { white: paper ?? white, black: ink ?? black }
}

/** Everything a theme sets, worked out from its one colour. */
export interface Theme {
  /** The grounds, in the hue of the colour. */
  readonly grounds: Grounds
  /** The accent: the block of what is active, and the colour as text. */
  readonly accent: Swatch
  /** Muted text on the white ground, and on the black. */
  readonly softOnWhite: Oklch
  readonly softOnBlack: Oklch
  /** The red as text on each ground: what says that something is wrong. */
  readonly wrongOnWhite: Oklch
  readonly wrongOnBlack: Oklch
}

/**
 * The theme of a colour. The grounds take its hue at a faint chroma, and
 * the accent is `like` the colour, worked out on those grounds. Muted text
 * and the red that says something is wrong are worked out on them too.
 *
 * `ground` is the colour the grounds are given, when it is not the
 * accent's: the colour of a page follows its content by degrees in its
 * grounds, and in one step in its accent (`mix`).
 */
export const themed = (colour: Oklch, ground: Oklch = colour): Theme => {
  const set = grounds(ground)
  const wrong = asText(hues.red, strongest, set)
  return {
    grounds: set,
    accent: like(colour, set),
    softOnWhite: muted(set.black, set.white),
    softOnBlack: muted(set.white, set.black),
    wrongOnWhite: wrong.onWhite,
    wrongOnBlack: wrong.onBlack
  }
}

/** A colour taken from the page, and how much it counts. */
export interface Sample {
  readonly colour: Oklch
  /** How much it counts: the share of the window it fills, or 1 for all of it. */
  readonly weight: number
}

/**
 * How much the theme's own colour counts in the colour of a page: as much
 * as a picture that fills a quarter of the window.
 */
export const keep = 0.25

/** Below this chroma a colour has too little hue to give the accent. */
const hueless = 0.04

/** The most a colour of the content is turned towards the theme's own, in degrees of hue. */
const harmony = 15

/** The colour of a page: the one its grounds are given, and the one its accent is. */
export interface Mixed {
  readonly ground: Oklch
  readonly accent: Oklch
}

/** A colour as a point: lightness, and the two axes of hue. */
const point = (colour: Oklch) => ({
  l: colour.l,
  a: colour.c * Math.cos((colour.h * Math.PI) / 180),
  b: colour.c * Math.sin((colour.h * Math.PI) / 180)
})

/**
 * The colour of a page: the theme's own colour, which counts for `keep`,
 * and the colours of what is on it, each counting for its weight.
 *
 * The grounds go by the weights, all the way: as a picture comes into the
 * window, the page takes its colour, a little and then more. What is mixed
 * is the faint tint each would give the grounds on its own, so a pale
 * picture pulls as hard as a vivid one, and the theme pulls no harder for
 * being vivid. `ground` is the theme's own: with no theme it is no colour
 * at all, and a page with no theme starts from neutral grounds. The tints
 * are mixed in a straight line through the colour space, never round the
 * circle of hues: halfway from red to teal round the circle is an orange
 * that is in neither. Where the hues do not agree the tint goes towards
 * none, so no other hue is ever seen, only a quieter one.
 *
 * The accent is one colour, and has to be a vivid one, so it can't be
 * halfway between two: the one that counts most gives it, as soon as it
 * counts more than the theme's own. A colour with too little chroma to have
 * a hue never does, so a grey photograph does not turn the accent grey. Its
 * hue is turned towards the theme's own by half the difference, and by 15
 * degrees at most: it is the content's colour, and it is the app's. And it
 * has at least the chroma of the theme's own, so the accent stays as vivid
 * as the app made it.
 */
export const mix = (base: Oklch, samples: ReadonlyArray<Sample>, ground: Oklch = base): Mixed => {
  const counted = samples.filter((sample) => sample.weight > 0)
  if (counted.length === 0) {
    return { ground, accent: base }
  }
  const all = [{ colour: ground, weight: keep }, ...counted]
  const total = all.reduce((sum, { weight }) => sum + weight, 0)
  // Each as the tint it would give on its own: its hue, at no more than the faint chroma of a ground.
  const mean = all.reduce(
    (sum, { colour, weight }) => {
      const { a, b } = point({ ...colour, c: Math.min(colour.c, faint) })
      return { a: sum.a + (a * weight) / total, b: sum.b + (b * weight) / total }
    },
    { a: 0, b: 0 }
  )
  const left = Math.hypot(mean.a, mean.b)
  const tint = {
    l: ground.l,
    c: left < 0.0001 ? 0 : left,
    h: left < 0.0001 ? ground.h : ((Math.atan2(mean.b, mean.a) * 180) / Math.PI + 360) % 360
  }
  const most = counted
    .filter((sample) => sample.weight >= keep && sample.colour.c >= hueless)
    .reduce<Sample | undefined>(
      (best, sample) => (best === undefined || sample.weight > best.weight ? sample : best),
      undefined
    )
  if (most === undefined) {
    return { ground: tint, accent: base }
  }
  const { colour } = most
  // The difference in hue, the short way round: from -180 to 180.
  const apart = ((((base.h - colour.h) % 360) + 540) % 360) - 180
  const turn = Math.sign(apart) * Math.min(Math.abs(apart) / 2, harmony)
  return { ground: tint, accent: { l: colour.l, c: Math.max(colour.c, base.c), h: (colour.h + turn + 360) % 360 } }
}

/** How many parts the circle of hues is cut into, to find the hue a picture has most of. */
const slices = 24

/**
 * The colour a picture is mostly in, from its pixels: four bytes each, red,
 * green, blue and alpha, as a canvas gives them. A pixel that is mostly
 * transparent is not counted. A pixel counts more the more chroma it has,
 * so the colour is the one the eye takes from the picture, not its average:
 * the hue that most of the colour is in, and the mean of the pixels of
 * that hue. A picture with almost no colour gives its mean grey.
 */
export const dominant = (pixels: ArrayLike<number>): Oklch | undefined => {
  const counted = Array.from({ length: Math.floor(pixels.length / 4) }, (_, index) => index * 4)
    .filter((at) => (pixels[at + 3] ?? 0) >= 128)
    .map((at) => fromBytes(pixels[at] ?? 0, pixels[at + 1] ?? 0, pixels[at + 2] ?? 0))
  if (counted.length === 0) {
    return undefined
  }
  const sliceOf = (colour: Oklch) => Math.floor(colour.h / (360 / slices)) % slices
  const coloured = counted.filter((colour) => colour.c >= hueless / 2)
  const weights = coloured.reduce(
    (sums, colour) => sums.map((sum, slice) => (slice === sliceOf(colour) ? sum + colour.c : sum)),
    Array.from({ length: slices }, () => 0)
  )
  const most = weights.reduce((best, weight, slice) => (weight > (weights[best] ?? 0) ? slice : best), 0)
  // Too little colour in the picture to say it has a hue: it is grey.
  const picked = coloured.length * 4 < counted.length ? counted : coloured.filter((colour) => sliceOf(colour) === most)
  const sum = picked.reduce(
    (total, colour) => ({
      l: total.l + colour.l,
      a: total.a + colour.c * Math.cos((colour.h * Math.PI) / 180),
      b: total.b + colour.c * Math.sin((colour.h * Math.PI) / 180)
    }),
    { l: 0, a: 0, b: 0 }
  )
  const a = sum.a / picked.length
  const b = sum.b / picked.length
  const c = Math.hypot(a, b)
  return { l: sum.l / picked.length, c, h: c < 0.0001 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 }
}

/** The hues of the palette. Grey has none: it is given no chroma. */
export const hues = { red: 28, orange: 55, yellow: 98, green: 150, teal: 200, blue: 262, purple: 305 } as const

/**
 * The classes the tokens stand for. A builder never writes a class name
 * itself: it gets the class of a token from here, or a class from its own
 * stylesheet.
 *
 * @since 0.4.0
 */
import styles from "./tokens.module.css"
import type { Align, Colour, Space, Tone } from "./tokens.ts"

/** The class a token stands for, or none when the option was left out. */
export const on = <A>(value: A | undefined, name: (value: A) => string): string | undefined =>
  value === undefined ? undefined : name(value)

/** The class that sets a ground's colours. The element paints them with `--s-bg` and `--s-fg`. */
export const tone = (name: Tone): string => styles[`tone-${name}`]

/** The class that sets `--s-accent` and `--s-on-accent` to a colour. */
export const accent = (colour: Colour): string => styles[`accent-${colour}`]

/** The class of a region whose text can be selected. No text can be, without it. */
export const selectable: string = styles.selectable

/** The class that sets `--s-gap`. */
export const gap = (space: Space): string => styles[`gap-${space}`]

/** The class that sets `--s-pad`. */
export const pad = (space: Space): string => styles[`pad-${space}`]

/** The class that sets `--s-align`. */
export const align = (name: Align): string => styles[`align-${name}`]

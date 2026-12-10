/**
 * `icon`: a pictogram.
 *
 * @since 0.4.0
 */
import { Schema } from "effect"
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./icon.module.css"

/**
 * The pictograms: a small selection from Material Symbols, in its sharp,
 * filled, bold style, under the family's own names. One that is missing is
 * added here and to the stylesheet beside this file, where a name with no
 * class doesn't compile.
 */
export const Icon = Schema.Literals([
  "menu",
  "close",
  "search",
  "add",
  "remove",
  "check",
  "edit",
  "delete",
  "more-horiz",
  "settings",
  "tune",
  "filter-list",
  "sort",
  "refresh",
  "download",
  "upload",
  "share",
  "content-copy",
  "link",
  "open-in-new",
  "info",
  "warning",
  "error",
  "check-circle",
  "help",
  "home",
  "person",
  "group",
  "mail",
  "calendar-today",
  "schedule",
  "location-on",
  "call",
  "description",
  "folder",
  "image",
  "attach-file",
  "star",
  "favorite",
  "bookmark",
  "lock",
  "visibility",
  "visibility-off",
  "notifications",
  "send",
  "print",
  "save",
  "language",
  "palette",
  "code",
  "menu-book",
  "grid-view",
  "dashboard",
  "widgets",
  "title",
  "layers",
  "touch-app",
  "animation",
  "map",
  "explore",
  "flag",
  "bolt",
  "keyboard",
  "verified",
  "account-balance",
  "credit-card",
  "payments",
  "savings",
  "swap-horiz",
  "receipt-long",
  "account-balance-wallet",
  "logout",
  "shield",
  "ac-unit",
  "bar-chart",
  "contactless",
  "shopping-cart",
  "restaurant",
  "directions-bus",
  "storefront",
  "work",
  "key",
  "public",
  "pause",
  "play-arrow",
  "block",
  "history",
  "arrow-back",
  "local-cafe",
  "bakery-dining",
  "lunch-dining",
  "icecream",
  "local-bar",
  "redeem",
  "qr-code-2",
  "takeout-dining",
  "table-restaurant",
  "eco",
  "shopping-bag",
  "loyalty",
  "article",
  "chat",
  "sell",
  "rss-feed",
  "inventory-2",
  "edit-note",
  "open-in-full",
  "close-fullscreen",
  "keyboard-arrow-down"
])
export type Icon = typeof Icon.Type

/**
 * The pictogram itself, for a builder that has one in it. A screen reader reads it out only when it is given a
 * label. One that `leads` a word keeps its distance from it; one that is `alone` in a control is a line high and
 * wide, for the control to give the same room on every side.
 */
export const iconOf = <Msg>(h: Html.H<Msg>, name: Icon, label?: string, fit?: "leads" | "alone") =>
  h.span
    .class(styles.icon, styles[`icon-${name}`], fit !== undefined && styles[fit])
    .attr("role", label === undefined ? undefined : "img")
    .attr("aria-label", label)
    .attr("aria-hidden", label === undefined ? "true" : undefined)

/** A pictogram before words, with the space that separates it from them: half an em, with what the stylesheet adds. Nothing when there is none. */
export const leading = <Msg>(h: Html.H<Msg>, name: Icon | undefined) =>
  name === undefined ? [] : [iconOf(h, name, undefined, "leads"), " "]

export const icon = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A pictogram, set in the line like a letter: as high as the text, and in
   * its colour. It goes beside a word, not in place of one; when it stands
   * alone, give it a label, which is what a screen reader reads out.
   * Without one it stands before its word: write a space between the two,
   * and it is as far from the word as the pictogram of a button is.
   */
  icon: (name: Icon, label?: string): Node<"inline", Msg> =>
    node(iconOf(h, name, label, label === undefined ? "leads" : undefined))
})

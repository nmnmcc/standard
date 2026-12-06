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
 * The pictograms: a chosen few of Material Symbols, in its square-cut,
 * filled, bold cut, under the family's own names. One that is missing is
 * added here and to the stylesheet beside this file, where a name without
 * a class doesn't compile.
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
  "verified"
])
export type Icon = typeof Icon.Type

/** The pictogram itself, for a builder that has one in it. It is read out only when given a label. */
export const iconOf = <Msg>(h: Html.H<Msg>, name: Icon, label?: string) =>
  h.span
    .class(styles.icon, styles[`icon-${name}`])
    .attr("role", label === undefined ? undefined : "img")
    .attr("aria-label", label)
    .attr("aria-hidden", label === undefined ? "true" : undefined)

/** A pictogram before words, with the space that sets it off from them. Nothing when there is none. */
export const leading = <Msg>(h: Html.H<Msg>, name: Icon | undefined) => name === undefined ? [] : [iconOf(h, name), " "]

export const icon = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A pictogram, set in the line like a letter: as high as the text, and in
   * its colour. It goes beside a word, not in place of one; alone, give it
   * a label, which is what is read out.
   */
  icon: (name: Icon, label?: string): Node<"inline", Msg> => node(iconOf(h, name, label))
})

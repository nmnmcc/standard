import { Standard } from "@nmnmcc/standard"
import { Array, Option, pipe, Schema } from "effect"
import { Shape } from "./pictures.ts"

/*
 * An article is written as plain text with a few marks in it, and this file
 * reads it. The same reader serves the articles that come with the demo and
 * the one you write yourself.
 *
 *   ## A heading
 *   > A quotation, and under it:  -- Who said it | Where
 *   - An item                     1. A numbered item
 *   | A cell | Another |          the first row is the head of the table
 *   ```A label                    a listing of code, up to the next ```
 *   !shape colour | What it shows | A caption
 *
 * Anything else is a paragraph, and a blank line ends it. In a line,
 * *this* is strong, `this` is code and [this](https://…) is a link.
 */

export type Inline =
  | { readonly _tag: "Plain"; readonly text: string }
  | { readonly _tag: "Strong"; readonly text: string }
  | { readonly _tag: "Code"; readonly text: string }
  | { readonly _tag: "Link"; readonly text: string; readonly href: string }

export type Part =
  | { readonly _tag: "Paragraph"; readonly text: ReadonlyArray<Inline> }
  | { readonly _tag: "Heading"; readonly text: string }
  | {
      readonly _tag: "Quote"
      readonly text: ReadonlyArray<Inline>
      readonly by: Option.Option<string>
      readonly from: Option.Option<string>
    }
  | { readonly _tag: "Listing"; readonly label: string; readonly text: string }
  | { readonly _tag: "List"; readonly numbered: boolean; readonly items: ReadonlyArray<ReadonlyArray<Inline>> }
  | {
      readonly _tag: "Table"
      readonly head: ReadonlyArray<string>
      readonly rows: ReadonlyArray<ReadonlyArray<string>>
    }
  | {
      readonly _tag: "Figure"
      readonly shape: Shape
      readonly colour: Standard.Colour
      readonly alt: string
      readonly caption: string
    }

const marks = /(\*[^*\n]+\*|`[^`\n]+`|\[[^\]\n]+\]\([^)\s]+\))/

/** A line of text, cut where its marks are. */
export const inline = (line: string): ReadonlyArray<Inline> =>
  line.split(marks).flatMap((piece): ReadonlyArray<Inline> => {
    if (piece === "") return []
    if (piece.length > 2 && piece.startsWith("*") && piece.endsWith("*"))
      return [{ _tag: "Strong", text: piece.slice(1, -1) }]
    if (piece.length > 2 && piece.startsWith("`") && piece.endsWith("`"))
      return [{ _tag: "Code", text: piece.slice(1, -1) }]
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(piece)
    return link === null
      ? [{ _tag: "Plain", text: piece }]
      : [{ _tag: "Link", text: link[1] ?? "", href: link[2] ?? "" }]
  })

/** The words of a line, without its marks. */
export const plain = (line: string): string =>
  inline(line)
    .map((piece) => piece.text)
    .join("")

const cells = (line: string): ReadonlyArray<string> =>
  line
    .split("|")
    .map((cell) => cell.trim())
    .filter((cell, index, all) => !(cell === "" && (index === 0 || index === all.length - 1)))

const numbered = /^\d+\.\s+/

/** What kind of line this is, by how it begins. A paragraph is whatever is none of the others. */
const kindOf = (
  line: string
): "blank" | "heading" | "quote" | "by" | "fence" | "item" | "number" | "row" | "figure" | "text" =>
  line.trim() === ""
    ? "blank"
    : line.startsWith("## ")
      ? "heading"
      : line.startsWith("> ")
        ? "quote"
        : line.startsWith("-- ")
          ? "by"
          : line.startsWith("```")
            ? "fence"
            : line.startsWith("- ")
              ? "item"
              : numbered.test(line)
                ? "number"
                : line.startsWith("|")
                  ? "row"
                  : line.startsWith("!")
                    ? "figure"
                    : "text"

const figure = (line: string): Option.Option<Part> => {
  const [what = "", alt = "", caption = ""] = line
    .slice(1)
    .split("|")
    .map((piece) => piece.trim())
  const [shape = "", colour = ""] = what.split(/\s+/)
  return pipe(
    Option.all({
      shape: Schema.decodeUnknownOption(Shape)(shape),
      colour: Schema.decodeUnknownOption(Standard.Colour)(colour)
    }),
    Option.map((drawn): Part => ({ _tag: "Figure", ...drawn, alt: alt === "" ? "A drawing" : alt, caption }))
  )
}

/** The parts of an article, read from its lines one run at a time. */
const read = (lines: ReadonlyArray<string>, parts: ReadonlyArray<Part>): ReadonlyArray<Part> => {
  const [line, ...rest] = lines
  if (line === undefined) return parts
  const kind = kindOf(line)
  // The lines after this one that are of a kind with it, and what follows them.
  const run = (same: (next: string) => boolean) => Array.span(rest, same)
  switch (kind) {
    case "blank":
      return read(rest, parts)
    case "heading":
      return read(rest, [...parts, { _tag: "Heading", text: plain(line.slice(3).trim()) }])
    case "fence": {
      const [code, after] = run((next) => !next.startsWith("```"))
      return read(after.slice(1), [
        ...parts,
        {
          _tag: "Listing",
          label: line.slice(3).trim() === "" ? "A listing" : line.slice(3).trim(),
          text: code.join("\n")
        }
      ])
    }
    case "quote": {
      const [more, after] = run((next) => kindOf(next) === "quote")
      const [said, then] = Array.span(after, (next) => kindOf(next) === "by")
      const [by, from] = (said[0] ?? "")
        .slice(3)
        .split("|")
        .map((piece) => piece.trim())
      const named = (name: string | undefined) => Option.filter(Option.fromNullishOr(name), (given) => given !== "")
      return read(then, [
        ...parts,
        {
          _tag: "Quote",
          text: inline([line, ...more].map((each) => each.slice(2)).join(" ")),
          by: named(by),
          from: named(from)
        }
      ])
    }
    case "item":
    case "number": {
      const [more, after] = run((next) => kindOf(next) === kind)
      const strip = (each: string) => inline(kind === "item" ? each.slice(2) : each.replace(numbered, ""))
      return read(after, [...parts, { _tag: "List", numbered: kind === "number", items: [line, ...more].map(strip) }])
    }
    case "row": {
      const [more, after] = run((next) => kindOf(next) === "row")
      const head = cells(line)
      // A row is as long as the head: what is missing is empty, and what is too much is left out.
      const rows = more.map((each) => head.map((_, index) => plain(cells(each)[index] ?? "")))
      return read(after, [...parts, { _tag: "Table", head: head.map(plain), rows }])
    }
    case "figure":
      return read(
        rest,
        pipe(
          figure(line),
          Option.match({
            onNone: () => [...parts, { _tag: "Paragraph" as const, text: inline(line) }],
            onSome: (part) => [...parts, part]
          })
        )
      )
    case "by":
    case "text": {
      const [more, after] = run((next) => kindOf(next) === "text" || kindOf(next) === "by")
      return read(after, [
        ...parts,
        { _tag: "Paragraph", text: inline([line, ...more].map((each) => each.trim()).join(" ")) }
      ])
    }
  }
}

export const parts = (source: string): ReadonlyArray<Part> => read(source.split(/\r?\n/), [])

/** How many words an article has: the marks are not counted, and a listing is not read word by word. */
export const words = (source: string): number =>
  parts(source).reduce((sum, part) => {
    const text =
      part._tag === "Paragraph" || part._tag === "Quote"
        ? part.text.map((piece) => piece.text).join("")
        : part._tag === "Heading"
          ? part.text
          : part._tag === "List"
            ? part.items.map((item) => item.map((piece) => piece.text).join("")).join(" ")
            : part._tag === "Table"
              ? [...part.head, ...part.rows.flat()].join(" ")
              : part._tag === "Figure"
                ? part.caption
                : ""
    return sum + text.split(/\s+/).filter((word) => word !== "").length
  }, 0)

/** How long it takes to read, in minutes: 220 words a minute, and never less than one. */
export const minutes = (source: string): number => Math.max(1, Math.round(words(source) / 220))

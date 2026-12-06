import { Palette, Standard } from "@nmnmcc/standard"
import { Schema } from "effect"

/*
 * The pictures of this demo are drawn here and not photographed: each is a
 * small composition in the manner of a Swiss poster, a few flat shapes in
 * one colour of the palette with black and white. Each is an SVG, handed to
 * a tile or to `s.image` as a data URL.
 */

const picture = (shapes: ReadonlyArray<string>): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">${shapes.join("")}</svg>`)}`

const rect = (x: number, y: number, w: number, h: number, fill: string, turn = 0): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${turn === 0 ? "" : ` transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"`}/>`

const circle = (x: number, y: number, r: number, fill: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`

const ink = Palette.hex(Palette.black)
const paper = Palette.hex(Palette.white)

export const Shape = Schema.Literals(["grid", "letters", "circles", "diagonal", "clock", "stripes", "arrow", "steps"])
export type Shape = typeof Shape.Type

const times = <A>(count: number, make: (index: number) => A): ReadonlyArray<A> =>
  Array.from({ length: count }, (_, index) => make(index))

/** A composition, in one colour. */
export const drawn = (shape: Shape, colour: Standard.Colour): string => {
  const base =
    colour === "grey" ? Palette.between(Palette.black, Palette.white, 0.45) : Palette.swatch(Palette.hues[colour]).fill
  const fill = Palette.hex(base)
  const pale = Palette.hex(Palette.between(base, Palette.white, 0.6))
  const ground = Palette.hex(Palette.between(base, Palette.white, 0.84))
  const shapes: Record<Shape, ReadonlyArray<string>> = {
    // Six columns and four rows of fields, some of them filled.
    grid: times(24, (index) => {
      const x = 22 + (index % 6) * 44
      const y = 18 + Math.floor(index / 6) * 42
      return rect(
        x,
        y,
        36,
        34,
        [0, 1, 6, 7].includes(index)
          ? ink
          : [9, 10, 11, 15, 16, 17].includes(index)
            ? fill
            : [20, 21].includes(index)
              ? paper
              : pale
      )
    }),
    // Lines of text: a heading, and a column that is ragged on the right.
    letters: [
      rect(24, 24, 150, 30, ink),
      ...times(7, (index) =>
        rect(24, 74 + index * 16, [230, 204, 240, 176, 222, 190, 120][index] ?? 200, 7, index === 3 ? fill : ink)
      ),
      rect(214, 24, 62, 30, fill)
    ],
    circles: [circle(110, 100, 78, fill), circle(196, 100, 56, ink), circle(196, 100, 24, paper)],
    diagonal: [rect(-40, 70, 380, 54, fill, -24), rect(-40, 128, 380, 14, ink, -24), circle(60, 54, 22, ink)],
    // A station clock: a white face, black strokes for the hours, and a second hand with a disc on its end.
    clock: [
      circle(150, 100, 88, ink),
      circle(150, 100, 78, paper),
      ...times(
        12,
        (index) =>
          `<rect x="146" y="28" width="8" height="20" fill="${ink}" transform="rotate(${index * 30} 150 100)"/>`
      ),
      `<rect x="145" y="52" width="10" height="56" fill="${ink}" transform="rotate(-60 150 100)"/>`,
      `<rect x="146" y="34" width="8" height="74" fill="${ink}" transform="rotate(60 150 100)"/>`,
      `<rect x="148" y="46" width="4" height="74" fill="${fill}" transform="rotate(200 150 100)"/>`,
      `<circle cx="150" cy="52" r="9" fill="${fill}" transform="rotate(200 150 100)"/>`
    ],
    stripes: times(8, (index) => rect(20 + index * 34, 20, 8 + index * 3, 160, index % 3 === 2 ? ink : fill)),
    // The sign for the way on: a shaft and a head, on a block.
    arrow: [
      rect(30, 30, 240, 140, fill),
      rect(70, 88, 110, 24, paper),
      `<polygon points="170,56 230,100 170,144" fill="${paper}"/>`
    ],
    steps: times(5, (index) =>
      rect(24 + index * 52, 150 - index * 30, 44, 30 + index * 30, index === 4 ? ink : index % 2 === 0 ? fill : pale)
    )
  }
  return picture([rect(0, 0, 300, 200, ground), ...shapes[shape]])
}

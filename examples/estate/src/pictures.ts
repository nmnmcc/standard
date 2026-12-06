import { Palette, type Standard } from "@nmnmcc/standard"

/*
 * The pictures of this demo are drawn here and not photographed: a few flat
 * shapes in the colours of the palette, as a poster would show a building.
 * Each is an SVG, handed to `s.image` as a data URL.
 */

const picture = (shapes: ReadonlyArray<string>): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">${shapes.join("")}</svg>`)}`

const rect = (x: number, y: number, w: number, h: number, fill: string): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`

const ink = Palette.hex(Palette.black)
const paper = Palette.hex(Palette.white)

const colours = (colour: Standard.Colour) => {
  const fill =
    colour === "grey" ? Palette.between(Palette.black, Palette.white, 0.45) : Palette.swatch(Palette.hues[colour]).fill
  return {
    fill: Palette.hex(fill),
    sky: Palette.hex(Palette.between(fill, Palette.white, 0.82)),
    // Not ink: on a dark page a strip of ink at the foot of a picture would read as the picture ending early.
    ground: Palette.hex(Palette.between(fill, Palette.white, 0.5))
  }
}

/** Windows in rows and columns, inside a wall. */
const windows = (
  x: number,
  y: number,
  w: number,
  h: number,
  columns: number,
  rows: number,
  fill: string
): ReadonlyArray<string> => {
  const cell = { w: w / columns, h: h / rows }
  return Array.from({ length: columns * rows }, (_, index) =>
    rect(
      x + (index % columns) * cell.w + cell.w * 0.22,
      y + Math.floor(index / columns) * cell.h + cell.h * 0.22,
      cell.w * 0.56,
      cell.h * 0.56,
      fill
    )
  )
}

export type Shape = "block" | "house" | "loft" | "tower"

/** The building from the street. */
export const facade = (shape: Shape, colour: Standard.Colour): string => {
  const { fill, ground: street, sky } = colours(colour)
  const ground = rect(0, 170, 300, 30, street)
  const building: Record<Shape, ReadonlyArray<string>> = {
    block: [rect(50, 50, 200, 120, fill), ...windows(60, 58, 180, 104, 6, 4, paper), rect(140, 140, 20, 30, ink)],
    house: [
      `<polygon points="70,100 150,40 230,100" fill="${ink}"/>`,
      rect(80, 100, 140, 70, fill),
      ...windows(90, 108, 120, 30, 3, 1, paper),
      rect(140, 135, 20, 35, ink)
    ],
    loft: [rect(30, 90, 240, 80, fill), ...windows(40, 98, 220, 60, 4, 1, paper), rect(30, 78, 240, 12, ink)],
    tower: [rect(105, 20, 90, 150, fill), ...windows(112, 28, 76, 130, 3, 7, paper), rect(40, 120, 65, 50, ink)]
  }
  return picture([rect(0, 0, 300, 200, sky), ...building[shape], ground])
}

/** The floor plan: walls as lines of ink, and one room in the home's colour. */
export const plan = (rooms: number, colour: Standard.Colour): string => {
  const { fill } = colours(colour)
  const across = Math.max(2, Math.ceil(rooms / 2))
  const wall = (x1: number, y1: number, x2: number, y2: number) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${ink}" stroke-width="4" stroke-linecap="square"/>`
  const step = 240 / across
  return picture([
    rect(0, 0, 300, 200, paper),
    rect(30, 30, step, 70, fill),
    `<rect x="30" y="30" width="240" height="140" fill="none" stroke="${ink}" stroke-width="6"/>`,
    wall(30, 100, 270, 100),
    ...Array.from({ length: across - 1 }, (_, index) => wall(30 + (index + 1) * step, 30, 30 + (index + 1) * step, 85)),
    ...Array.from({ length: Math.max(1, across - 2) }, (_, index) =>
      wall(30 + (index + 1) * step * 1.3, 115, 30 + (index + 1) * step * 1.3, 170)
    )
  ])
}

/** The street it stands in: its neighbours in ink, and the home in its colour. */
export const street = (colour: Standard.Colour): string => {
  const { fill, ground, sky } = colours(colour)
  return picture([
    rect(0, 0, 300, 200, sky),
    rect(0, 90, 60, 80, ink),
    rect(64, 60, 50, 110, ink),
    rect(118, 75, 64, 95, fill),
    ...windows(122, 80, 56, 80, 3, 4, paper),
    rect(186, 100, 54, 70, ink),
    rect(244, 50, 56, 120, ink),
    rect(0, 170, 300, 30, ground),
    `<circle cx="250" cy="30" r="14" fill="${fill}"/>`
  ])
}

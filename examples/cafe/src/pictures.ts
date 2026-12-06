import { Palette, type Standard } from "@nmnmcc/standard"

/*
 * The pictures of this demo are drawn here and not photographed: what is on
 * the menu, seen from straight above as it stands on the counter, in a few
 * flat shapes in the colours of the palette. Each is an SVG, handed to a
 * tile or to `s.image` as a data URL.
 */

const picture = (shapes: ReadonlyArray<string>): string =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200">${shapes.join("")}</svg>`)}`

const rect = (x: number, y: number, w: number, h: number, fill: string, turn = 0): string =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${turn === 0 ? "" : ` transform="rotate(${turn} ${x + w / 2} ${y + h / 2})"`}/>`

const circle = (x: number, y: number, r: number, fill: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`

const ink = Palette.hex(Palette.black)
const paper = Palette.hex(Palette.white)

const colours = (colour: Standard.Colour) => {
  const fill =
    colour === "grey" ? Palette.between(Palette.black, Palette.white, 0.45) : Palette.swatch(Palette.hues[colour]).fill
  return {
    fill: Palette.hex(fill),
    pale: Palette.hex(Palette.between(fill, Palette.white, 0.6)),
    table: Palette.hex(Palette.between(fill, Palette.white, 0.82))
  }
}

export type Shape = "black" | "milk" | "foam" | "tea" | "glass" | "roll" | "round" | "slice" | "sandwich" | "bowl"

/** Something from the menu, from above. */
export const drawn = (shape: Shape, colour: Standard.Colour): string => {
  const { fill, pale, table } = colours(colour)
  // A cup on its saucer, with its handle to the right, and what is in it.
  const cup = (inside: ReadonlyArray<string>) => [
    circle(150, 100, 78, paper),
    rect(196, 90, 46, 20, ink),
    circle(150, 100, 56, ink),
    ...inside
  ]
  const plate = [circle(150, 100, 84, paper)]
  const shapes: Record<Shape, ReadonlyArray<string>> = {
    black: cup([circle(150, 100, 46, fill)]),
    milk: cup([circle(150, 100, 46, fill), circle(150, 100, 22, paper)]),
    foam: cup([circle(150, 100, 46, paper), circle(150, 100, 12, fill)]),
    tea: cup([
      circle(150, 100, 46, pale),
      `<line x1="150" y1="100" x2="92" y2="42" stroke="${ink}" stroke-width="3"/>`,
      rect(72, 22, 24, 24, fill, 45)
    ]),
    // A glass has no saucer and no handle: ice, and a straw.
    glass: [
      circle(150, 100, 70, ink),
      circle(150, 100, 60, fill),
      rect(118, 76, 30, 30, paper, 20),
      rect(152, 104, 28, 28, paper, -15),
      `<line x1="160" y1="92" x2="232" y2="24" stroke="${ink}" stroke-width="8"/>`
    ],
    roll: [...plate, `<path d="M96 122 A60 60 0 0 1 204 122 L180 122 A34 34 0 0 0 120 122 Z" fill="${fill}"/>`],
    round: [...plate, circle(150, 100, 50, fill), circle(150, 100, 16, paper)],
    slice: [
      ...plate,
      `<polygon points="100,140 200,140 150,50" fill="${fill}"/>`,
      `<polygon points="117,110 183,110 172,90 128,90" fill="${ink}"/>`
    ],
    sandwich: [
      ...plate,
      `<polygon points="100,140 100,62 178,140" fill="${fill}"/>`,
      `<polygon points="122,60 200,60 200,138" fill="${ink}"/>`
    ],
    bowl: [
      circle(150, 100, 78, ink),
      circle(150, 100, 66, pale),
      circle(128, 86, 16, fill),
      circle(170, 92, 12, ink),
      circle(146, 124, 14, fill),
      rect(166, 112, 20, 20, paper, 30)
    ]
  }
  return picture([rect(0, 0, 300, 200, table), ...shapes[shape]])
}

/** A stamp card: ten places, and a stamp in each one that has been earned. */
export const card = (stamps: number, colour: Standard.Colour): string => {
  const { fill, table } = colours(colour)
  return picture([
    rect(0, 0, 300, 200, table),
    ...Array.from({ length: 10 }, (_, index) => {
      const x = 42 + (index % 5) * 54
      const y = 68 + Math.floor(index / 5) * 64
      return index < stamps
        ? circle(x, y, 20, fill)
        : `<circle cx="${x}" cy="${y}" r="18" fill="${paper}" stroke="${ink}" stroke-width="4"/>`
    })
  ])
}

/** The front of a café: its door, its window and its awning. */
export const front = (colour: Standard.Colour): string => {
  const { fill, pale, table } = colours(colour)
  return picture([
    rect(0, 0, 300, 200, table),
    rect(40, 50, 220, 120, ink),
    rect(56, 92, 110, 62, paper),
    rect(186, 92, 56, 78, pale),
    rect(30, 50, 240, 26, fill),
    rect(0, 170, 300, 30, pale)
  ])
}

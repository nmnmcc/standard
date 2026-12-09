---
default: major
---

# Give an app one theme

An app now has one theme, and the theme has one colour: the accent. Every page, every region and every group of the navigator is in it. No part of an app has a colour of its own any more.

These are gone:

- `accent` on `s.page` and on `s.section`.
- `colour` on a group of `s.navigator`, and on its `brand`. A group that is shown, and its places, are a block of the accent. A brand mark with no picture and no pictogram is a square of the accent.

In the navigator only what is active is in colour. A group that is not shown is in the text colour, as the link home is. It was in its colour as text.

With no theme the accent is the red, as before. To change it, give any colour, as a hex code, in the head of the root component:

```ts
Standard.component(Logic, view, {
  head: () => [Standard.theme("#0a7cff")]
})
```

The theme is everywhere, but faint. The paper and the ink take the hue of its colour at a low chroma, and so does every surface. What is active is a block of the accent at full strength. From that one colour the rest of the theme is worked out: the paper and the ink, muted text and the red of an error on each, how light the block of the accent is, what is written on it, muted text on it, and the accent as text on paper and on ink. The tinted paper is never darker than the neutral white, and the tinted ink never lighter than the neutral black, so the colours of the palette stay as readable. Only the hue of the colour and its chroma are taken, so all of it can be read at 4.5 to 1, whatever the colour. The theme is a stylesheet in the head of the document, not a style on an element, so it works under a Content Security Policy that allows no inline style. It may change while the app runs.

The content has a say in the colour of the page. Give a picture `sample`, and its colour is read in the browser:

```ts
s.image({ src, alt, sample: "visible" }) // counts while it is in the window
s.image({ src, alt, sample: "mounted" }) // counts for as long as it is on the page
```

A picture counts for the share of the window it fills. The paper, the ink and the surfaces take its colour by degrees, as much as it counts. They are mixed in a straight line through the colour space, never round the circle of hues, so no hue that is in neither colour is ever seen. The accent is one vivid hue: the picture that counts most gives it, once it counts more than the theme's own colour. Its hue is turned towards the theme's own by 15 degrees at most, and it keeps at least the theme's chroma. Every colour of the theme is registered with `@property`, and the page moves from one theme to the next in `--s-tint` (900 ms; at once with reduced motion). The colours are a stylesheet made by the script (`adoptedStyleSheets`), so it works under a Content Security Policy with no `'unsafe-inline'` and no nonce. A picture from another origin is sampled only if the origin allows CORS.

This changes one principle: "Nothing fades" now has one more thing that comes by degrees. The colour of the page follows its content slowly. It is never a state: a state still changes at once.

To move an app over: take `accent` off its pages and sections and `colour` off its navigator, and give its colour to `Standard.theme` once, at the root. For a colour of the palette, give its hex code: the red is `#e02421`, the blue `#236af5`.

The eight colours of the palette are still there, for marks that tell things of one kind apart: `colour` on a tag, a bullet, a card, a tile, a progress bar, a radial, a route, and a series of a chart.

- `Standard.component` and `Ui.component` take a third argument, `{ head }`, for what a component puts in the head of the document.
- `Standard.Hex` is the type of a hex code, `#rrggbb` or `#rgb`.
- `Palette.oklch` reads a hex code. `Palette.themed` makes every colour of a theme from any colour, `Palette.grounds` the tinted paper and ink, `Palette.mix` the colour of a page from its samples, and `Palette.dominant` the colour of a picture from its pixels. `Palette.swatch` and `Palette.like` take the grounds to work on.

---
default: minor
---

# Give an app its own colour

An app may now have a colour of its own in place of the red: any colour, as a hex code.

```ts
Standard.component(Logic, view, {
  head: () => [Standard.accent("#0a7cff")]
})
```

Only the hue of the colour and its chroma are taken. How light it is, what is written on it and the colour as text are worked out by the same algorithm as the palette, so all of it can be read at 4.5 to 1. It is a stylesheet in the head of the document, not a style on an element, so it works under a Content Security Policy that allows no inline style. It may change while the app runs. A page or a section given a colour of the palette still takes that colour.

- `Standard.component` and `Ui.component` take a third argument, `{ head }`, for what a component puts in the head of the document.
- `Standard.Hex` is the type of a hex code, `#rrggbb` or `#rgb`.
- `Palette.oklch` reads a hex code, and `Palette.like` makes the colours of a palette like any colour.

---
default: minor
---

# Give `image` a `srcset` and `sizes`

`s.image` and the `image` of `s.tile` take the same picture at other widths: `srcset: [{ src, width }, …]`. The browser loads the smallest one that fills the place on that screen, so a phone does not load a picture made for a wide window. `src` is still the picture for a browser that does not choose.

`sizes` says how wide the picture is on the page, such as `"(min-width: 48rem) 50vw, 100vw"`. Left out, it is the width of the window. A picture is loaded only when it comes near the window, so a browser that can see the width it is laid out at uses that first.

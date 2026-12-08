---
default: minor
---

# Add `fullscreen`: one thing given the whole window

`s.fullscreen({ open, label, enter, leave, ratio? }, …)` gives a picture, a map, a chart or anything else the whole window, and gives it back. On the page it has a place of a fixed ratio. With `open` it moves and grows, whole, to the edges of the window, over the navigator too, and goes back to its place the same way. The page behind does not turn for it.

It is the same element all the time, so what is in it is never made again: a map keeps where it was looking, and only gets a new size. One button is the way in and the way out, in the corner where a page starts, and it never hides. Over the window it has a row of its own along the top, so nothing that is shown is under it. Escape asks to leave too. The Model decides, as for a sheet.

Two pictograms are new for it: `open-in-full` and `close-fullscreen`.

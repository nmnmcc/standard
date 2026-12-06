---
default: minor
---

# Make flap a real split-flap display

`flap` now works as the departure board of an airport does. Each cell is a drum of split flaps. A glyph is on two flaps, its top half on one and its bottom half on the next, with the hinge between them. For a new value the flaps fall one after another, through every glyph between: each is hinged on the line across the middle of the cell, falls from over the top half to over the bottom half, faster as it goes, and is in shade when it is edge on.

The drum turns one way only, so from 7 to 6 is by way of 8, 9 and 0 to 5. A cell that goes from a figure to a figure has a drum of the ten figures; any other has every glyph. Each cell turns by itself, so the cells of a readout come to rest one after another. One flap takes `--s-quick` to fall, and with the system's "reduce motion" setting a cell changes at once.

You write `s.flap(text)` as before. The markup of a cell is new: two halves and the flap that falls, in place of the reel.

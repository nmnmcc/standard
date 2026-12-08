---
default: minor
---

# Add charts: `lines`, `bars`, `pie`, `radial` and `radar`

Five new components show numbers, in the same language as the rest:

- `s.lines`: how values go from point to point. With `fill`, the series are areas, each on the one before.
- `s.bars`: how large a value is at each point, from 0.
- `s.pie`: how a whole is shared out, in five parts at most, the largest first from twelve o'clock.
- `s.radial`: how far along one thing is, as a ring.
- `s.radar`: one to three things, measured on the same few scales, in the order you give.

There is no tooltip. In `lines` and `bars` each series has its name on the data, and there is no legend. The parts of a `pie` and the things of a `radar` are a list beside the chart, in the order they have in it. With `onSelect`, a press in a column, a press moved along the chart, or the arrow keys choose a point, and the readout over the chart gives the values there on split flaps. Every chart also has its numbers as a table, behind a heading that opens it. `lines` and `bars` have a `compact` form, to be read at a glance beside a number. When the values change, the marks move to the new ones in every browser, Safari too.

`flap` has four more glyphs on its drum: `,` `%` `$` and `+`, after `.`. So a readout can show a price or a per cent, such as "HK$12,300" or "+3.2%". A cell that goes from a figure to a figure still turns through the ten figures only.

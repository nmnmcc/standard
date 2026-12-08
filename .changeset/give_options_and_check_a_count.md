---
default: minor
---

# Give `options` and `check` a count

An item of `s.options`, and an `s.check`, take a `count`: how many there are of it, such as how many results choosing it gives in a filter. It is set at the end of the row, in figures that are all as wide, so the counts of a list line up. A check with a count is as wide as what it is in.

`count` is a string. The app writes the number, so it is written the way its language writes numbers: `"1,204"`, `"1’204"` or `"1 204"`.

`s.tabs` and `s.choice` take no count, and one given to them does not compile: a tab names a view, and a segment is as wide as its word.

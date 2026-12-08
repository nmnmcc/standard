---
default: patch
---

# Keep what a fact says to 68 characters a line

The value of a fact in `s.facts` is text, and a line of it now has 68 characters at most, as a line of `s.text("body", …)` has. Before, a long value went on as wide as what it was in, and was hard to read.

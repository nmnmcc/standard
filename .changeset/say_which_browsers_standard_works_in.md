---
default: minor
---

# Say which browsers Standard works in

Standard now says which browsers it works in: Safari 18.2 and later, on a Mac
and on iPhone and iPad; Chrome and Edge 131 and later; and Firefox 147 and
later. In each of these, a page does all it does in the newest version of the
same browser, and moves in the same way. The Installation page of the
documentation has the list, and the few finishing touches that came to these
browsers later.

To make this true, three things work in more browsers than before:

- A `popover` or a `menu` is placed against its button in Safari before 26, and
  in Chrome and Edge 131 and 132. Before, it was in the wrong place there.
- Along the top, the places of the `navigator` hang under their group in Safari
  before 26. Before, they were at the start of the bar.
- A press outside a `sheet` or a `dialog` closes it in Safari, and in Chrome and
  Edge before 134, as it does in other browsers. A dialog that is a question
  that must be answered (`alert: true`) still does not close.

The published stylesheet is made for these browsers. It has no nesting, as
before.

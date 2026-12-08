---
default: minor
---

# Turn the page with a finger past the top or the bottom

`s.pager` has a new option, `pull`. With it, on a touch screen, a reader who goes on pulling the page with a finger at its top turns it to the previous page, and at its bottom to the next page.

The page turns with the finger. When the pull starts, the link is pressed, and the change of view to the new page is held by the finger: this page turns away, and the page it goes to turns in over it. At every moment it is as far round as the reader has pulled, and if they go back, it goes back. Nothing is decided while the finger is on the page: pulled all the way, it waits. When the finger comes up past half way, or comes up going fast that way, the change of view goes on from where it is. Before half way, it turns back, and the history goes back a step under it with no change of view of its own: the page is as it was, scrolled to where it was. While it turns back, it can be taken hold of again.

Only a pull that starts at the edge counts, so a finger that scrolls a page to its end does not go on to the next one. A wheel and a trackpad do not turn the page: they do not say when the hand lets go, so the page would be turned for the hand. With reduced motion there is no turn to pull, and the edge of the page is only its edge. The two links are still there, as before.

The pull needs the app to change the view when it goes to a new page, with `Standard.turn`, as the documentation site does.

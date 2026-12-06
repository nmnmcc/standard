---
default: minor
---

# Turn the page on the navigator when something opens

The navigator is now the post of a revolving door, and the page is a leaf of that door. Whenever something is in front of the page (a `sheet`, a `dialog`, or the navigator's own pane as a sheet or a menu), the page turns away by 15 degrees on the line along the middle of the navigator's bar. It is seen in depth: its far edge is smaller, and the further back a part of it is, the more of the page's ground it takes. So it gets paler in the light scheme and darker in the dark scheme.

What comes in is the next leaf of the door. A `sheet`, a `dialog` and the navigator's pane do not slide in any more: each turns in on the navigator, from half a turn out of the window, and turns out the same way. A `sheet` and a `dialog` are never over the navigator: they keep to the part of the window that is not the navigator's, and come out from under its bar. The pane, which is the navigator's own, comes round in front of the bar. A `menu` and a `popover` are as they were: they are drawn out of their button, and the page does not turn for them.

On a narrow screen the button that closes a `sheet` is at its top, beside its title, as on a wide one. It is not across the bottom any more.

In the markup, the `dialog` element of a `sheet` or a `dialog` is now a frame (`s-ui-modal-frame`) that is not seen, and the classes `s-ui-modal`, `s-ui-sheet` and `s-ui-dialog` are on a `div` inside it.

The page does not slide any more for a `sheet` or for a navigator that is a sheet. The veil behind a `dialog` is gone where there is a navigator. A page with no navigator is as it was.

The stylesheet now has gradients in one place only: the shade on a page that has turned away. No colour is a gradient.

A navigator along the top now turns the page when its menu is open. Close it on a change of page with no view transition, as for a sheet: the page turning back is the movement.

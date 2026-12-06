---
default: major
---

# Make the navigator the post of a revolving door

The navigator is now the post of a revolving door, and the page is a leaf of that door. Whenever something is in front of the page (a `sheet`, a `dialog`, or the navigator's own pane as a sheet or a menu), the page turns away by 15 degrees on the edge of the window the navigator is at. It is seen in depth: its far edge is smaller, and the further back a part of it is, the more of the page's ground it takes. So it gets paler in the light scheme and darker in the dark scheme.

What comes in is the next leaf of the door. A `sheet`, a `dialog` and the navigator's pane do not slide in any more: each turns in on the navigator, from a quarter of a turn out of the window, and turns out the same way. A `sheet` and a `dialog` are never over the navigator: they keep to the part of the window that is not the navigator's, and come out from under its bar. The pane, which is the navigator's own, comes round in front of the bar. A `menu` and a `popover` are as they were: they are drawn out of their button, and the page does not turn for them.

On a narrow screen the button that closes a `sheet` is at its top, beside its title, as on a wide one. It is not across the bottom any more.

In the markup, the `dialog` element of a `sheet` or a `dialog` is now a frame (`s-ui-modal-frame`) that is not seen, and the classes `s-ui-modal`, `s-ui-sheet` and `s-ui-dialog` are on a `div` inside it.

The page does not slide any more for a `sheet` or for a navigator that is a sheet. The veil behind a `dialog` is gone where there is a navigator. A page with no navigator is as it was.

The stylesheet now has gradients in one place only: the shade on a page that has turned away. No colour is a gradient.

A navigator along the top now turns the page when its menu is open. On a change of page, close a navigator that is a sheet or a menu in the same update that asks for the view transition: its pane turns out as the page changes.

## A change of view

A change of view is the same door turning, and it is now one movement, the same every time. To a place that is after this one, the new view turns in on the navigator, over the one that is left. To a place that is before it, the view that is left turns out, off the one that was under it. The views do not slide across, up or down any more, and nothing moves at an angle.

This changes what you write:

- `Standard.Travel` is now `"in"` or `"out"`. It was `"forward"`, `"back"`, `"down"` and `"up"`.
- `Standard.travel` and the `travel` of `Standard.canvas` return `["in"]`, `["out"]` or `[]`. They read the same order as before: the section first, then the page, then what is under it. Code that gives their result to `$.viewTransition` needs no change.
- Where you wrote a way by hand, write `$.viewTransition(["in"])` for `["forward"]` or `["down"]`, and `["out"]` for `["back"]` or `["up"]`.
- The `back` of `navigator` has no `travel` any more. Its arrow points back, always, and does not turn. Take `travel` out of what you give it.

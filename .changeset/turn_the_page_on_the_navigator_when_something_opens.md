---
default: major
---

# Make the navigator the post of a revolving door

The navigator is now the post of a revolving door, and the page is a leaf of that door. Whenever something is in front of the page (a `sheet`, a `dialog`, or the navigator's own pane as a sheet or a menu), the page turns away by 15 degrees on the edge of the window the navigator is at. It is seen in depth: its far edge is smaller, and the further back a part of it is, the more of the page's ground it takes. So it gets paler in the light scheme and darker in the dark scheme.

What comes in is the next leaf of the door. A `sheet`, a `dialog` and the navigator's pane do not slide in any more: each turns in on the navigator, from a quarter of a turn out of the window, and turns out the same way. At rest a `sheet` and a `dialog` are never over the navigator: they keep to the part of the window that is not the navigator's. While they turn in or out they are over everything, as the navigator's pane is. A `menu` and a `popover` are as they were: they are drawn out of their button, and the page does not turn for them.

On a narrow screen the button that closes a `sheet` is at its top, beside its title, as on a wide one. It is not across the bottom any more.

In the markup, the `dialog` element of a `sheet` or a `dialog` is now a frame (`s-ui-modal-frame`) that is not seen, and the classes `s-ui-modal`, `s-ui-sheet` and `s-ui-dialog` are on a `div` inside it.

The page does not slide any more for a `sheet` or for a navigator that is a sheet. The veil behind a `dialog` is gone where there is a navigator. A page with no navigator is as it was.

The stylesheet now has gradients in one place only: the shade on a page that has turned away. No colour is a gradient.

A navigator along the top now turns the page when its menu is open.

While Shift is held down, every movement in the window takes ten times as long, so that it can be looked at. A link of the app that is pressed with Shift down is followed in this window, and is not opened in a new one. A link that goes somewhere else is left to the browser. `s.page` does this.

`toasts` are now in the top corner of the window, at the end of the line, and not at the bottom. They are one under another with no room between them: a hairline tells one from the next. A toast turns in on the window's edge, and turns out the same way when the Model takes it away. `s.notice` has a new `key`: give each toast its id, so that the one taken away is the one that turns out. The toasts under it stay where they are until it is out, and then move up. Toasts are over everything else in the window, always: over a sheet, over a dialog, and over whatever is turning. They do not turn with the page.

## The navigator

The button of three bars is gone, at the side and along the top. In its place is `home`: the link to the page the app starts at. It is a house, or with a `brand` the app's mark and name.

A navigator at the side is now one column, always there and always as wide, with its two layers in depth. The groups are the layer behind. The places of the group that is pressed turn in over them, on the edge of the window, as the next leaf of a door. At their head is a row that goes back: it turns them out again. The column takes its room from the page, so the page does not turn for it.

This changes what you write:

- `toggle` is gone. Give `home: { label, href }`, and `onClose: (as) => Msg`, which is sent when the places are to go.
- `mode` is gone. A navigator at the side is always `"docked"`, one along the bottom is a `"sheet"`, and one along the top is a `"menu"`.
- A change of group, while the places are there, changes the list at once: nothing slides.

## A change of view

A change of view is the same door turning, by a quarter of a turn, and it is now one movement, the same every time. Which way it turns is said by the history. When the history goes on, the new view turns in from in front of the window, and the view that is left turns on the same way, back from the window. When the history goes back, the door turns the other way. The views do not slide across, up or down any more, and nothing moves at an angle.

The view in front of the window is over everything for as long as it turns, the navigator too. The view behind it is under everything. A navigator's pane that was open in front of the page goes with the view that is left.

This changes what you write:

- `Standard.travel` and `Standard.canvas` are gone, with the types `Routes`, `Spot`, `Page` and `Canvas`. Where a view was is not read from the route table any more.
- `Standard.turn(from, to)` is new. Give it the entry of the history the Model is at and the one it is going to (the `index` of the router's `Location`): `$.viewTransition(Standard.turn($.model.at, at))`. It returns `["in"]`, `["out"]` or `[]`.
- `Standard.Travel` is now `"in"` or `"out"`. It was `"forward"`, `"back"`, `"down"` and `"up"`. Where you wrote a way by hand, write `["in"]` to go on and `["out"]` to go back.
- The `back` of `navigator` has no `travel` any more. Its arrow points back, always, and does not turn. Take `travel` out of what you give it.
- On a change of page, close a navigator that is a sheet or a menu in the same update that asks for the view transition.

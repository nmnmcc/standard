# Changelog

## 0.5.2 (2026-12-08)

### Features

#### Say which browsers Standard works in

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

### Fixes

#### Keep the navigator's pane inside the window

Along the top, the places of a group hang under the group, from its start. When
there is no room for them there, as for the last group in a narrow window, they
now hang from the end of the group. Before, they went past the edge of the
window, and some of them could not be seen.

On a page written from right to left, they now hang under their group. Before,
they were next to it.

## 0.5.1 (2026-12-07)

### Features

#### Tell the Model when the navigator is left

`navigator` has a new option, `onLeave`. It is sent when a press or the focus
lands outside the navigator, while it shows a group that the current place is
not in, or while its places are open as a sheet or a menu. Like `onClose`, it
is told how the navigator is held. Have the Model show the group of the
current place again, and close the navigator unless it is docked:

```ts
s.navigator({
  // ...
  shown: model.group ?? here,
  onLeave: (as) => Message.LeftNavigator({ as })
})

// In the update:
LeftNavigator: ($, { as }) => $.evolve({ group: null, pane: (pane) => (as === "docked" ? pane : null) })
```

Without `onLeave` nothing is different: the group that was pressed stays
shown, and the places stay open.

A navigator that closes and shows another group in the same update now
turns out the places it had. Before, the list of the other group was put in
the pane at once, and that list was the one seen to turn out.

## 0.5.0 (2026-12-06)

### Breaking Changes

#### Make the navigator the post of a revolving door

The navigator is now the post of a revolving door, and the page is a leaf of that door. Whenever something is in front of the page (a `sheet`, a `dialog`, or the navigator's own pane as a sheet or a menu), the page turns away by 15 degrees on the edge of the window the navigator is at. It is seen in depth: its far edge is smaller, and the further back a part of it is, the more of the page's ground it takes. So it gets paler in the light scheme and darker in the dark scheme.

What comes in is the next leaf of the door. A `sheet`, a `dialog` and the navigator's pane do not slide in any more: each turns in on the navigator, from a quarter of a turn out of the window, and turns out the same way. At rest a `sheet` and a `dialog` are never over the navigator: they keep to the part of the window that is not the navigator's. While they turn in or out they are over everything, as the navigator's pane is. A `menu` and a `popover` are as they were: they are drawn out of their button, and the page does not turn for them.

On a narrow screen the button that closes a `sheet` is at its top, beside its title, as on a wide one. It is not across the bottom any more.

In the markup, the `dialog` element of a `sheet` or a `dialog` is now a frame (`s-ui-modal-frame`) that is not seen, and the classes `s-ui-modal`, `s-ui-sheet` and `s-ui-dialog` are on a `div` inside it.

The page does not slide any more for a `sheet` or for a navigator that is a sheet. The veil behind a `dialog` is gone where there is a navigator. A page with no navigator is as it was.

The stylesheet now has gradients in one place only: the shade on a page that has turned away. No colour is a gradient.

A navigator along the top now turns the page when its menu is open.

While Shift is held down, every movement in the window takes ten times as long, so that it can be looked at. A link of the app that is pressed with Shift down is followed in this window, and is not opened in a new one. A link that goes somewhere else is left to the browser. `s.page` does this.

`toasts` are now in the top corner of the window, at the end of the line, and not at the bottom. They are one under another with no room between them: a hairline tells one from the next. A toast turns in on the window's edge, and turns out the same way when the Model takes it away. `s.notice` has a new `key`: give each toast its id, so that the one taken away is the one that turns out. The toasts under it stay where they are until it is out, and then move up. Toasts are over everything else in the window, always: over a sheet, over a dialog, and over whatever is turning. They do not turn with the page.

### The navigator

The button of three bars is gone, at the side and along the top. In its place is `home`: the link to the page the app starts at. It is a house, or with a `brand` the app's mark and name.

A navigator at the side is now one column, always there and always as wide, with its two layers in depth. The groups are the layer behind. The places of the group that is pressed turn in over them, on the edge of the window, as the next leaf of a door. At their head is a row that goes back: it turns them out again. The column takes its room from the page, so the page does not turn for it.

This changes what you write:

- `toggle` is gone. Give `home: { label, href }`, and `onClose: (as) => Msg`, which is sent when the places are to go.
- `mode` is gone. A navigator at the side is always `"docked"`, one along the bottom is a `"sheet"`, and one along the top is a `"menu"`.
- A change of group, while the places are there, changes the list at once: nothing slides.

### A change of view

A change of view is the same door turning, by a quarter of a turn, and it is now one movement, the same every time. Which way it turns is said by the history. When the history goes on, the new view turns in from in front of the window, and the view that is left turns on the same way, back from the window. When the history goes back, the door turns the other way. The views do not slide across, up or down any more, and nothing moves at an angle.

The view in front of the window is over everything for as long as it turns, the navigator too. The view behind it is under everything. A navigator's pane that was open in front of the page goes with the view that is left.

This changes what you write:

- `Standard.travel` and `Standard.canvas` are gone, with the types `Routes`, `Spot`, `Page` and `Canvas`. Where a view was is not read from the route table any more.
- `Standard.turn(from, to)` is new. Give it the entry of the history the Model is at and the one it is going to (the `index` of the router's `Location`): `$.viewTransition(Standard.turn($.model.at, at))`. It returns `["in"]`, `["out"]` or `[]`.
- `Standard.Travel` is now `"in"` or `"out"`. It was `"forward"`, `"back"`, `"down"` and `"up"`. Where you wrote a way by hand, write `["in"]` to go on and `["out"]` to go back.
- The `back` of `navigator` has no `travel` any more. Its arrow points back, always, and does not turn. Take `travel` out of what you give it.
- On a change of page, close a navigator that is a sheet or a menu in the same update that asks for the view transition.

### Features

#### Make flap a real split-flap display

`flap` now works as the departure board of an airport does. Each cell is a drum of split flaps. A glyph is on two flaps, its top half on one and its bottom half on the next, with the hinge between them. For a new value the flaps fall one after another, through every glyph between: each is hinged on the line across the middle of the cell, falls from over the top half to over the bottom half, faster as it goes, and is in shade when it is edge on.

The drum turns one way only, so from 7 to 6 is by way of 8, 9 and 0 to 5. A cell that goes from a figure to a figure has a drum of the ten figures; any other has every glyph. Each cell turns by itself, so the cells of a readout come to rest one after another. One flap takes `--s-quick` to fall, and with the system's "reduce motion" setting a cell changes at once.

You write `s.flap(text)` as before. The markup of a cell is new: two halves and the flap that falls, in place of the reel.

## 0.4.1 (2026-12-06)

### Fixes

#### Versions on npm say where they come from

From this version on, GitHub Actions puts every version on npm through trusted publishing. Each one has a provenance statement that names the commit and the workflow run that made it. The code of the library is the same as in 0.4.0.

## 0.4.0 (2026-12-06)

### Features

#### The first release on npm

`@nmnmcc/standard` is on npm. It has the `Standard` module (the language), the `Ui` module (the components), the `Palette` module (the colour algorithm), the `Extend` entry point for layers built on top, and one stylesheet, `standard.css`.

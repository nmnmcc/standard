# Changelog

## 0.6.3 (2026-12-10)

### Fixes

#### Open the list of pages with no script in the oldest browsers

In 0.6.2 the button of three bars in the navigator opens the list of pages with `commandfor`. Safari before 26.2, and Chrome and Edge before 135, do not have `commandfor`. So there, on a page whose script has not come yet, or does not come, the button did nothing.

Now the button has `popovertarget` too, and so does the button that closes the list. A browser that has `commandfor` uses it, as before. A browser that does not have it opens the list as a popover: it is not modal, but the same buttons open and close it. With the script, nothing changes.

## 0.6.2 (2026-12-10)

### Features

#### Keep the toasts over every dialog, for the hand too

The toasts were over a dialog for the eye, but not for the hand: a modal `dialog` of the browser makes all of the page inert but itself, and the toasts too. So a toast over an open dialog could not be pressed.

Now a `dialog` and an open `fullscreen` are not modal dialogs of the browser's. They are in the browser's top layer as popovers, and Standard makes the rest of the page inert itself, but not the toasts. While one is open:

- A toast takes presses and focus. Tab gets to it.
- A press on a toast does not close the dialog, and Escape while the focus is in a toast does not either.
- The page behind takes no press and no focus, as before, and a press on it does not take the focus out of the dialog.
- The focus goes into the dialog when it opens, and back to where it was when it closes, as before.

The toasts also go over a popover or a menu before it is first drawn, and over something given the whole screen.

A `dialog` element now has `aria-modal="true"` and `popover="manual"` in place of `closedby`.

#### Let the pages under a place go down the side

`s.navigator` takes `pages: "side"`. Then a wide window has the pages under a place in a column down the side of the page, in place of tabs along its top. This is for a place with more pages than a row of tabs has room for, as a documentation site or a book has.

```ts
s.navigator(
  {
    label: "Contents",
    place: "top",
    pages: "side",
    home: { label: "Home", href: "/" },
    links: [
      {
        label: "Components",
        icon: "widgets",
        links: [
          { label: "Button", href: "/button", current: true },
          { label: "Dialog", href: "/dialog" }
        ]
      }
    ]
  },
  …
)
```

- The pages are one to a row, as in the list a narrow window has, with every name open. A name too long for the column goes onto a second line.
- The column is under the bar, between the navigator and the page, and is there all the time. It is a surface, as the bar is, so it is not taken for part of the page. It stays where it is while the page scrolls. A column longer than the window scrolls by itself, so that the page you are on is always in it.
- The block that marks the page you are on goes down the column from the page you left to the one you reached.
- A dialog keeps clear of the column, as it does of the navigator.
- A narrow window has the pages as it always does: one strip along the top of the page, and the list behind the button of three bars.

`pages: "top"`, which is how it is if `pages` is not given, keeps them as tabs at the top of the page. `Ui.Pages` is the Schema of the two.

The documentation site now has its pages this way: each group of pages is a place of the navigator, and its pages are in a column down the side.

### Fixes

#### Let a dialog go up over the top bar

A `dialog` now goes up to the top of the window, in a wide window and a narrow one. It is over a bar of the navigator along the top, so the dialog has all the height it can get for its task.

- Its ground goes up past the edge of the device, and its title and its button keep clear of that edge.
- The tabs along the bottom and the column at the side are still never under a dialog.
- On a narrow screen it comes down from the top of the window, and goes back up.

The list of pages a narrow window has behind the navigator's button of three bars is now a `dialog` too: the same one, made by the same code. So it goes up to the top of the window as a dialog does, and has the same ground, title and button. It is modal now: the focus stays inside it while it is open, and goes back to the button of three bars when it closes. The name you give as `more.close` is now on its button, as on the button of a dialog, not only read out. The browser still opens and closes the list, and the Model still keeps nothing for it.

#### Let the toasts be pressed over the list of pages

The list of pages that a narrow window has behind the navigator's button is a dialog. Before, it was a modal dialog, so the toasts were seen over it but took no press and no focus. Now it is put in front as a dialog the Model opens is: the page behind it takes no press and no focus, but the toasts do, and a press on a toast does not close the list. Escape and a press outside it close it, as before. With no script, the browser still opens it as a modal dialog.

#### Make each case in the stylesheets in one place

A case that many components have is now made once, and every component that has it uses that one. So two things that are the same look the same. Nothing that worked before stops working.

- A label, a caption or a heading in a component is the class of its role: `s-role-label`, `s-role-caption` or `s-role-heading`. Field labels, facts, table heads, tags, the label of a group of controls, the names of tabs and dialogs, the notes of tiles and stops, the trail, and what is written in a chart all take them.
- The colours that can be read on a ground (`--s-read`, `--s-muted`, `--s-wrong`) are worked out on every element. A thing given an accent of its own now has the right ones, wherever it is.
- A notice, a dialog and the navigator's list of pages are on the page's own ground (`s-tone-paper`). A caution notice, and a card or tile given a colour, are a block of colour (`s-tone-accent`). The navigator's list of pages is a dialog's frame and surface.
- The room over and under a line in a control is `--s-inset`. A pictogram that is all there is in a control is a line high and wide: the buttons of `s.stepper` now have the same pictogram as the button of a field and of the navigator, which is a little larger than before.
- A ratio is a token (`s-ratio-*`), for an image, for `s.fullscreen` and for the picture of a tile.
- The steps of `s.trail` are separated by the arrow of `s.arrow`, a little larger than before.
- A progress bar that does not know how far it is runs in the same way and at the same speed as a skeleton.

#### Put every pictogram in a field in the line of its text

In a field, every part of the box is now made the same way: one line, with the same room over and under it. So the pictogram before what is typed, a word before or after it, the pictogram on the button at its end and the arrow of a list all have their middle in the middle of the box, and the words have one baseline. Before, the pictogram before what is typed was a little high, the words before and after it were higher than what was typed, the pictogram on the button was at its left, and the arrow of a list was low.

The arrow of `s.select` is now `keyboard-arrow-down` from the icon set, which `s.icon` also takes.

## 0.6.1 (2026-12-09)

### Fixes

#### Let the theme in under a strict policy with no nonce

`Standard.theme` puts a stylesheet in the head of the document. Under a Content Security Policy that allows no inline style, the browser lets it in only with the nonce of the page. A page of plain files has no nonce, so there the theme was turned away and the app stayed in the red.

`s.page` now sees when the theme's stylesheet has been turned away, and gives the same text to the document as a stylesheet made by script, which such a policy allows. Nothing changes where the stylesheet is let in: with a nonce, or with no policy.

## 0.6.0 (2026-12-09)

### Breaking Changes

#### Give an app one theme

An app now has one theme, and the theme has one colour: the accent. Every page, every region and every place of the navigator is in it. No part of an app has a colour of its own any more.

These are gone:

- `accent` on `s.page` and on `s.section`.
- `colour` on `s.navigator`: on a group, and on its `brand`. The current place is a block of the accent. A brand mark with no picture and no pictogram is a square of the accent.

In the navigator only what is active is in colour. A place you are not at is in the text colour, as the link home is.

With no theme the accent is the red, as before. To change it, give any colour, as a hex code, in the head of the root component:

```ts
Standard.component(Logic, view, {
  head: () => [Standard.theme("#0a7cff")]
})
```

The theme is everywhere, but faint. The paper and the ink take the hue of its colour at a low chroma, and so does every surface. What is active is a block of the accent at full strength. From that one colour the rest of the theme is worked out: the paper and the ink, muted text and the red of an error on each, how light the block of the accent is, what is written on it, muted text on it, and the accent as text on paper and on ink. The tinted paper is never darker than the neutral white, and the tinted ink never lighter than the neutral black, so the colours of the palette stay as readable. Only the hue of the colour and its chroma are taken, so all of it can be read at 4.5 to 1, whatever the colour. The theme is a stylesheet in the head of the document, not a style on an element, so it works under a Content Security Policy that allows no inline style. It may change while the app runs.

To move an app over: take `accent` off its pages and sections and `colour` off its navigator, and give its colour to `Standard.theme` once, at the root. For a colour of the palette, give its hex code: the red is `#e02421`, the blue `#236af5`.

The eight colours of the palette are still there, for marks that tell things of one kind apart: `colour` on a tag, a bullet, a card, a tile, a progress bar, a radial, a route, and a series of a chart.

- `Standard.component` and `Ui.component` take a third argument, `{ head }`, for what a component puts in the head of the document.
- `Standard.Hex` is the type of a hex code, `#rrggbb` or `#rgb`.
- `Palette.oklch` reads a hex code. `Palette.themed` makes every colour of a theme from any colour, and `Palette.grounds` the tinted paper and ink. `Palette.swatch` and `Palette.like` take the grounds to work on.

#### Make every place of the navigator one press away

In `s.navigator` every place is now a link, and one press goes there. Before, a press on a group only showed its places, so every place was two presses away. A place may still have pages under it, as a second layer, and the navigator puts those at the top of the page.

```ts
s.navigator(
  {
    label: "Contents",
    home: { label: "Home", href: "/" },
    links: [
      { label: "Inbox", icon: "inbox", href: "/inbox", current: true },
      { label: "Drafts", icon: "edit-note", href: "/drafts" }
    ]
  },
  …
)
```

- `links` takes the place of `groups`. A link is `{ label, icon, href, current? }`. Give five at most: that is what the tabs along the bottom of a narrow window have room for.
- `shown`, `onShow`, `open`, `onClose` and `onLeave` are gone, and so is `Ui.Hold`. Nothing of the navigator opens, and the Model keeps nothing for it.
- The current place is a block of the accent. In a change of place the block sweeps from the place you left to the one you reached, as it did between the rows of the pane. The block of `s.tabs` now moves the same way, between views and between links.

A place with pages under it gives them as `links`, in place of its `href`: `{ label: "Payments", icon: "payments", links: [{ label: "Transfer", href: "/transfer", current: true }, { label: "Payees", href: "/payees" }] }`. A press on the place goes to the first of them. While you are at one of them, they are at the top of the page: tabs in a wide window; in a narrow one, the pages as one strip in their order, the one you are at by its name and the others by their pictograms alone, moved along so that the one you are at is always at the start of the row, and a button of three bars, which brings the list of them down in front of the page as a dialog comes. `more: { label, close }` names that button and the one that closes the list. On a page that is under one of them, say `above` on that one: then it alone is shown, as the way back up. The list opens and closes by itself, and the Model keeps nothing for it.

`s.tabs` can also be links by itself: give every item an `href` in place of `value`, and no `name` or `onChange`.

```ts
s.tabs({
  label: "Payments",
  items: [
    { label: "Transfer", href: "/transfer", current: true },
    { label: "Payees", href: "/payees" }
  ]
})
```

- `back` is gone: the navigator has no button that goes back. The browser has one, and so has the device.
- `action` is new: the one thing the app is most for, at the end of the navigator, and in a narrow window at the end of the bar along the top. Give `{ label, icon, href }` for a link, or `{ label, icon, onPress }` for a button. It is a block of the text colour, as a primary button is.

To move an app over: give each group as a place with `links`, say `current` on the page you are at, and take the five options above, `back`, and their messages out of the Model.

A page that the navigator names does not need to say its name again: the block on its place says where you are. The examples and the documentation site now start such a page with what is on it.

#### Take the revolving door out

Nothing turns any more. What turned now moves across, and what is in front of the page stands out by a veil, not by the page turning away.

- **A change of view** moves across the window. When the history goes on, the new view comes in from the side where a line ends, as the old one goes out at the side where it starts. When it goes back they move the other way. `Standard.turn` is now `Standard.travel`; it takes and returns the same things.
- **`s.sheet` is gone, and `s.dialog` is what it was.** A dialog is at the side of the window, moves in from that edge and out again, and takes `side: "start"` and `actions` as a sheet did. With `alert` it is still a question that needs an answer. It is no longer a block of the accent let down from above. Write `s.dialog` where there was `s.sheet`; the options are the same.
- **The page behind a dialog stays where it is.** It does not turn away, and with no navigator it does not slide aside. A veil of half the page's own ground is over everything else in the window: the page is paler in the light scheme and darker in the dark scheme. The veil is there at once and gone at once.
- **A toast** moves in from past the edge of the window, and out the same way.

Principle 6 was "The app is a revolving door". It is now "The app is one canvas": the navigator stays in the window, and everything else moves across.

## 0.5.4 (2026-12-09)

### Fixes

#### Update Effect UI to 4.2.1

Standard now needs Effect 4.2.1 or a later release of Effect 4.

## 0.5.3 (2026-12-08)

### Features

#### Add charts: `lines`, `bars`, `pie`, `radial` and `radar`

Five new components show numbers, in the same language as the rest:

- `s.lines`: how values go from point to point. With `fill`, the series are areas, each on the one before.
- `s.bars`: how large a value is at each point, from 0.
- `s.pie`: how a whole is shared out, in five parts at most, the largest first from twelve o'clock.
- `s.radial`: how far along one thing is, as a ring.
- `s.radar`: one to three things, measured on the same few scales, in the order you give.

There is no tooltip. In `lines` and `bars` each series has its name on the data, and there is no legend. The parts of a `pie` and the things of a `radar` are a list beside the chart, in the order they have in it. With `onSelect`, a press in a column, a press moved along the chart, or the arrow keys choose a point, and the readout over the chart gives the values there on split flaps. Every chart also has its numbers as a table, behind a heading that opens it. `lines` and `bars` have a `compact` form, to be read at a glance beside a number. When the values change, the marks move to the new ones in every browser, Safari too.

`flap` has four more glyphs on its drum: `,` `%` `$` and `+`, after `.`. So a readout can show a price or a per cent, such as "HK$12,300" or "+3.2%". A cell that goes from a figure to a figure still turns through the ten figures only.

#### Add `fullscreen`: one thing given the whole window

`s.fullscreen({ open, label, enter, leave, ratio? }, …)` gives a picture, a map, a chart or anything else the whole window, and gives it back. On the page it has a place of a fixed ratio. With `open` it moves and grows, whole, to the edges of the window, over the navigator too, and goes back to its place the same way. The page behind does not turn for it.

It is the same element all the time, so what is in it is never made again: a map keeps where it was looking, and only gets a new size. One button is the way in and the way out, in the corner where a page starts, and it never hides. Over the window it has a row of its own along the top, so nothing that is shown is under it. Escape asks to leave too. The Model decides, as for a sheet.

Two pictograms are new for it: `open-in-full` and `close-fullscreen`.

#### Give `image` a `srcset` and `sizes`

`s.image` and the `image` of `s.tile` take the same picture at other widths: `srcset: [{ src, width }, …]`. The browser loads the smallest one that fills the place on that screen, so a phone does not load a picture made for a wide window. `src` is still the picture for a browser that does not choose.

`sizes` says how wide the picture is on the page, such as `"(min-width: 48rem) 50vw, 100vw"`. Left out, it is the width of the window. A picture is loaded only when it comes near the window, so a browser that can see the width it is laid out at uses that first.

#### Give `options` and `check` a count

An item of `s.options`, and an `s.check`, take a `count`: how many there are of it, such as how many results choosing it gives in a filter. It is set at the end of the row, in figures that are all as wide, so the counts of a list line up. A check with a count is as wide as what it is in.

`count` is a string. The app writes the number, so it is written the way its language writes numbers: `"1,204"`, `"1’204"` or `"1 204"`.

`s.tabs` and `s.choice` take no count, and one given to them does not compile: a tab names a view, and a segment is as wide as its word.

#### Let `pagination` be links

`s.pagination` takes `href: (page) => string` in place of `onChange`. Every page is then a link, so a page of results has an address of its own: it works with no script, it can be opened in a new tab, and the back button and the place the window was scrolled to are the browser's.

Give `onChange` or `href`, not both; one with both, or with neither, does not compile. With `onChange`, nothing is different. An arrow with nowhere to go is still a button that can't be pressed.

In a narrow place, as on a phone, `s.pagination` is now one row: the two arrows, the first page, the current page and the last page. Before, it went onto two rows.

#### Put a leaf that turns down under the navigator

What turns up is over the navigator for as long as it turns, and what turns down now goes under it, as a thing that falls goes behind the bar it falls past. This is true of a change of view, a `sheet`, a `dialog`, and the pane of the navigator.

Along the bottom a leaf turns up as it comes in, and down as it goes out. Along the top it is the other way round. At the side a leaf turns across the column, and is over it both ways, as before.

In Chrome the old view and the new view of a change of view are now really one over the navigator and one under it. Before, the browser kept them together in one layer, and the navigator was over both.

### Fixes

#### Keep the form of a sheet while it closes

When a sheet closed, what was in it fell to its top while it was still turning or sliding out. Now a sheet keeps its form all the way out, as it has while it is open: its actions stay at its bottom, and on a narrow screen its title, what scrolls and its actions stay in their rows.

#### Keep what a fact says to 68 characters a line

The value of a fact in `s.facts` is text, and a line of it now has 68 characters at most, as a line of `s.text("body", …)` has. Before, a long value went on as wide as what it was in, and was hard to read.

#### Never cut off the name of a tab along the bottom

The tabs of the navigator along the bottom were all as wide as each other, and a long name, such as "Mortgage" in six tabs on a phone, was cut off with no sign. Now a tab is never narrower than the longest word of its name, and a name of two words goes onto two lines. While they fit, the tabs are still as wide as each other.

When more groups are given than fit, the bar scrolls sideways, as tabs do. There is no "More" tab: the places are already one press behind each group. The bar is made for four or five groups, each named in one or two short words.

#### Send a word from an input method once, when it is done

With an input method, as for Chinese, Japanese or Korean, `s.field` and `s.textarea` sent `onInput` for every key while a word was being put together, so a search could start on letters that were not yet a word. Now nothing is sent while the word is being put together, and `onInput` is sent once, with the word, when it is done. Typing with no input method is sent at once, as before.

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

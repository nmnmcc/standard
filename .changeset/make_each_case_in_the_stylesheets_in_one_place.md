---
default: patch
---

# Make each case in the stylesheets in one place

A case that many components have is now made once, and every component that has it uses that one. So two things that are the same look the same. Nothing that worked before stops working.

- A label, a caption or a heading in a component is the class of its role: `s-role-label`, `s-role-caption` or `s-role-heading`. Field labels, facts, table heads, tags, the label of a group of controls, the names of tabs and dialogs, the notes of tiles and stops, the trail, and what is written in a chart all take them.
- The colours that can be read on a ground (`--s-read`, `--s-muted`, `--s-wrong`) are worked out on every element. A thing given an accent of its own now has the right ones, wherever it is.
- A notice, a dialog and the navigator's list of pages are on the page's own ground (`s-tone-paper`). A caution notice, and a card or tile given a colour, are a block of colour (`s-tone-accent`). The navigator's list of pages is a dialog's frame and surface.
- The room over and under a line in a control is `--s-inset`. A pictogram that is all there is in a control is a line high and wide: the buttons of `s.stepper` now have the same pictogram as the button of a field and of the navigator, which is a little larger than before.
- A ratio is a token (`s-ratio-*`), for an image, for `s.fullscreen` and for the picture of a tile.
- The steps of `s.trail` are separated by the arrow of `s.arrow`, a little larger than before.
- A progress bar that does not know how far it is runs in the same way and at the same speed as a skeleton.

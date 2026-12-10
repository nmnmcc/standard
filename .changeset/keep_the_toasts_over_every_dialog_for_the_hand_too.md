---
default: minor
---

# Keep the toasts over every dialog, for the hand too

The toasts were over a dialog for the eye, but not for the hand: a modal `dialog` of the browser makes all of the page inert but itself, and the toasts too. So a toast over an open dialog could not be pressed.

Now a `dialog` and an open `fullscreen` are not modal dialogs of the browser's. They are in the browser's top layer as popovers, and Standard makes the rest of the page inert itself, but not the toasts. While one is open:

- A toast takes presses and focus. Tab gets to it.
- A press on a toast does not close the dialog, and Escape while the focus is in a toast does not either.
- The page behind takes no press and no focus, as before, and a press on it does not take the focus out of the dialog.
- The focus goes into the dialog when it opens, and back to where it was when it closes, as before.

The toasts also go over a popover or a menu before it is first drawn, and over something given the whole screen.

A `dialog` element now has `aria-modal="true"` and `popover="manual"` in place of `closedby`.

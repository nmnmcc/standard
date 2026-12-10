---
default: patch
---

# Let a dialog go up over the top bar

A `dialog` now goes up to the top of the window, in a wide window and a narrow one. It is over a bar of the navigator along the top, so the dialog has all the height it can get for its task.

- Its ground goes up past the edge of the device, and its title and its button keep clear of that edge.
- The tabs along the bottom and the column at the side are still never under a dialog.
- On a narrow screen it comes down from the top of the window, and goes back up.

The list of pages a narrow window has behind the navigator's button of three bars is now a `dialog` too: the same one, made by the same code. So it goes up to the top of the window as a dialog does, and has the same ground, title and button. It is modal now: the focus stays inside it while it is open, and goes back to the button of three bars when it closes. The name you give as `more.close` is now on its button, as on the button of a dialog, not only read out. The browser still opens and closes the list, and the Model still keeps nothing for it.

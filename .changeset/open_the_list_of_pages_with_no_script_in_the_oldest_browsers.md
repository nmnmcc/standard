---
default: patch
---

# Open the list of pages with no script in the oldest browsers

In 0.6.2 the button of three bars in the navigator opens the list of pages with `commandfor`. Safari before 26.2, and Chrome and Edge before 135, do not have `commandfor`. So there, on a page whose script has not come yet, or does not come, the button did nothing.

Now the button has `popovertarget` too, and so does the button that closes the list. A browser that has `commandfor` uses it, as before. A browser that does not have it opens the list as a popover: it is not modal, but the same buttons open and close it. With the script, nothing changes.

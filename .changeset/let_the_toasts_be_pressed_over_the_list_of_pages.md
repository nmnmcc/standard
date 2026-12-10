---
default: patch
---

# Let the toasts be pressed over the list of pages

The list of pages that a narrow window has behind the navigator's button is a dialog. Before, it was a modal dialog, so the toasts were seen over it but took no press and no focus. Now it is put in front as a dialog the Model opens is: the page behind it takes no press and no focus, but the toasts do, and a press on a toast does not close the list. Escape and a press outside it close it, as before. With no script, the browser still opens it as a modal dialog.

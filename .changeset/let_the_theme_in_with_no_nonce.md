---
default: patch
---

# Let the theme in under a strict policy with no nonce

`Standard.theme` puts a stylesheet in the head of the document. Under a Content Security Policy that allows no inline style, the browser lets it in only with the nonce of the page. A page of plain files has no nonce, so there the theme was turned away and the app stayed in the red.

`s.page` now sees when the theme's stylesheet has been turned away, and gives the same text to the document as a stylesheet made by script, which such a policy allows. Nothing changes where the stylesheet is let in: with a nonce, or with no policy.

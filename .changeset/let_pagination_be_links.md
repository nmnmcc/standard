---
default: minor
---

# Let `pagination` be links

`s.pagination` takes `href: (page) => string` in place of `onChange`. Every page is then a link, so a page of results has an address of its own: it works with no script, it can be opened in a new tab, and the back button and the place the window was scrolled to are the browser's.

Give `onChange` or `href`, not both; one with both, or with neither, does not compile. With `onChange`, nothing is different. An arrow with nowhere to go is still a button that can't be pressed.

In a narrow place, as on a phone, `s.pagination` is now one row: the two arrows, the first page, the current page and the last page. Before, it went onto two rows.

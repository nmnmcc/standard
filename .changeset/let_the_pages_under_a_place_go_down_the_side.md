---
default: minor
---

# Let the pages under a place go down the side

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

---
default: major
---

# Make every place of the navigator one press away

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

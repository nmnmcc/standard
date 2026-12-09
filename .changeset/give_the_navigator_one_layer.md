---
default: major
---

# Give the navigator one layer

`s.navigator` now has one layer: the places of the app, each a link, and one press goes there. It had two: groups, and the places of the group that was pressed, so every place was two presses away.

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

What was under a group is now reached from the page of its place. For that, `s.tabs` can be links: give every item an `href` in place of `value`, and no `name` or `onChange`. Put the tabs at the top of each of those pages.

```ts
s.tabs({
  label: "Payments",
  items: [
    { label: "Transfer", href: "/transfer", current: true },
    { label: "Payees", href: "/payees" }
  ]
})
```

To move an app over: make each group a link to the first of its places, say `current` for the group the page is in, take the five options above and their messages out of the Model, and give the places of each group as tabs on their pages.

A page that the navigator names does not need to say its name again: the block on its place says where you are. The examples and the documentation site now start such a page with what is on it.

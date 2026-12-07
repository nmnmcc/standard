---
default: minor
---

# Tell the Model when the navigator is left

`navigator` has a new option, `onLeave`. It is sent when a press or the focus
lands outside the navigator, while it shows a group that the current place is
not in, or while its places are open as a sheet or a menu. Like `onClose`, it
is told how the navigator is held. Have the Model show the group of the
current place again, and close the navigator unless it is docked:

```ts
s.navigator({
  // ...
  shown: model.group ?? here,
  onLeave: (as) => Message.LeftNavigator({ as })
})

// In the update:
LeftNavigator: ($, { as }) => $.evolve({ group: null, pane: (pane) => (as === "docked" ? pane : null) })
```

Without `onLeave` nothing is different: the group that was pressed stays
shown, and the places stay open.

A navigator that closes and shows another group in the same update now
turns out the places it had. Before, the list of the other group was put in
the pane at once, and that list was the one seen to turn out.

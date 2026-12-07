---
default: minor
---

# Tell the Model when the navigator is left

`navigator` has a new option, `onLeave`. It is sent when a press or the focus
lands outside the navigator while it shows a group that the current place is
not in. Have the Model show the group of the current place again:

```ts
s.navigator({
  // ...
  shown: model.group ?? here,
  onLeave: Message.LeftNavigator() // the Model puts `group` back to `null`
})
```

Without `onLeave` nothing is different: the group that was pressed stays
shown.

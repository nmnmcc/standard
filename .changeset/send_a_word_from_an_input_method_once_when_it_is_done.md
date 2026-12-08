---
default: patch
---

# Send a word from an input method once, when it is done

With an input method, as for Chinese, Japanese or Korean, `s.field` and `s.textarea` sent `onInput` for every key while a word was being put together, so a search could start on letters that were not yet a word. Now nothing is sent while the word is being put together, and `onInput` is sent once, with the word, when it is done. Typing with no input method is sent at once, as before.

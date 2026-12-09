---
default: major
---

# Take the revolving door out

Nothing turns any more. What turned now moves across, and what is in front of the page stands out by a veil, not by the page turning away.

- **A change of view** moves across the window. When the history goes on, the new view comes in from the side where a line ends, as the old one goes out at the side where it starts. When it goes back they move the other way. `Standard.turn` is now `Standard.travel`; it takes and returns the same things.
- **`s.sheet` is gone, and `s.dialog` is what it was.** A dialog is at the side of the window, moves in from that edge and out again, and takes `side: "start"` and `actions` as a sheet did. With `alert` it is still a question that needs an answer. It is no longer a block of the accent let down from above. Write `s.dialog` where there was `s.sheet`; the options are the same.
- **The page behind a dialog stays where it is.** It does not turn away, and with no navigator it does not slide aside. A veil of half the page's own ground is over everything else in the window: the page is paler in the light scheme and darker in the dark scheme. The veil is there at once and gone at once.
- **A toast** moves in from past the edge of the window, and out the same way.

Principle 6 was "The app is a revolving door". It is now "The app is one canvas": the navigator stays in the window, and everything else moves across.

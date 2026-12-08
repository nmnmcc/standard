/**
 * The oldest browsers Standard works in, and what is not there in them.
 *
 * This is the one place the list is kept. The library, the documentation
 * site and the examples are built for it, the documentation site shows it,
 * and the tests keep the stylesheets in step with it.
 */

/**
 * The oldest version of each browser Standard works in, in the form Vite
 * takes as `build.target`. Safari is the same on iPhone and iPad, and Edge
 * is the same as Chrome.
 */
export const browsers = ["safari18.2", "ios18.2", "chrome131", "edge131", "firefox147"] as const

/**
 * In these browsers and every later version, a page does all it does in
 * the newest version of the same browser, and moves in the same way. A
 * few finishing touches came later than the oldest of them: these. Without
 * one, nothing stops working, and nothing is out of place.
 *
 * Each is named by its key in MDN's browser-compat-data, and says in
 * which browsers it is not there and what is seen there in place of it.
 * The tests make certain that the list is complete and that each line is
 * true. Something that is not there even in the newest version of a
 * browser is not on the list: there, every version is the same.
 */
export const touches = [
  {
    feature: "css.properties.field-sizing",
    in: "Safari before 26.2 and Firefox before 152",
    seen: "A text area does not get longer as more text is put in it: it scrolls."
  },
  {
    feature: "css.properties.text-wrap.pretty",
    in: "Safari before 26",
    seen: "The last line of a paragraph may be one short word."
  },
  {
    feature: "css.properties.hanging-punctuation",
    in: "Safari before 26.5",
    seen: "A quotation mark at the start of a paragraph is inside its edge, not outside it."
  },
  {
    feature: "css.properties.scrollbar-color",
    in: "Safari before 26.2",
    seen: "The scroll bar of a carousel is in the colours of the system, not in the colour of the text."
  },
  {
    feature: "css.selectors.details-content",
    in: "Safari before 18.4",
    seen: "Nothing that is seen. A disclosure opens and closes at once, as it does in every Safari."
  },
  {
    feature: "css.properties.overscroll-behavior",
    in: "Chrome before 144 and Firefox before 150",
    seen: "Scrolling on a box with its own scroll, such as a sheet or a dialog, scrolls the page behind it when the box is short enough to have nothing to scroll."
  },
  {
    feature: "css.properties.overscroll-behavior-inline",
    in: "Chrome before 144 and Firefox before 150",
    seen: "Scrolling sideways on a row with its own scroll, such as tabs or a carousel, goes on to the page when the row is short enough to have nothing to scroll."
  },
  {
    feature: "css.properties.overscroll-behavior-y",
    in: "Chrome before 144 and Firefox before 150",
    seen: "On a touch screen, on a page with a pager that turns when it is pulled, the page may also be pulled off its edge, or the page may load again, while a finger pulls past its top or bottom."
  },
  {
    feature: "css.types.attr.type_function",
    in: "Safari before 27.3, Chrome before 133 and Firefox before 155",
    seen: "In the navigator, the block that marks the current place does not move from row to row: the row of that place is marked."
  }
] as const

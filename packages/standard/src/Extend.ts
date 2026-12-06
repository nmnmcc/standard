/**
 * The door for a layer built on the language, as `Ui` is.
 *
 * It makes nodes out of what `h` builds and opens them again, so whoever
 * imports it answers for the result being Swiss. A page that doesn't import
 * this entry can't leave the system.
 *
 * @since 0.3.0
 */
export { type Child, component, content, contents, type Kind, node, type Node } from "./Node.ts"
export { builders } from "./Standard.ts"
/** The classes of a button, for an element that looks like one and does something else, such as open a menu. */
export { look as button } from "./standard/button/button.ts"
export { accent, gap, pad, tone } from "./standard/tokens/classes.ts"

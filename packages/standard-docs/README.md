# @nmnmcc/standard-docs

The documentation site of Standard. It is built with `@nmnmcc/standard` and nothing else:
every page is a view built with `s`, and the site's only CSS of its own is `src/font.css`, which sets the typeface (the Geist and Geist Mono variable fonts). That is the one thing Standard leaves to an app. So the site is itself the best example of how to use the library.

```sh
pnpm dev     # at the root of the workspace: builds the library, then starts this site
pnpm build   # outputs dist/; routes live in the URL fragment, so it can be served from any folder, or opened from disk
```

## Structure

| File             | Contents                                                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `src/routes.ts`  | The routes: `/`, `/docs/:slug`, and a catch-all                                                                                   |
| `src/model.ts`   | The Model and the messages: the current page, and the state of every demo                                                         |
| `src/Docs.ts`    | How a page is laid out: the navigator at one edge, the pages of a group listed at its place, and the name of a page in large type |
| `src/parts.ts`   | Parts of a page: the example (a live demo with its code), the options table, the template for a component page                    |
| `src/pages/*.ts` | Page content: the language and its foundations, the components, the reference                                                     |

## What it demonstrates

The site's navigation is one navigator. By default it is at the side; on the Navigator page it can be moved to the top or the bottom. In a narrow window it is always along the bottom.

- **The navigator**: one layer. Its four places are the four groups of pages (icon and name), each one press away. At the start of the bar is the link home. The place you are at is one solid block of the accent (the red, or the colour of a theme given on the Colour page). A place does not say its name again: it lists the pages of its group, each by its name. On the Navigator page you can change its place (side, top or bottom).
- **The page header is on the page's own ground**, and the name of the page is the largest text on it; at the bottom of the page is a `pager` that names the previous and the next page, two blocks side by side.
- **On a change of page the whole page moves across and the navigator stays**: `update` calls `$.viewTransition(Standard.travel(from, to))` with the entry of the history the page was at and the one it is going to. A page the history goes on to comes in at one side, as the one that is left goes out at the other; going back moves them the other way. Nothing fades.
- **No hover effect**: a pointer resting on anything changes nothing.

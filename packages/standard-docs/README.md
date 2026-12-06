# @nmnmcc/standard-docs

The documentation site of Standard. It is built with `@nmnmcc/standard` and nothing else:
every page is a view built with `s`, and the site's only CSS of its own is `src/font.css`, which sets the typeface (the Geist and Geist Mono variable fonts). That is the one thing Standard leaves to an app. So the site is itself the best example of how to use the library.

```sh
pnpm dev     # at the root of the workspace: builds the library, then starts this site
pnpm build   # outputs dist/; routes live in the URL fragment, so it can be served from any folder, or opened from disk
```

## Structure

| File             | Contents                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `src/routes.ts`  | The routes: `/`, `/docs/:slug`, and a catch-all                                                                               |
| `src/model.ts`   | The Model and the messages: the current page, whether the navigator is open and which group it shows, the state of every demo |
| `src/Docs.ts`    | How a page is laid out: the navigator at one edge, and the page header a block of its group's colour                          |
| `src/parts.ts`   | Parts of a page: the example (a live demo with its code), the options table, the template for a component page                |
| `src/pages/*.ts` | Page content: the language and its foundations, the components, the reference                                                 |

## What it demonstrates

The site's navigation is one navigator. By default it is at the side; on the Navigator page it can be moved to the top or the bottom. In a narrow window it is always along the bottom.

- **The navigator**: two levels. The first is the four groups (icon and name); the second is the pages of the selected group. Normally it is closed; pressing the hamburger button or a group opens it. The selected group and its second level are one solid block of the group's colour (red, blue, yellow, green), and the current page is a block with those colours inverted. On the Navigator page you can change its place (side, top or bottom) and switch between its two modes, docked and drawer.
- **The page header is one solid block of its group's colour**, and the name of the page is the largest text on it; at the bottom of the page is a `pager` that names the previous and the next page, two blocks side by side.
- **On a change of page the whole page turns and the navigator stays**: `update` calls `$.viewTransition(Canvas.travel(from, to))`. The canvas, made with `Standard.canvas`, says the order of the pages, which is the navigator's: the groups, and in each its pages. A later page turns in on the navigator, over the one that is left, and for an earlier page the one that is left turns out. Nothing fades.
- **No hover effect**: a pointer resting on anything changes nothing.

# standard

The Standard design language and its implementation. A pnpm workspace.

| Path | Contents |
| --- | --- |
| `packages/standard` | `@nmnmcc/standard`: the library itself. The `Standard` module is the language: the grid, typography, flat colour, no ornament, the direction of a view transition. The `Ui` module is the interactive components built with it |
| `packages/standard-docs` | `@nmnmcc/standard-docs`: the documentation site. It is built with that library and nothing else, and is itself the best example of how to use it |
| `examples/poster` | A poster page, built with the `Standard` module only |
| `examples/station` | A station page, built with the `Ui` module |
| `examples/bank` | Live at <https://nmnmcc.github.io/standard/examples/bank/>. A whole banking app: sign-in, accounts, transfers, payees, cards, goals and settings. It is the test of whether the language is enough for a real product |

```sh
pnpm install
pnpm build         # build the library, the documentation site and the examples
pnpm check         # type-check, including the cases that must fail to compile
pnpm test          # run the tests
pnpm dev           # start the documentation site
pnpm dev:station   # start the station example
pnpm dev:poster    # start the poster example
pnpm dev:bank      # start the bank example
```

The eight principles of the design language are on the Principles page of the documentation site (`packages/standard-docs/src/pages/language.ts`).

## Licence

[MIT](LICENSE).

Third-party content shipped with the package keeps its own licence: the icons inlined in `dist/standard.css` are from [Material Symbols](https://github.com/google/material-design-icons) (Apache-2.0); the [Geist](https://github.com/vercel/geist-font) and Geist Mono fonts used by the documentation site are under the SIL Open Font License 1.1.

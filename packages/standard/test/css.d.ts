/** What Vite gives a test that asks for every stylesheet of a folder as text. */
interface ImportMeta {
  readonly glob: (
    pattern: string,
    options: { readonly query: "?raw"; readonly import: "default"; readonly eager: true }
  ) => Record<string, string>
}

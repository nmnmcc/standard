import * as Data from "../data.ts"
import { all, found, Message, type Model, type Page, perPage, type S, years } from "../model.ts"
import { rows } from "./shared.ts"

export const archive = (s: S, model: Model): Page => {
  const hits = found(model)
  const pages = Math.max(1, Math.ceil(hits.length / perPage))
  // A page that is no longer there, after a filter has left fewer, is the last one.
  const page = Math.min(model.page, pages)
  const shown = hits.slice((page - 1) * perPage, page * perPage)
  const filtered = model.search.trim() !== "" || model.topic !== "" || model.year !== ""
  return {
    title: "Archive",
    lead: `Everything that has come out: ${all(model).length} articles since ${years(model).at(-1) ?? "the start"}.`,
    body: [
      s.grid(
        { align: "end" },
        s.col(
          { span: 5 },
          s.field({
            name: "search",
            label: "Search the articles",
            type: "search",
            icon: "search",
            value: model.search,
            onInput: (value) => Message.TypedSearch({ value }),
            placeholder: "Clock, contrast, ragged…",
            autoComplete: "off",
            ...(model.search === ""
              ? {}
              : {
                  action: {
                    icon: "close" as const,
                    label: "Clear the search",
                    onPress: Message.TypedSearch({ value: "" })
                  }
                })
          })
        ),
        s.col(
          { span: 3 },
          s.select({
            name: "topic",
            label: "Topic",
            value: model.topic,
            onChange: (value) => Message.ChoseFilter({ key: "topic", value }),
            options: [
              { value: "", label: "Every topic" },
              ...Data.Topic.literals.map((id) => ({ value: id, label: Data.topics[id].label }))
            ]
          })
        ),
        s.col(
          { span: 2 },
          s.select({
            name: "year",
            label: "Year",
            value: model.year,
            onChange: (value) => Message.ChoseFilter({ key: "year", value }),
            options: [{ value: "", label: "Every year" }, ...years(model).map((year) => ({ value: year, label: year }))]
          })
        ),
        s.col(
          { span: 2 },
          s.select({
            name: "sort",
            label: "Order",
            value: model.sort,
            onChange: (value) => Message.ChoseFilter({ key: "sort", value }),
            options: [
              { value: "newest", label: "Newest first" },
              { value: "oldest", label: "Oldest first" },
              { value: "liked", label: "Most liked" }
            ]
          })
        )
      ),
      s.stack(
        { gap: 4 },
        s.row(
          { gap: 4, align: "baseline" },
          s.text(
            "body",
            s.em("strong", `${hits.length} ${hits.length === 1 ? "article" : "articles"}`),
            pages > 1 && s.em("muted", ` · page ${page} of ${pages}`)
          ),
          filtered &&
            hits.length > 0 &&
            s.button({ kind: "secondary", icon: "close", onClick: Message.ClearedFilters() }, "Show everything")
        ),
        hits.length === 0
          ? s.notice(
              {
                title: "No article matches",
                actions: [{ primary: true, label: "Show everything", icon: "close", onPress: Message.ClearedFilters() }]
              },
              s.text("body", "Try one word instead of several, or another topic or year.")
            )
          : rows(s, model, shown),
        pages > 1 &&
          s.pagination({
            label: "Pages of the archive",
            page,
            count: pages,
            onChange: (to) => Message.ChosePage({ page: to }),
            previous: "The page before",
            next: "The next page"
          })
      )
    ]
  }
}

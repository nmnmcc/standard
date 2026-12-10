/**
 * `table`: a table of text.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import text from "../text/text.module.css"
import styles from "./table.module.css"

export const table = <Msg>(h: Html.H<Msg>) => ({
  /** A table of text. Numeric columns are set flush right in tabular figures. */
  table: (options: {
    readonly columns: ReadonlyArray<{ readonly title: string; readonly numeric?: boolean }>
    readonly rows: ReadonlyArray<ReadonlyArray<string>>
  }): Node<"block", Msg> => {
    const numeric = (index: number) => options.columns[index]?.numeric === true && styles.numeric
    return node(
      h.table
        .class(styles.table)
        .children(
          h.thead.children(
            h.tr.children(
              options.columns.map((column, index) =>
                h.th.attr("scope", "col").class(text["role-label"], numeric(index)).children(column.title)
              )
            )
          ),
          h.tbody.children(
            options.rows.map((row) =>
              h.tr.children(row.map((cell, index) => h.td.class(numeric(index)).children(cell)))
            )
          )
        )
    )
  }
})

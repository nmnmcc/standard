/**
 * `board`: a list you scan for one row.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { type Child, contents as inner, node, type Node } from "../../Node.ts"
import { tone } from "../../standard/tokens/classes.ts"
import type { Only, Tone } from "../../standard/tokens/tokens.ts"
import text from "../../standard/text/text.module.css"
import control from "../control/control.module.css"
import styles from "./board.module.css"

export const board = <Msg>(h: Html.H<Msg>) => ({
  /**
   * A list you scan for one row: short text, in tabular figures. A row
   * with `onSelect` takes a press anywhere on it, and the keyboard reaches
   * it by its first cell. A cell is text with nothing to load: because the
   * cells have no requirements, the types of rows built in a `map` are
   * inferred cleanly.
   */
  board: (options: {
    readonly label: string
    readonly columns: ReadonlyArray<{
      readonly title: string
      readonly numeric?: boolean
      /** The width of page the column is shown at. One that can be done without is left out of a narrow page, so the rows still fit. */
      readonly only?: Only
    }>
    readonly rows: ReadonlyArray<{
      readonly cells: ReadonlyArray<Child<"inline", Msg>>
      readonly onSelect?: Msg
    }>
    readonly tone?: Tone
    /** Rows at the size of body text, for a list that is long or has much in each row. */
    readonly dense?: boolean
  }): Node<"block", Msg> => {
    const numeric = (index: number) => [
      options.columns[index]?.numeric === true && styles.numeric,
      options.columns[index]?.only === "wide" && styles["board-wide"],
      options.columns[index]?.only === "narrow" && styles["board-narrow"]
    ]
    return node(
      h.div
        .class(
          styles.board,
          options.dense === true && styles["board-dense"],
          options.tone !== undefined && tone(options.tone)
        )
        .children(
          h.table.attr("aria-label", options.label).children(
            h.thead.children(
              h.tr.children(
                options.columns.map((column, index) =>
                  h.th
                    .attr("scope", "col")
                    .class(text["role-label"], ...numeric(index))
                    .children(column.title)
                )
              )
            ),
            h.tbody.children(
              options.rows.map(({ cells, onSelect }) => {
                const row = h.tr.children(
                  cells.map((cell, index) =>
                    h.td
                      .class(...numeric(index))
                      .children(
                        onSelect !== undefined && index === 0
                          ? h.button.attr("type", "button").children(inner([cell]))
                          : inner([cell])
                      )
                  )
                )
                // The button has no handler of its own: its click bubbles up to the row's.
                return onSelect === undefined
                  ? row
                  : row.class(control.control, styles["board-row"]).on("click", onSelect)
              })
            )
          )
        )
    )
  }
})

/**
 * `field`, `textarea` and `select`: a labelled input.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import styles from "./field.module.css"

export const field = <Msg>(h: Html.H<Msg>) => ({
  /** A labelled text input, with the error the Model holds for it. */
  field: (options: {
    readonly name: string
    readonly label: string
    readonly value: string
    readonly onInput: (value: string) => Msg
    readonly type?: "text" | "email" | "password" | "search" | "tel" | "url" | "number" | "date" | "time"
    readonly placeholder?: string
    /** What to enter, shown under the field. */
    readonly hint?: string
    /** Values the browser suggests as the person types. */
    readonly suggestions?: ReadonlyArray<string>
    readonly error?: string | null
    readonly disabled?: boolean
  }): Node<"block", Msg> => {
    const id = h.id(`s-field-${options.name}`)
    const described = [
      options.hint === undefined ? [] : [`${id}-hint`],
      options.error === undefined || options.error === null || options.error === "" ? [] : [`${id}-error`]
    ].flat().join(" ")
    const error = options.error === undefined || options.error === null || options.error === ""
      ? undefined
      : options.error
    return node(
      h.div.class(styles.field).children(
        h.label.attr("for", id).children(options.label),
        h.input
          .attr("id", id)
          .attr("name", options.name)
          .attr("type", options.type ?? "text")
          .attr("placeholder", options.placeholder)
          .attr("aria-invalid", error === undefined ? undefined : "true")
          .attr("aria-describedby", described === "" ? undefined : described)
          .attr("list", options.suggestions === undefined ? undefined : `${id}-list`)
          .disabled(options.disabled === true)
          .value(options.value)
          .on("input", ({ value }) => options.onInput(value)),
        options.suggestions !== undefined && h.datalist.attr("id", `${id}-list`).children(
          options.suggestions.map((value) => h.option.attr("value", value))
        ),
        options.hint !== undefined && h.p.class(styles.hint).attr("id", `${id}-hint`).children(options.hint),
        error !== undefined && h.p.attr("id", `${id}-error`).attr("role", "alert").children(error)
      )
    )
  },

  /** A labelled text input of several lines. It grows with what is typed. */
  textarea: (options: {
    readonly name: string
    readonly label: string
    readonly value: string
    readonly onInput: (value: string) => Msg
    readonly placeholder?: string
    readonly disabled?: boolean
  }): Node<"block", Msg> => {
    const id = h.id(`s-field-${options.name}`)
    return node(
      h.div.class(styles.field).children(
        h.label.attr("for", id).children(options.label),
        h.textarea
          .attr("id", id)
          .attr("name", options.name)
          .attr("rows", "3")
          .attr("placeholder", options.placeholder)
          .disabled(options.disabled === true)
          .value(options.value)
          .on("input", ({ value }) => options.onInput(value))
      )
    )
  },

  /** A labelled choice from a list, using the browser's own picker: a wheel under a finger, a dropdown under a mouse. */
  select: <A extends string>(options: {
    readonly name: string
    readonly label: string
    readonly value: A
    readonly onChange: (value: string) => Msg
    readonly options: ReadonlyArray<{ readonly value: A; readonly label: string }>
    readonly disabled?: boolean
  }): Node<"block", Msg> => {
    const id = h.id(`s-field-${options.name}`)
    return node(
      h.div.class(styles.field).children(
        h.label.attr("for", id).children(options.label),
        h.div.class(styles.select).children(
          h.select
            .attr("id", id)
            .attr("name", options.name)
            .disabled(options.disabled === true)
            .on("change", ({ value }) => options.onChange(value))
            .children(
              options.options.map((option) =>
                h.option.attr("value", option.value).selected(option.value === options.value).children(option.label)
              )
            )
        )
      )
    )
  }
})

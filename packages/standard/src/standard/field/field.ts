/**
 * `field`, `textarea` and `select`: a labelled input.
 *
 * @since 0.4.0
 */
import type { Html } from "effect/ui/html"
import { node, type Node } from "../../Node.ts"
import { type Icon, iconOf } from "../icon/icon.ts"
import text from "../text/text.module.css"
import styles from "./field.module.css"

/** What every input has around it: its name, its label, and what is said about it. */
export interface Frame {
  readonly name: string
  readonly label: string
  /** What to enter, shown under the field. */
  readonly hint?: string
  /** What is wrong with the value as it stands. It colours the field red and is read out. */
  readonly error?: string | null
  /** It has to be filled in: the label says so, and so does a screen reader. The Model still checks it. */
  readonly required?: boolean
  readonly disabled?: boolean
  /** Given when the caret leaves the field: the moment to check what was typed. */
  readonly onBlur?: unknown
}

/** One thing to do with what is typed, as a button at the end of the box: clear it, show it, paste into it. */
export interface Action<Msg> {
  readonly icon: Icon
  /** What the button does, for a screen reader. */
  readonly label: string
  readonly onPress: Msg
}

const parts = <Msg>(h: Html.H<Msg>, options: Frame & { readonly value?: string; readonly maxLength?: number }) => {
  const id = h.id(`s-field-${options.name}`)
  const error =
    options.error === undefined || options.error === null || options.error === "" ? undefined : options.error
  const described = [options.hint === undefined ? [] : [`${id}-hint`], error === undefined ? [] : [`${id}-error`]]
    .flat()
    .join(" ")
  const used = options.value?.length ?? 0
  return {
    id,
    invalid: error === undefined ? undefined : ("true" as const),
    described: described === "" ? undefined : described,
    required: options.required === true ? ("true" as const) : undefined,
    /** The label, and across from it how much of the room is used. */
    head: [
      h.label
        .class(text["role-label"])
        .attr("for", id)
        .children(
          options.label,
          options.required === true && h.span.class(styles.must).attr("aria-hidden", "true").children(" *")
        ),
      options.maxLength !== undefined &&
        h.span
          .class(styles.count, used >= options.maxLength && styles.full)
          .attr("aria-hidden", "true")
          .children(`${used} / ${options.maxLength}`)
    ],
    /** What is said under the box. */
    foot: [
      options.hint !== undefined && h.p.class(text["role-caption"]).attr("id", `${id}-hint`).children(options.hint),
      error !== undefined &&
        h.p.class(text["role-caption"]).attr("id", `${id}-error`).attr("role", "alert").children(error)
    ]
  }
}

export const field = <Msg>(h: Html.H<Msg>) => {
  /** A pictogram or a unit in the box. It is a label, so a press on it puts the caret in the input. */
  const affix = (id: string, content: Icon | string | undefined, icon: boolean) =>
    content !== undefined &&
    h.label
      .class(styles.affix)
      .attr("for", id)
      .children(icon ? iconOf(h, content as Icon) : content)
  const act = (action: Action<Msg> | undefined, disabled: boolean | undefined) =>
    action !== undefined &&
    h.button
      .class(styles.act)
      .attr("type", "button")
      .attr("aria-label", action.label)
      .disabled(disabled === true)
      .on("click", action.onPress)
      .children(iconOf(h, action.icon, undefined, "alone"))

  return {
    /** A labelled text input, a filled block that is framed only while it is written in, with the error the Model holds for it. */
    field: (
      options: Omit<Frame, "onBlur"> & {
        readonly value: string
        readonly onInput: (value: string) => Msg
        readonly onBlur?: Msg
        readonly type?:
          | "text"
          | "email"
          | "password"
          | "search"
          | "tel"
          | "url"
          | "number"
          | "date"
          | "time"
          | "datetime-local"
          | "month"
        readonly placeholder?: string
        /** A pictogram at the start of the box that says what goes in it: a magnifier for a search, a lock for a password. */
        readonly icon?: Icon
        /** Words before what is typed, such as a currency or a country code. They are read out with the label. */
        readonly prefix?: string
        /** Words after what is typed, such as a unit. They are read out with the label. */
        readonly suffix?: string
        /** A button at the end of the box. */
        readonly action?: Action<Msg>
        /** The keyboard a touch screen offers: the digits for a code, the digits and a point for an amount. */
        readonly inputMode?: "text" | "numeric" | "decimal" | "tel" | "email" | "url" | "search"
        /** What the browser may fill in, by the names of HTML's `autocomplete`: `"email"`, `"current-password"`, `"one-time-code"`, or `"off"`. */
        readonly autoComplete?: string
        /** The field the keyboard is in when the page, or the dialog it is in, opens. One at most. */
        readonly autoFocus?: boolean
        /** The most characters it takes. The count is shown across from the label. */
        readonly maxLength?: number
        /** The least, the most and the step of a number, a date or a time. */
        readonly min?: number | string
        readonly max?: number | string
        readonly step?: number | string
        /** It shows a value that can be copied but not changed, and is drawn as a block, not as a box. */
        readonly readOnly?: boolean
        /** Values the browser suggests as the person types. */
        readonly suggestions?: ReadonlyArray<string>
      }
    ): Node<"block", Msg> => {
      const { described, foot, head, id, invalid, required } = parts(h, options)
      const input = h.input
        .attr("id", id)
        .attr("name", options.name)
        .attr("type", options.type ?? "text")
        .attr("placeholder", options.placeholder)
        .attr("inputmode", options.inputMode)
        .attr("autocomplete", options.autoComplete)
        .attr("autofocus", options.autoFocus === true ? "" : undefined)
        .attr("maxlength", options.maxLength === undefined ? undefined : String(options.maxLength))
        .attr("min", options.min === undefined ? undefined : String(options.min))
        .attr("max", options.max === undefined ? undefined : String(options.max))
        .attr("step", options.step === undefined ? undefined : String(options.step))
        .attr("readonly", options.readOnly === true ? "" : undefined)
        .attr("aria-required", required)
        .attr("aria-invalid", invalid)
        .attr("aria-describedby", described)
        .attr("list", options.suggestions === undefined ? undefined : `${id}-list`)
        .disabled(options.disabled === true)
        .value(options.value)
        .on("input", ({ composing, value }) => (composing ? undefined : options.onInput(value)))
        // What an input method composes is sent once, when it is done.
        .on("compositionend", ({ value }) => options.onInput(value))
      return node(
        h.div
          .class(styles.field)
          .children(
            head,
            h.div
              .class(styles.box)
              .children(
                affix(id, options.icon, true),
                affix(id, options.prefix, false),
                options.onBlur === undefined ? input : input.on("blur", options.onBlur),
                affix(id, options.suffix, false),
                act(options.action, options.disabled)
              ),
            options.suggestions !== undefined &&
              h.datalist
                .attr("id", `${id}-list`)
                .children(options.suggestions.map((value) => h.option.attr("value", value))),
            foot
          )
      )
    },

    /** A labelled text input of several lines. It grows with what is typed. */
    textarea: (
      options: Omit<Frame, "onBlur"> & {
        readonly value: string
        readonly onInput: (value: string) => Msg
        readonly onBlur?: Msg
        readonly placeholder?: string
        /** How many lines it is high while it is empty. Three, unless said. */
        readonly rows?: number
        /** The most characters it takes. The count is shown across from the label. */
        readonly maxLength?: number
        /** It shows a value that can be copied but not changed, and is drawn as a block, not as a box. */
        readonly readOnly?: boolean
      }
    ): Node<"block", Msg> => {
      const { described, foot, head, id, invalid, required } = parts(h, options)
      const input = h.textarea
        .attr("id", id)
        .attr("name", options.name)
        .attr("rows", String(options.rows ?? 3))
        .attr("placeholder", options.placeholder)
        .attr("maxlength", options.maxLength === undefined ? undefined : String(options.maxLength))
        .attr("readonly", options.readOnly === true ? "" : undefined)
        .attr("aria-required", required)
        .attr("aria-invalid", invalid)
        .attr("aria-describedby", described)
        .disabled(options.disabled === true)
        .value(options.value)
        .on("input", ({ composing, value }) => (composing ? undefined : options.onInput(value)))
        // What an input method composes is sent once, when it is done.
        .on("compositionend", ({ value }) => options.onInput(value))
      return node(
        h.div
          .class(styles.field)
          .children(
            head,
            h.div.class(styles.box).children(options.onBlur === undefined ? input : input.on("blur", options.onBlur)),
            foot
          )
      )
    },

    /** A labelled choice from a list, using the browser's own picker: a wheel under a finger, a dropdown under a mouse. */
    select: <A extends string>(
      options: Omit<Frame, "onBlur"> & {
        readonly value: A
        readonly onChange: (value: string) => Msg
        readonly options: ReadonlyArray<{ readonly value: A; readonly label: string; readonly disabled?: boolean }>
        /** What is shown while nothing is chosen: while the value is none of the options. It cannot be chosen itself. */
        readonly placeholder?: string
        /** A pictogram at the start of the box that says what is chosen in it. */
        readonly icon?: Icon
      }
    ): Node<"block", Msg> => {
      const { described, foot, head, id, invalid, required } = parts(h, options)
      const chosen = options.options.some((option) => option.value === options.value)
      return node(
        h.div.class(styles.field).children(
          head,
          h.div.class(styles.box, styles.select).children(
            affix(id, options.icon, true),
            h.select
              .attr("id", id)
              .attr("name", options.name)
              .attr("aria-required", required)
              .attr("aria-invalid", invalid)
              .attr("aria-describedby", described)
              .disabled(options.disabled === true)
              .on("change", ({ value }) => options.onChange(value))
              .children(
                options.placeholder !== undefined &&
                  h.option
                    .attr("value", "")
                    .attr("hidden", "")
                    .selected(!chosen)
                    .disabled(true)
                    .children(options.placeholder),
                options.options.map((option) =>
                  h.option
                    .attr("value", option.value)
                    .selected(option.value === options.value)
                    .disabled(option.disabled === true)
                    .children(option.label)
                )
              ),
            h.span.class(styles.opens).children(iconOf(h, "keyboard-arrow-down"))
          ),
          foot
        )
      )
    }
  }
}

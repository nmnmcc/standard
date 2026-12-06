import { Option, pipe } from "effect"
import * as Data from "../data.ts"
import {
  asked,
  type Block,
  count,
  each,
  Message,
  type Model,
  most,
  type Page,
  priced,
  type S,
  totals
} from "../model.ts"
import { drawn } from "../pictures.ts"
import { CafeRoute } from "../routes.ts"

/** A thing from the menu as it is shown in a list: its picture, its price and its name. */
const tile = (s: S, product: Data.Product): Block =>
  s.tile({
    image: { src: drawn(product.shape, product.colour), alt: `${product.name}, from above` },
    value: Data.francs(product.price),
    label: product.name,
    note:
      product.out === true
        ? "Run out for today"
        : [...(product.sized ? ["3 sizes"] : []), ...product.diets.filter((diet) => diet !== "Vegetarian")].join(" · "),
    href: CafeRoute.Item.href({ params: { id: product.id } }),
    disabled: product.out === true
  })

export const menu = (s: S, model: Model): Page => {
  const search = model.search.trim().toLowerCase()
  // A search looks through the whole menu, not only the part that is shown.
  const shown = Data.products.filter(
    (product) =>
      (search === ""
        ? product.category === model.category
        : `${product.name} ${product.about}`.toLowerCase().includes(search)) &&
      (model.diet === "" || product.diets.some((diet) => diet === model.diet))
  )
  const lines = priced(model.basket)
  const sums = totals(model)
  const shop = Data.shop(model.checkout.shop)
  return {
    title: "Menu",
    lead: pipe(
      shop,
      Option.match({
        onNone: () => "Order ahead, and collect when it is ready.",
        onSome: (at) => `Order ahead from ${at.name}: ready in about ${at.wait} minutes.`
      })
    ),
    body: [
      s.grid(
        { align: "end" },
        s.col(
          { span: 6 },
          s.field({
            name: "search",
            label: "Search the menu",
            type: "search",
            icon: "search",
            value: model.search,
            onInput: (value) => Message.TypedSearch({ value }),
            placeholder: "Flat white, mint, toastie…",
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
            name: "diet",
            label: "Diet",
            value: model.diet,
            onChange: (diet) => Message.ChoseDiet({ diet }),
            options: [
              { value: "", label: "Everything" },
              ...Data.Diet.literals.map((diet) => ({ value: diet, label: diet }))
            ]
          })
        )
      ),
      search === "" &&
        s.tabs({
          name: "category",
          label: "Part of the menu",
          value: model.category,
          onChange: (category) => Message.ChoseCategory({ category }),
          items: Data.Category.literals.map((category) => ({ value: category, ...Data.categories[category] }))
        }),
      s.grid(
        {},
        s.col(
          { span: 9, gap: 4 },
          search !== "" &&
            s.text(
              "body",
              s.em("strong", `${shown.length} ${shown.length === 1 ? "thing" : "things"}`),
              ` for “${model.search.trim()}”`
            ),
          shown.length === 0
            ? s.notice(
                {
                  title:
                    search === "" ? "Nothing in this part of the menu fits that diet" : "Nothing on the menu matches",
                  // One way out when there is one thing in the way, and both when there are two.
                  actions:
                    search === ""
                      ? [{ primary: true, label: "Show everything", onPress: Message.ChoseDiet({ diet: "" }) }]
                      : model.diet === ""
                        ? [
                            {
                              primary: true,
                              label: "Clear the search",
                              icon: "close",
                              onPress: Message.TypedSearch({ value: "" })
                            }
                          ]
                        : [
                            { label: "Show everything", onPress: Message.ChoseDiet({ diet: "" }) },
                            {
                              primary: true,
                              label: "Clear the search",
                              icon: "close",
                              onPress: Message.TypedSearch({ value: "" })
                            }
                          ]
                },
                s.text(
                  "body",
                  search === ""
                    ? "Look in another part, or show everything."
                    : "Try a shorter word, or look through the menu by its parts."
                )
              )
            : s.grid({}, ...shown.map((product) => s.col({ span: 3, fill: true }, tile(s, product))))
        ),
        // The basket stays in view beside the menu where there is room for it.
        s.col(
          { span: 3, gap: 3, only: "wide", sticky: true },
          s.card(
            {
              gap: 3,
              actions:
                lines.length > 0
                  ? [
                      {
                        primary: true,
                        label: "Go to the basket",
                        icon: "shopping-bag",
                        onPress: Message.Went({ to: "basket" })
                      }
                    ]
                  : []
            },
            s.text("label", "Your basket"),
            lines.length === 0
              ? s.text("body", s.em("muted", "Nothing in it yet. Choose something from the menu."))
              : s.list(
                  { marker: "none", ruled: true },
                  ...lines.map(({ line, product, sum }) =>
                    s.text(
                      "body",
                      s.em("strong", `${line.count} × ${product.name}`),
                      s.br,
                      s.em("muted", [asked(product, line), Data.francs(sum)].filter((part) => part !== "").join(" · "))
                    )
                  )
                ),
            lines.length > 0 && s.facts({ beside: true }, { name: "Subtotal", value: Data.francs(sums.subtotal) })
          )
        )
      ),
      // And under it, as one line, where there is not.
      lines.length > 0 &&
        s.stack(
          { only: "narrow" },
          s.tile({
            icon: "shopping-bag",
            colour: "orange",
            value: Data.francs(sums.subtotal),
            label: `${count(model.basket)} in the basket`,
            note: "Go to the basket",
            href: CafeRoute.Basket.href()
          })
        )
    ]
  }
}

export const item = (s: S, model: Model, id: string): Option.Option<Page> =>
  pipe(
    Data.product(id),
    Option.map((product): Page => {
      const { custom } = model
      const editing = model.editing !== null && model.editing.product === product.id
      const out = product.out === true
      const extras = Data.extras.filter((extra) => product.extras.includes(extra.id))
      const price = each(product, custom)
      return {
        title: product.name,
        lead: product.about,
        trail: editing
          ? [{ label: "Basket", href: CafeRoute.Basket.href() }]
          : [{ label: "Menu", href: CafeRoute.Menu.href() }],
        body: [
          s.grid(
            {},
            s.col(
              { span: 5, gap: 4 },
              s.image({ src: drawn(product.shape, product.colour), alt: `${product.name}, from above`, ratio: "3/2" }),
              s.facts(
                { beside: true },
                {
                  name: "Price",
                  value: product.sized ? `From ${Data.francs(product.price)}` : Data.francs(product.price)
                },
                { name: "Energy", value: `${product.kcal} kcal${product.sized ? ", small" : ""}` },
                {
                  name: "Contains",
                  value: product.allergens.length === 0 ? "None of the 14 allergens" : product.allergens.join(", ")
                },
                product.drink && { name: "Stamp card", value: "1 stamp" }
              ),
              product.diets.length > 0 &&
                s.text("body", ...product.diets.flatMap((diet) => [s.tag({ colour: "green", icon: "eco" }, diet), " "]))
            ),
            s.col(
              { span: 6, start: 7 },
              out
                ? s.notice(
                    { title: "Run out for today", level: "caution" },
                    s.text(
                      "body",
                      "It is back tomorrow morning. ",
                      s.link({ href: CafeRoute.Menu.href() }, "Choose something else")
                    )
                  )
                : s.form(
                    { onSubmit: Message.AddedToBasket({ product: product.id }), gap: 6 },
                    product.sized &&
                      s.choice({
                        name: "size",
                        label: "Size",
                        value: custom.size,
                        onChange: (size) => Message.ChoseSize({ size }),
                        items: Data.Size.literals.map((size) => ({
                          value: size,
                          label: `${Data.sizes[size].label} · ${Data.sizes[size].volume}`
                        }))
                      }),
                    product.milk &&
                      s.options({
                        name: "milk",
                        label: "Made with",
                        value: custom.milk,
                        onChange: (milk) => Message.ChoseMilk({ milk }),
                        items: Data.milks.map((milk) => ({
                          value: milk.id,
                          label:
                            milk.out === true
                              ? `${milk.label} · run out for today`
                              : `${milk.label}${Data.added(milk.add)}`,
                          disabled: milk.out === true
                        }))
                      }),
                    extras.length > 0 &&
                      s.stack(
                        { gap: 0 },
                        s.text("label", "Add"),
                        ...extras.map((extra) =>
                          s.check({
                            name: `extra-${extra.id}`,
                            label: `${extra.label}${Data.added(extra.add)}`,
                            checked: custom.extras.includes(extra.id),
                            onChange: (on) => Message.CheckedExtra({ extra: extra.id, on })
                          })
                        )
                      ),
                    s.textarea({
                      name: "note",
                      label: "A note for the barista",
                      value: custom.note,
                      onInput: (value) => Message.TypedNote({ value }),
                      placeholder: "Extra hot, no lid, …",
                      rows: 2,
                      maxLength: 80
                    }),
                    s.stack(
                      { gap: 1 },
                      s.text("label", "How many"),
                      s.stepper({
                        label: `How many: ${product.name}`,
                        value: custom.count,
                        min: 1,
                        max: most,
                        onChange: (to) => Message.CountedCustom({ count: to }),
                        less: "One less",
                        more: "One more"
                      })
                    ),
                    s.row(
                      { gap: 2, align: "baseline" },
                      s.button(
                        { type: "submit", icon: editing ? "check" : "add" },
                        editing
                          ? `Change it · ${Data.francs(price * custom.count)}`
                          : `Add to the basket · ${Data.francs(price * custom.count)}`
                      ),
                      custom.count > 1 && s.text("caption", `${Data.francs(price)} each`)
                    )
                  )
            )
          )
        ]
      }
    })
  )

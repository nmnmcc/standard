import { assert, describe, it } from "@effect/vitest"
import bcd, { type Identifier, type SupportStatement } from "@mdn/browser-compat-data"
import { browsers, touches } from "../browsers.ts"

/**
 * The tests here keep the stylesheets in step with the browsers Standard
 * says it works in. They read what each stylesheet uses, and look up in
 * MDN's browser-compat-data from which version each browser has it.
 */

/** Every stylesheet of the package, by file. */
const sheets = import.meta.glob("../src/**/*.module.css", { query: "?raw", import: "default", eager: true })

/** The three browsers that are made in their own way. Safari on iPhone and iPad is Safari, and Edge is Chrome. */
const engines = { safari: "Safari", chrome: "Chrome", firefox: "Firefox" } as const
type Engine = keyof typeof engines
const names: ReadonlyArray<Engine> = ["safari", "chrome", "firefox"]

type Version = ReadonlyArray<number>
const versionOf = (text: string): Version | undefined =>
  /^≤?\d+(\.\d+)*$/.test(text) ? text.replace("≤", "").split(".").map(Number) : undefined
const isBefore = (a: Version, b: Version): boolean => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i] ?? 0
    const y = b[i] ?? 0
    if (x !== y) return x < y
  }
  return false
}

/** The oldest version of a browser that Standard says it works in. */
const oldest = (name: string): Version => {
  const version = browsers.flatMap((target) =>
    target.startsWith(name) ? [versionOf(target.slice(name.length))] : []
  )[0]
  if (version === undefined) throw new Error(`browsers.ts says nothing about ${name}.`)
  return version
}

/**
 * From which version a browser has something in full: by its own name, not
 * behind a flag. Nothing, when no version has it.
 */
const since = (statement: SupportStatement | undefined): Version | undefined => {
  const all = statement === undefined ? [] : Array.isArray(statement) ? statement : [statement]
  return all
    .filter(
      (one) =>
        one.prefix === undefined &&
        one.alternative_name === undefined &&
        one.flags === undefined &&
        one.partial_implementation !== true
    )
    .flatMap((one) => (typeof one.version_added === "string" ? [versionOf(one.version_added)] : []))
    .reduce<Version | undefined>(
      (first, version) =>
        version !== undefined && (first === undefined || isBefore(version, first)) ? version : first,
      undefined
    )
}

/** What MDN's browser-compat-data has under a key such as `css.properties.inset`. */
const at = (key: string): Identifier | undefined =>
  key.startsWith("css.")
    ? key
        .split(".")
        .slice(1)
        .reduce<Identifier | undefined>((node, name) => node?.[name], bcd.css)
    : undefined

/** The browsers that have something only from a version later than the oldest one Standard works in, and that version. */
const lateIn = (key: string): ReadonlyArray<{ readonly engine: Engine; readonly from: Version }> =>
  names.flatMap((engine) => {
    const from = since(at(key)?.__compat?.support[engine])
    return from !== undefined && isBefore(oldest(engine), from) ? [{ engine, from }] : []
  })

/** Said the way `touches` says it: "Safari before 26.2 and Firefox before 152". */
const said = (late: ReadonlyArray<{ readonly engine: Engine; readonly from: Version }>): string => {
  const each = late.map(({ engine, from }) => `${engines[engine]} before ${from.join(".")}`)
  return each.length < 2 ? each.join("") : `${each.slice(0, -1).join(", ")} and ${each.at(-1)}`
}

/**
 * The specification something is in, without its level: everything in
 * `css-anchor-position` and in `css-anchor-position-1` is one family.
 * A fallback for one of a family is a fallback for all of it.
 */
const familyOf = (key: string): string | undefined => {
  for (let parts = key.split("."); parts.length > 1; parts = parts.slice(0, -1)) {
    const url = at(parts.join("."))?.__compat?.spec_url
    const first = Array.isArray(url) ? url[0] : url
    if (first !== undefined) {
      return new URL(first).pathname
        .split("/")
        .filter((part) => part !== "")[0]
        ?.replace(/-\d+$/, "")
    }
  }
  return undefined
}

/** The name of each CSS function, and its key. Where two have one name, the one nearer the top. */
const functions = new Map<string, string>()
for (
  let level: ReadonlyArray<readonly [string, Identifier]> = [["css.types", bcd.css.types ?? {}]];
  level.length > 0;
) {
  const next: Array<readonly [string, Identifier]> = []
  for (const [path, node] of level) {
    for (const name of Object.keys(node)) {
      const child = node[name]
      if (name === "__compat" || child === undefined) continue
      if (!functions.has(name)) functions.set(name, `${path}.${name}`)
      next.push([`${path}.${name}`, child])
    }
  }
  level = next
}

/** The keys of what some CSS uses: at-rules, selectors, functions, properties and their keyword values. */
const usedIn = (css: string): ReadonlySet<string> => {
  const keys = new Set<string>()
  // In `attr(data-at type(<number>))`, `type()` is part of `attr()`.
  if (/\battr\([^;]*?\btype\(/.test(css)) keys.add("css.types.attr.type_function")
  const text = css.replace(/(\battr\([^;]*?)\btype\(/g, "$1(")
  for (const [, name] of text.matchAll(/@([a-z-]+)/g)) keys.add(`css.at-rules.${name}`)
  for (const [, name] of text.matchAll(/::?([a-z-]+)/g)) keys.add(`css.selectors.${name}`)
  for (const [, name] of text.matchAll(/\b([a-z][a-z-]*)\(/g)) {
    const key = name === undefined ? undefined : functions.get(name)
    if (key !== undefined) keys.add(key)
  }
  for (const [, name] of text.matchAll(/\b([a-z]+)\(from\b/g)) keys.add(`css.types.color.${name}.relative_syntax`)
  for (const [, property, value] of text.matchAll(/(?:^|[{;])\s*([a-z][a-z-]*)\s*:\s*([^;{}]*);/gm)) {
    keys.add(`css.properties.${property}`)
    for (const [word] of value?.matchAll(/[a-z][a-z-]*/g) ?? []) keys.add(`css.properties.${property}.${word}`)
  }
  return new Set([...keys].filter((key) => at(key)?.__compat !== undefined))
}

/** What a stylesheet uses, and the families it has a fallback for: what is in `@supports not (…)`. */
const read = (sheet: string) => {
  const css = sheet.replace(/\/\*[\s\S]*?\*\//g, "")
  const fallbacks = new Set(
    [...css.matchAll(/@supports not (\([^{]*\))\s*\{/g)].flatMap(([, condition]) =>
      [...usedIn(`{${condition?.slice(1, -1) ?? ""};`)].flatMap((key) => familyOf(key) ?? [])
    )
  )
  return { used: usedIn(css.replace(/@supports[^{]*/g, "@supports")), fallbacks }
}

/**
 * What MDN's data says a browser has only later, though it has had it
 * long enough, the way the stylesheets are made.
 */
const known: Readonly<Record<string, string>> = {
  "css.properties.user-select": "The build writes `-webkit-user-select` as well, which every Safari has."
}

const covers = (key: string) => (feature: string) => key === feature || key.startsWith(`${feature}.`)

describe("Browsers", () => {
  it("are the same on iPhone and iPad as Safari, and Edge is the same as Chrome", () => {
    assert.deepStrictEqual(oldest("ios"), oldest("safari"))
    assert.deepStrictEqual(oldest("edge"), oldest("chrome"))
  })

  it("have all a stylesheet uses, or the stylesheet has a fallback for it, or it is a finishing touch", () => {
    const wanting = Object.entries(sheets).flatMap(([file, sheet]) => {
      const { used, fallbacks } = read(sheet)
      return [...used].flatMap((key) => {
        const late = lateIn(key)
        const family = familyOf(key)
        if (late.length === 0) return []
        if (family !== undefined && fallbacks.has(family)) return []
        if (touches.some(({ feature }) => covers(key)(feature)) || Object.keys(known).some(covers(key))) return []
        return [
          `${file} uses ${key}, which is not in ${said(late)}. Give it a fallback in "@supports not (…)", or put it in the finishing touches in browsers.ts.`
        ]
      })
    })
    assert.deepStrictEqual(wanting, [])
  })

  it("list each finishing touch that is used, and only those, with the browsers it is not in", () => {
    const used = new Set(Object.values(sheets).flatMap((sheet) => [...read(sheet).used]))
    for (const touch of touches) {
      assert.isTrue(used.has(touch.feature), `${touch.feature} is not used: take it off the list.`)
      assert.strictEqual(touch.in, said(lateIn(touch.feature)), `What ${touch.feature} says about where it is not.`)
    }
  })
})

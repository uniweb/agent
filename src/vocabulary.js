/**
 * A foundation's vocabulary, as an agent reads it.
 *
 * A foundation is the vocabulary a kind of site is made with: its section types, what each is for,
 * what content it reads and the settings it takes. Its registered schema holds all of that, in a
 * shape made for an editor. `vocabularyText` says it in short text a model can reason over, about
 * 3 KB for a starter foundation where the schema is many times that, and closes with how a section
 * is written.
 */

import { describeContent } from '@uniweb/schemas/content'
import { normalizeFoundationSchema } from '@uniweb/schemas/foundation'
import { getFamily, resolveFamily } from '@uniweb/schemas/families'
import { localize } from '@uniweb/schemas/labels'

const KIND_WORDS = {
  heading: 'heading',
  prose: 'paragraphs',
  entries: 'entries',
  link: 'links',
  list: 'lists',
  media: 'media',
  image: 'images',
  video: 'videos',
  icon: 'icons',
  inset: 'insets',
  document: 'documents',
  code: 'code',
}

/**
 * A foundation's words as an agent reads them: a string as written, or an `{ en, fr, … }` map's English
 * (the component-metadata reference, § Localized labels), since an agent works in English. A map
 * printed as it is reads `[object Object]`.
 */
const words = (text) => (localize(text, 'en') ?? '').trim()

function contentLines(elements, indent = '    ') {
  const lines = []
  for (const e of Array.isArray(elements) ? elements : []) {
    const what = KIND_WORDS[e.kind] ?? e.kind
    const count = e.min != null || e.max != null ? ` ${e.min ?? 0}–${e.max ?? 'any'}` : ''
    const label = words(e.label)
    lines.push(`${indent}- ${e.element ?? e.key ?? what}: ${what}${count}${label ? ` — ${label}` : ''}`)
    if (Array.isArray(e.content)) lines.push(...contentLines(e.content, `${indent}  `))
  }
  return lines
}

/**
 * An option as the foundation wrote it: its value, then its label where the label says more than the
 * value. The normalizer labels a bare option with its own value (`'over'` → `{ value: 'over', label:
 * 'over' }`), which says nothing more.
 */
function optionWords(option) {
  if (!option || typeof option !== 'object') return { value: String(option), label: '' }
  const value = String(option.value)
  const label = words(option.label)
  return { value, label: label && label.toLowerCase() !== value.toLowerCase() ? label : '' }
}

/**
 * A type's settings, in the foundation's own words: each one's values, a value's label where the
 * foundation wrote one, and its default. An agent composes with the foundation it reads (the ones it
 * may choose from when it starts a site, then the site's own), so nothing here is said in words
 * other than the foundation's: no setting is marked as following a standard, and no standard's words
 * stand in for ones the foundation left out [Diego, 2026-11-29].
 */
function settingLines(params) {
  const lines = []
  for (const [name, d] of Object.entries(params ?? {})) {
    const options = Array.isArray(d?.options)
      ? d.options
          .map(optionWords)
          .map(({ value, label }) => (label ? `${value} (${label})` : value))
          .join(' | ')
      : d?.type ?? ''
    const fallback = d?.default != null ? ` (default ${JSON.stringify(d.default)})` : ''
    const when = conditionWords(d?.condition)
    // Its own words, which say what a setting with no options means (`until: string` is a date).
    const said = [words(d?.label), words(d?.description)].filter(Boolean).join(': ')
    lines.push(`    - ${name}: ${options}${fallback}${when ? `, when ${when}` : ''}${said ? ` — ${said}` : ''}`)
  }
  return lines
}

/**
 * When a setting applies, from its `condition` (the component-metadata reference, § Conditional
 * properties): `{ layout: 'cards' }` is "layout is cards", and `{ layout: { $in: ['a', 'b'] } }`
 * "layout is a or b". Any other form is shown as written.
 */
function conditionWords(condition) {
  if (!condition || typeof condition !== 'object' || Array.isArray(condition)) return ''
  const either = (values) => (values.length > 1 ? `${values.slice(0, -1).join(', ')} or ${values.at(-1)}` : String(values[0]))
  return Object.entries(condition)
    .map(([key, want]) => {
      if (want === null || typeof want !== 'object') return `${key} is ${want}`
      if (Array.isArray(want.$in) && want.$in.length) return `${key} is ${either(want.$in)}`
      if ('$ne' in want && Object.keys(want).length === 1) return `${key} is not ${want.$ne}`
      return `${key} is ${JSON.stringify(want)}`
    })
    .join(' and ')
}

/**
 * A foundation's variables, which a site sets in `theme.yml` under `vars:`, each in the foundation's
 * own words: its description, its options and their labels, its default.
 */
function varLines(vars) {
  const lines = []
  for (const [name, declared] of Object.entries(vars && typeof vars === 'object' ? vars : {})) {
    const d = declared && typeof declared === 'object' ? declared : { default: declared }
    let steps = ''
    if (Array.isArray(d.options) && d.options.length) {
      const named = d.options.map(optionWords)
      steps = named.some((o) => o.label)
        ? named.map((o) => (o.label ? `${o.value} ${o.label}` : o.value)).join(' · ')
        : named.map((o) => o.value).join(' | ')
    } else if (typeof d.type === 'string') {
      steps = d.type
    }
    const description = words(d.description)
    const fallback = d.default != null && d.default !== '' ? ` (default ${d.default})` : ''
    lines.push(`- ${name}: ${`${[description, steps].filter(Boolean).join('; ')}${fallback}`.trim()}`)
  }
  return lines
}

/** A list of names, cut short past ten. */
const listed = (names) => names.slice(0, 10).join(', ') + (names.length > 10 ? ', …' : '')

/**
 * What a type that holds other sections says of them, in the foundation's words: what they are, how
 * many, and of which types. Its layouts are the section's own `grid:` key, written in its frontmatter
 * like `type`, the first when it names none (the component-metadata reference, § children), so they
 * are listed with its settings (`gridSetting`). How a section is placed inside another is each tool's
 * to say: a file is nested from its page's `page.yml`, and a tool takes the section it goes inside.
 */
function childrenLine(children) {
  if (!children || typeof children !== 'object') return null
  const count = children.min != null || children.max != null ? ` ${children.min ?? 0}–${children.max ?? 'any'}` : ''
  const types = Array.isArray(children.types) && children.types.length ? `of the types ${children.types.join(', ')}` : 'of any type'
  const what = [words(children.label), words(children.hint)].filter(Boolean).join(' — ')
  return `  sections it holds inside it${count}, ${types}${what ? `: ${what}` : ''}`
}

/** The layouts a type offers the sections inside it, as the setting a section writes: `grid`. */
function gridSetting(children) {
  const offered = (Array.isArray(children?.grid) ? children.grid : []).map((g) => (g && typeof g === 'object' ? g.value : g))
  if (offered.length === 0) return null
  return `    - grid: ${offered.join(' | ')} (default ${JSON.stringify(offered[0])}), how the sections inside it are laid out`
}

/**
 * A section type's data keys, each with how a section fills it, read from the normalized schema
 * (`@uniweb/schemas/foundation`, format 3), where each key is one `kind`:
 *   schema   records of a data type: a query's, or a ```yaml:<key> block of the section's own;
 *   fields   an inline field map, written as a ```yaml:<key> block. When every field is a string
 *            with a default, it is the words the type draws, and a block gives a section its own;
 *   form     an editor form, which a file writes as a ```yaml:<key> block of its fields;
 *   concept  prose the author writes in a ```md:<key> block;
 *   untyped  records a query gives it, of no set type, such as an external API's.
 */
function dataLines(data) {
  if (!data || typeof data !== 'object') return []
  const lines = []
  for (const [key, d] of Object.entries(data)) {
    const block = `a \`\`\`yaml:${key} block`
    switch (d?.kind) {
      case 'schema':
        lines.push(`    - ${key}: ${d.single ? 'one ' : ''}${d.schema} record${d.single ? '' : 's'}, from a query or ${block}`)
        break
      case 'fields': {
        const fields = Object.entries(d.fields ?? {}).filter(([, f]) => f && typeof f === 'object')
        const names = fields.map(([name]) => name)
        const words = fields.length > 0 && fields.every(([, f]) => f.type === 'string' && typeof f.default === 'string')
        lines.push(
          words
            ? `    - ${key}: the words it draws, each with a default (${listed(names)}); ${block} gives a section words of its own`
            : `    - ${key}: ${block}${names.length ? ` (${listed(names)})` : ''}`,
        )
        break
      }
      case 'form': {
        const ids = (Array.isArray(d.fields) ? d.fields : []).map((f) => f?.id ?? f?.name).filter((id) => typeof id === 'string')
        lines.push(`    - ${key}: ${block}, filled as a form${ids.length ? ` (${listed(ids)})` : ''}`)
        break
      }
      case 'concept':
        lines.push(`    - ${key}: prose in a \`\`\`md:${key} block`)
        break
      case 'untyped':
        lines.push(`    - ${key}: records a query gives it, of no set type`)
        break
    }
  }
  return lines
}

/** How a section is written, for an agent that hasn't seen one. */
export const SECTION_PRIMER = `How a section is written: Markdown that starts with frontmatter.
---
type: Testimonials        # the section type
theme: light              # light | medium | dark: the section's colour context
columns: 3                # any setting the type lists
---
# Heading                 → the section's title (## right after it: its subtitle)
A paragraph.              → paragraphs
[Label](/route)           → a link alone on its line: a button
![Alt text](https://…)    → an image

---                       → after the intro, --- starts the repeating entries
### Entry title           → each ### heading starts one entry, with its own paragraphs and links
Entry text.`

/**
 * A foundation's vocabulary in words.
 *
 * @param {object} options
 * @param {string} options.ref - the foundation, as a site names it (`@acme/marketing@1.2.0`)
 * @param {object} options.schema - its section types: name → schema entry, in any of its spellings
 *   (each type's `meta.js`, the build's `schema.json` or the registered one), read through the
 *   normalizer registration uses, so each reads the same
 * @param {object} [options.info] - its own description, if any
 * @returns {string}
 */
export function vocabularyText({ ref, schema, info = null }) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return `No vocabulary is recorded for ${ref}.`
  // The scope a short `@/x` ref names, the foundation's own (`@acme/marketing@1.2.0` → `@acme`).
  const scope = /^(@[a-z0-9][a-z0-9._-]*)\//i.exec(String(ref ?? ''))?.[1]
  const normalized = normalizeFoundationSchema(schema, { scope, strict: false })
  const about = words(info?.description)
  const lines = [`Foundation ${ref}${about ? ` — ${about}` : ''}`, '']
  const families = new Set()
  for (const [name, t] of Object.entries(normalized)) {
    // A schema's own blocks (`_self`, the data schemas it registers) are no section type.
    if (name.startsWith('_') || name === 'dataSchemas' || !t || typeof t !== 'object') continue
    const role = t.area
      ? ` (the site's ${t.area}: written once, shown on every page)`
      : t.inset
        ? ' (an inset: placed inside a section as ![alt](@Name), not a section of its own)'
        : ''
    lines.push(`## ${name}${role}`)
    // Its family only where its `meta.js` declares one: a family read off the type's name would be
    // words the foundation never wrote. `resolveFamily` is given no name, so it only finds the
    // declared one; an unknown family is shown as written, with no definition.
    const declaredFamily = typeof t.family === 'string' && t.family.trim() ? t.family.trim() : null
    const family = declaredFamily ? resolveFamily({ family: declaredFamily }).id : null
    if (family) families.add(family)
    lines.push(`  ${words(t.description) || '(no description)'}${declaredFamily ? ` [family: ${family ?? declaredFamily}]` : ''}`)
    const holds = childrenLine(t.children)
    if (holds) lines.push(holds)
    const { declared, elements } = describeContent(t)
    if (declared) {
      lines.push('  content it reads:')
      lines.push(...contentLines(elements))
    }
    const grid = gridSetting(t.children)
    const settings = [...(grid ? [grid] : []), ...settingLines(t.params)]
    if (settings.length) {
      lines.push('  settings (frontmatter):')
      lines.push(...settings)
    }
    if (t.presets && typeof t.presets === 'object') lines.push(`  presets: ${Object.keys(t.presets).join(', ')}`)
    const data = dataLines(t.data)
    if (data.length) {
      lines.push('  data it reads, by key:')
      lines.push(...data)
    }
    lines.push('')
  }
  if (families.size) {
    // The families its types declare: a word the foundation chose, and what the word means.
    lines.push('What each family its types declare is:')
    for (const id of families) lines.push(`- ${id}: ${getFamily(id).definition}`)
    lines.push('')
  }
  const vars = varLines(normalized._self?.vars)
  if (vars.length) {
    lines.push('Its variables, which a site sets in its theme.yml under vars:')
    lines.push(...vars)
    lines.push('')
  }
  lines.push(SECTION_PRIMER)
  return lines.join('\n')
}

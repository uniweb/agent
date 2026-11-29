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
import { getLook } from '@uniweb/schemas/looks'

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

function contentLines(elements, indent = '    ') {
  const lines = []
  for (const e of Array.isArray(elements) ? elements : []) {
    const what = KIND_WORDS[e.kind] ?? e.kind
    const count = e.min != null || e.max != null ? ` ${e.min ?? 0}–${e.max ?? 'any'}` : ''
    lines.push(`${indent}- ${e.element ?? e.key ?? what}: ${what}${count}${e.label ? ` — ${e.label}` : ''}`)
    if (Array.isArray(e.content)) lines.push(...contentLines(e.content, `${indent}  `))
  }
  return lines
}

/** A param's values as a section writes them, or null when it offers no list. */
const valuesOf = (d) => (Array.isArray(d?.options) ? d.options.map((o) => String(o && typeof o === 'object' ? o.value : o)) : null)

/**
 * A type's settings. A setting is marked by the standard VALUES it offers, never by its name, since
 * the names are common words a foundation may use with meanings of its own (a hero's
 * `layout: media-right | media-left`, a contact card's `layout: card | sidebar`): `[standard: over,
 * beside]` names the values of its family's setting of that name that it has, and a setting with
 * none of them is not marked. Each mark is recorded in `marked` (family → setting → values), so the
 * text says what those values mean and nothing about values the foundation doesn't offer.
 */
function settingLines(params, family, marked) {
  const standard = new Map((getFamily(family)?.settings ?? []).map((s) => [s.name, s]))
  const lines = []
  for (const [name, d] of Object.entries(params ?? {})) {
    const values = valuesOf(d)
    const options = values ? values.join(' | ') : d?.type ?? ''
    const fallback = d?.default != null ? ` (default ${JSON.stringify(d.default)})` : ''
    const setting = standard.get(name)
    const shared = setting && values ? values.filter((v) => setting.options.some((o) => o.value === v)) : []
    if (shared.length) {
      const bySetting = marked.get(family) ?? new Map()
      bySetting.set(name, new Set([...(bySetting.get(name) ?? []), ...shared]))
      marked.set(family, bySetting)
    }
    lines.push(`    - ${name}: ${options}${fallback}${shared.length ? ` [standard: ${shared.join(', ')}]` : ''}`)
  }
  return lines
}

/** What each shared setting means, as the families' settings define it (a test holds that it names each one). */
const SETTING_MEANINGS = {
  side: 'where the picture sits, beside the words',
  columns: 'how many across',
  align: 'how the words are aligned',
  picture: "a picture's shape",
}

const lowerFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1)

/**
 * What the standard values a foundation's types offer mean, family by family: each family's
 * definition, then the values its types are marked with, each with its label, so an agent learns
 * the meaning of what this foundation has and nothing of what it lacks.
 */
function familyLines(families, marked) {
  const lines = []
  for (const id of families) {
    const family = getFamily(id)
    const used = marked.get(id) ?? new Map()
    const parts = []
    for (const setting of family.settings) {
      const values = used.get(setting.name)
      if (!values?.size) continue
      const named = setting.options.filter((o) => values.has(o.value)).map((o) => `${o.value} = ${lowerFirst(o.label)}`)
      const meaning = setting.name === 'layout' ? 'its arrangement' : SETTING_MEANINGS[setting.name] ?? lowerFirst(setting.label)
      parts.push(`${setting.name}, ${meaning}: ${named.join('; ')}`)
    }
    lines.push(`- ${id}: ${family.definition}${parts.length ? `. Standard values here: ${parts.join('. ')}` : ''}`)
  }
  return lines
}

const isNumber = (v) => typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.trim() !== '' && Number.isFinite(Number(v))

/**
 * Whether a foundation's declaration of a variable with a standard look's name is that look: a number
 * its sizes are multiplied by, with 1 its own design. Its default, when it gives one, is 1, and each
 * option it offers is a number. A variable of that name declared otherwise (`space: { default:
 * '4rem' }`) is the foundation's own, and its steps would be wrong values for it.
 */
function fitsLook(d) {
  if (d.default !== undefined && d.default !== null && !(isNumber(d.default) && Number(d.default) === 1)) return false
  if (Array.isArray(d.options) && !d.options.every((o) => isNumber(o && typeof o === 'object' ? o.value : o))) return false
  return true
}

/**
 * A foundation's variables, which a site sets in `theme.yml` under `vars:`, each in the foundation's
 * own words: its description, its options and their labels, its default. A variable declared as a
 * standard look (`fitsLook`) is marked `[standard look]`, and the standard fills in only what it
 * leaves out: a label for a step it leaves unlabeled, its steps when it declares none, its
 * description when it gives none. The rest are as valid, and carry no mark.
 */
function varLines(vars) {
  const lines = []
  let marked = false
  for (const [name, declared] of Object.entries(vars && typeof vars === 'object' ? vars : {})) {
    const d = declared && typeof declared === 'object' ? declared : { default: declared }
    const look = getLook(name)
    const standard = look && fitsLook(d) ? look : null
    const standardLabel = (value) => standard?.options.find((o) => Number(o.value) === Number(value))?.label
    let steps = ''
    if (Array.isArray(d.options) && d.options.length) {
      const named = d.options.map((o) => {
        const value = o && typeof o === 'object' ? o.value : o
        return { value, label: (o && typeof o === 'object' && o.label) || standardLabel(value) }
      })
      steps = named.some((o) => o.label)
        ? named.map((o) => (o.label ? `${o.value} ${o.label}` : String(o.value))).join(' · ')
        : named.map((o) => String(o.value)).join(' | ')
    } else if (standard) {
      steps = standard.options.map((o) => `${o.value} ${o.label}`).join(' · ')
    } else if (typeof d.type === 'string') {
      steps = d.type
    }
    const own = typeof d.description === 'string' && d.description.trim() ? d.description.trim() : ''
    const description = own || (standard ? lowerFirst(standard.description) : '')
    const fallback = d.default != null && d.default !== '' ? ` (default ${d.default})` : standard ? ' (default 1)' : ''
    if (standard) marked = true
    const body = `${[description, steps].filter(Boolean).join('; ')}${fallback}${standard ? ' [standard look]' : ''}`.trim()
    lines.push(`- ${name}: ${body}`)
  }
  return { lines, marked }
}

/** A list of names, cut short past ten. */
const listed = (names) => names.slice(0, 10).join(', ') + (names.length > 10 ? ', …' : '')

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
  const lines = [`Foundation ${ref}${info?.description ? ` — ${info.description}` : ''}`, '']
  const families = new Set()
  const marked = new Map()
  for (const [name, t] of Object.entries(normalized)) {
    // A schema's own blocks (`_self`, the data schemas it registers) are no section type.
    if (name.startsWith('_') || name === 'dataSchemas' || !t || typeof t !== 'object') continue
    const role = t.area
      ? ` (the site's ${t.area}: written once, shown on every page)`
      : t.inset
        ? ' (an inset: placed inside a section as ![alt](@Name), not a section of its own)'
        : ''
    lines.push(`## ${name}${role}`)
    // Its family as an editor resolves it: the one `meta.js` declares, else the one its name is.
    const family = resolveFamily({ name, family: t.family }).id
    if (family) families.add(family)
    lines.push(`  ${t.description ?? '(no description)'}${family ? ` [family: ${family}]` : ''}`)
    const { declared, elements } = describeContent(t)
    if (declared) {
      lines.push('  content it reads:')
      lines.push(...contentLines(elements))
    }
    const settings = settingLines(t.params, family, marked)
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
    lines.push(
      'What each family is, and what the standard values its types offer here mean, the same in each ' +
        "foundation that offers them (a value beside them is the type's own):",
    )
    lines.push(...familyLines(families, marked))
    lines.push('')
  }
  const vars = varLines(normalized._self?.vars)
  if (vars.lines.length) {
    lines.push(
      "Its variables, which a site sets in its theme.yml under vars" +
        (vars.marked
          ? ' (one marked [standard look] is a number its sizes are multiplied by, 1 its own design, and means the same in each foundation that declares it so):'
          : ':'),
    )
    lines.push(...vars.lines)
    lines.push('')
  }
  lines.push(SECTION_PRIMER)
  return lines.join('\n')
}

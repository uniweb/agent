/**
 * A foundation may write any label, name or description as an `{ en, fr, … }` map (the
 * component-metadata reference, § Localized labels), and the vocabulary reads its English: an agent
 * works in English, and a map printed as it is reads `[object Object]`.
 */
import { describe, it, expect } from 'vitest'
import { vocabularyText } from '../src/vocabulary.js'

const text = vocabularyText({
  ref: '@acme/site@1.0.0',
  info: { description: { en: 'Sites for bakeries', fr: 'Des sites pour boulangeries' } },
  schema: {
    _self: { vars: { warmth: { description: { fr: 'La chaleur', en: 'How warm the colours are' }, options: ['0', '1'], default: '1' } } },
    Menu: {
      description: { en: "What the bakery bakes, by day", fr: 'Ce que la boulangerie cuit, par jour' },
      content: { title: { label: { en: 'The heading', fr: 'Le titre' } } },
      params: { look: { options: [{ value: 'board', label: { en: 'A chalkboard', fr: 'Un tableau noir' } }, { value: 'card' }] } },
    },
    Plain: { description: { fr: 'Seulement en français' } },
  },
})

describe("a foundation's words written in several languages", () => {
  it('reads each in English', () => {
    expect(text).toMatch(/^Foundation @acme\/site@1\.0\.0 — Sites for bakeries$/m)
    expect(text).toMatch(/^ {2}What the bakery bakes, by day$/m)
    expect(text).toMatch(/- look: board \(A chalkboard\) \| card/)
    expect(text).toMatch(/- warmth: How warm the colours are; 0 \| 1 \(default 1\)/)
    expect(text).not.toMatch(/\[object Object\]/)
  })

  it('reads a map with no English in the language it has', () => {
    expect(text).toMatch(/^ {2}Seulement en français$/m)
  })
})

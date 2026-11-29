/**
 * A setting reads to an agent with the foundation's own words for it, its label and its description,
 * and with when it applies. Without them a setting with no options read as its name and type alone,
 * `until: string`, and nothing said that it takes a date.
 */
import { describe, it, expect } from 'vitest'
import { vocabularyText } from '../src/vocabulary.js'

const text = vocabularyText({
  ref: '@acme/site@1.0.0',
  schema: {
    Notice: {
      description: 'A notice.',
      params: {
        until: { type: 'string', label: 'Shown until', description: 'The last day it shows, as 2026-11-24.', default: '' },
        closable: { type: 'boolean', label: { en: 'Let visitors close it', fr: 'Fermable' }, default: true },
        tone: { type: 'select', options: ['brand', 'urgent'], default: 'brand' },
      },
    },
    Services: {
      description: 'Services.',
      params: {
        layout: { type: 'select', options: ['list', 'cards'], default: 'list' },
        highlight: { type: 'number', label: 'The card set apart', default: 0, condition: { layout: 'cards' } },
        coordinates: { type: 'string', default: '', condition: { layout: { $in: ['beside', 'over', 'stacked'] } } },
      },
    },
  },
})

describe("a setting, in the foundation's words", () => {
  it('reads with its label and its description', () => {
    expect(text).toMatch(/^ {4}- until: string \(default ""\) — Shown until: The last day it shows, as 2026-11-24\.$/m)
  })

  it('reads a label written in several languages in English', () => {
    expect(text).toMatch(/^ {4}- closable: boolean \(default true\) — Let visitors close it$/m)
  })

  it('reads as before where the foundation gave it no words', () => {
    expect(text).toMatch(/^ {4}- tone: brand \| urgent \(default "brand"\)$/m)
  })

  it('says when it applies', () => {
    expect(text).toMatch(/^ {4}- highlight: number \(default 0\), when layout is cards — The card set apart$/m)
    expect(text).toMatch(/^ {4}- coordinates: string \(default ""\), when layout is beside, over or stacked$/m)
  })
})

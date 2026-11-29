/**
 * What the vocabulary says of the standards a foundation may follow: the standard values its types
 * offer, what each family is, and the look variables it declares as the standard's. Information, never
 * a judgment, and marked by what a foundation offers, never by a name alone, since the names are
 * common words a foundation may use with meanings of its own.
 */
import { describe, it, expect } from 'vitest'
import { FAMILIES, SETTINGS } from '@uniweb/schemas/families'
import { vocabularyText } from '../src/vocabulary.js'

const schema = {
  _self: {
    vars: {
      shape: { default: '1' },
      corners: { default: '0.5' },
      'type-lines': { default: '1' },
      space: { default: '4rem' },
      depth: { default: '0.5', options: ['0', '0.5', '1'] },
      glow: { type: 'select', options: [{ value: '0', label: 'None' }, { value: '1', label: 'Full' }], default: '1', description: 'How strongly the colours glow' },
    },
  },
  Hero: {
    description: 'The opening of a page',
    params: {
      layout: { type: 'select', options: [{ value: 'over' }, { value: 'beside' }, { value: 'split' }], default: 'over' },
      side: { type: 'select', options: ['right', 'left'] },
      size: { type: 'select', options: ['display', 'page'] },
    },
  },
  Points: { description: 'Reasons to choose', family: 'features', params: { columns: { options: [2, 3] } } },
  PageHero: { description: 'An inner opening', family: 'hero', params: { layout: { options: ['media-right', 'media-left'] } } },
  Banner: { description: 'A strip of text', params: { layout: { options: ['a', 'b'] } } },
}
const text = vocabularyText({ ref: '@acme/site@1.0.0', schema })

describe('the standards a foundation may follow, in its vocabulary', () => {
  it('marks the standard values a setting offers, never a name alone', () => {
    expect(text).toMatch(/- layout: over \| beside \| split \(default "over"\) \[standard: over, beside\]/)
    expect(text).toMatch(/- side: right \| left \[standard: right, left\]/)
    expect(text).toMatch(/- size: display \| page\n/)
    expect(text).toMatch(/- columns: 2 \| 3 \[standard: 2, 3\]/)
    // A hero's `layout` of values of its own, and a type of no family, carry no mark.
    expect(text).toMatch(/- layout: media-right \| media-left\n/)
    expect(text).toMatch(/- layout: a \| b\n/)
  })

  it('says what each family is, and what the values its types offer mean, and nothing of the others', () => {
    expect(text).toMatch(/The opening of a page \[family: hero\]/)
    expect(text).toMatch(/A strip of text\n/)
    const hero = text.match(/^- hero: [^\n]*/m)?.[0]
    expect(hero).toMatch(/^- hero: the opening of a page: its title/)
    expect(hero).toMatch(/layout, its arrangement: over = words over the picture; beside = picture beside the words/)
    expect(hero).toMatch(/side, where the picture sits, beside the words: right = on the right; left = on the left/)
    expect(hero).not.toMatch(/stacked|grid|split|media/)
    expect(text).toMatch(/^- features: several reasons to choose[^\n]*columns, how many across: 2 = two; 3 = three/m)
  })

  it('has a meaning for every shared setting', () => {
    for (const { name } of SETTINGS.filter((s) => s.name !== 'layout')) {
      const family = FAMILIES.find((f) => f.settings.some((s) => s.name === name))
      const value = family.settings.find((s) => s.name === name).options[0].value
      const one = vocabularyText({ ref: '@acme/site@1.0.0', schema: { T: { family: family.id, params: { [name]: { options: [value] } } } } })
      expect(one, name).toMatch(new RegExp(`^- ${family.id}: [^\\n]*\\b${name}, [a-z][^:]*: ${value} = `, 'm'))
    }
  })

  it('lists every variable in its own words, and marks a standard look only where it is declared as one', () => {
    expect(text).toMatch(/- shape: how round the corners of cards, pictures and buttons are; 0 Square · 0\.5 Sharp · 1 Soft · 2 Round \(default 1\) \[standard look\]/)
    expect(text).toMatch(/- type-lines: how much room there is between lines of text; 0\.9 Tight · 1 Normal · 1\.12 Relaxed \(default 1\) \[standard look\]/)
    // The foundation's own: listed in its words, with no mark, a standard name declared otherwise included.
    expect(text).toMatch(/- glow: How strongly the colours glow; 0 None · 1 Full \(default 1\)\n/)
    expect(text).toMatch(/- corners: \(default 0\.5\)\n/)
    expect(text).toMatch(/- space: \(default 4rem\)\n/)
    expect(text).toMatch(/- depth: 0 \| 0\.5 \| 1 \(default 0\.5\)\n/)
    expect(text).toMatch(/\[standard look\] is a number its sizes are multiplied by, 1 its own design/)
  })

  it('explains no mark when no variable is a standard look', () => {
    const own = vocabularyText({ ref: '@acme/site@1.0.0', schema: { _self: { vars: { glow: { default: '1' } } }, Banner: { description: 'A strip' } } })
    expect(own).toMatch(/Its variables, which a site sets in its theme\.yml under vars:\n- glow: \(default 1\)/)
    expect(own).not.toMatch(/standard look/)
  })

  it("gives a foundation's own declaration first: its options, their labels and its words", () => {
    const own = vocabularyText({
      ref: '@acme/site@1.0.0',
      schema: {
        _self: { vars: { shape: { options: [{ value: '0', label: 'Crisp' }, '1', '3'], default: '1', description: 'How round the cards are' } } },
        Banner: { description: 'A strip' },
      },
    })
    // Its own label wins, the standard's names a step it leaves unlabeled, and a step of its own stays bare.
    expect(own).toMatch(/- shape: How round the cards are; 0 Crisp · 1 Soft · 3 \(default 1\) \[standard look\]/)
  })

  it('says nothing of looks or families for a foundation that has neither', () => {
    const plain = vocabularyText({ ref: '@acme/site@1.0.0', schema: { Banner: { description: 'A strip' } } })
    expect(plain).not.toMatch(/What each family is|Its variables/)
  })
})

/**
 * A foundation's vocabulary says the foundation in its own words. An agent composes with the
 * foundation it reads, so the text marks nothing as standard and adds no words the foundation didn't
 * write [Diego, 2026-11-29]: its settings and variables as declared, and a family only where a type
 * declares one.
 */
import { describe, it, expect } from 'vitest'
import { vocabularyText } from '../src/vocabulary.js'

const schema = {
  _self: {
    vars: {
      shape: { default: '1' },
      space: { default: '4rem' },
      depth: { default: '0.5', options: ['0', '0.5', '1'] },
      glow: { type: 'select', options: [{ value: '0', label: 'None' }, { value: '1', label: 'Full' }], default: '1', description: 'How strongly the colours glow' },
    },
  },
  Hero: {
    description: 'The opening of a page',
    params: {
      layout: { type: 'select', options: [{ value: 'over', label: 'Words over the picture' }, { value: 'beside' }, 'split'], default: 'over' },
      side: { type: 'select', options: ['right', 'left'] },
    },
  },
  Points: { description: 'Reasons to choose', family: 'features', params: { columns: { options: [2, 3] } } },
  Mystery: { description: 'A section of its own kind', family: 'not-a-family' },
}
const text = vocabularyText({ ref: '@acme/site@1.0.0', schema })

describe("a foundation's vocabulary, in its own words", () => {
  it('lists each setting as declared, with a label only where the foundation wrote one', () => {
    expect(text).toMatch(/- layout: over \(Words over the picture\) \| beside \| split \(default "over"\)\n/)
    expect(text).toMatch(/- side: right \| left\n/)
    expect(text).toMatch(/- columns: 2 \| 3\n/)
  })

  it('names a family only where a type declares one, and says what a known one is', () => {
    // `Hero` declares none, so none is read off its name.
    expect(text).toMatch(/The opening of a page\n/)
    expect(text).toMatch(/Reasons to choose \[family: features\]/)
    expect(text).toMatch(/A section of its own kind \[family: not-a-family\]/)
    expect(text).toMatch(/What each family its types declare is:\n- features: several reasons to choose/)
    expect(text).not.toMatch(/^- hero:/m)
    expect(text).not.toMatch(/^- not-a-family:/m)
  })

  it('lists every variable in its own words, a standard name included', () => {
    expect(text).toMatch(/- glow: How strongly the colours glow; 0 None · 1 Full \(default 1\)\n/)
    expect(text).toMatch(/- shape: \(default 1\)\n/)
    expect(text).toMatch(/- space: \(default 4rem\)\n/)
    expect(text).toMatch(/- depth: 0 \| 0\.5 \| 1 \(default 0\.5\)\n/)
  })

  it('marks nothing as standard, and adds no words the foundation did not write', () => {
    expect(text).not.toMatch(/standard/i)
    expect(text).not.toMatch(/Square|Comfortable|Picture beside the words|the same in every foundation/)
  })

  it('says nothing of families or variables for a foundation that has neither', () => {
    const plain = vocabularyText({ ref: '@acme/site@1.0.0', schema: { Banner: { description: 'A strip' } } })
    expect(plain).not.toMatch(/What each family|Its variables/)
  })
})

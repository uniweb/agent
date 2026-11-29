/**
 * What the vocabulary says of the standards a foundation follows: the settings its families name,
 * what each family is, and the look variables it declares, each the same in every foundation, so an
 * agent knows them without reading each foundation.
 */
import { describe, it, expect } from 'vitest'
import { SETTINGS } from '@uniweb/schemas/families'
import { vocabularyText } from '../src/vocabulary.js'

const schema = {
  _self: { vars: { shape: { default: '1' }, corners: { default: '0.5' }, 'type-lines': { default: '1' } } },
  Hero: {
    description: 'The opening of a page',
    params: {
      layout: { type: 'select', options: [{ value: 'over' }, { value: 'beside' }], default: 'over' },
      side: { type: 'select', options: ['right', 'left'] },
      size: { type: 'select', options: ['display', 'page'] },
    },
  },
  Points: { description: 'Reasons to choose', family: 'features', params: { columns: { options: ['2', '3'] } } },
  Banner: { description: 'A strip of text', params: { layout: { options: ['a', 'b'] } } },
}
const text = vocabularyText({ ref: '@acme/site@1.0.0', schema })

describe('the standards a foundation follows, in its vocabulary', () => {
  it("marks a setting [standard] where the type's family names one of that name, and no other", () => {
    expect(text).toMatch(/- layout: over \| beside \(default "over"\) \[standard\]/)
    expect(text).toMatch(/- side: right \| left \[standard\]/)
    expect(text).toMatch(/- size: display \| page\n/)
    expect(text).toMatch(/- columns: 2 \| 3 \[standard\]/)
    // A type of no family has no standard settings, whatever their names.
    expect(text).toMatch(/- layout: a \| b\n/)
  })

  it('names the family a type resolves to, declared or by its name, and says what each is', () => {
    expect(text).toMatch(/The opening of a page \[family: hero\]/)
    expect(text).toMatch(/Reasons to choose \[family: features\]/)
    expect(text).toMatch(/A strip of text\n/)
    expect(text).toMatch(/- hero: the opening of a page: its title/)
    expect(text).toMatch(/- features: several reasons to choose, side by side/)
  })

  it('says once what each shared setting means', () => {
    const said = text.match(/A setting marked \[standard\] has a name that means the same in each foundation that uses it[^\n]*/)?.[0]
    expect(said).toBeTruthy()
    for (const { name } of SETTINGS) expect(said, name).toMatch(new RegExp(`\\b${name}\\b`))
  })

  it('lists the standard look variables the foundation declares, with their steps, and no other variable', () => {
    expect(text).toMatch(/- shape: how round the corners of cards, pictures and buttons are; 0 Square · 0\.5 Sharp · 1 Soft · 2 Round \(default 1\)/)
    expect(text).toMatch(/- type-lines: how much room there is between lines of text; 0\.9 Tight · 1 Normal · 1\.12 Relaxed \(default 1\)/)
    expect(text).not.toMatch(/- corners:/)
  })

  it("gives a foundation's own declaration first: its options, their labels, its default and its words", () => {
    const own = vocabularyText({
      ref: '@acme/site@1.0.0',
      schema: {
        _self: {
          vars: {
            shape: { options: [{ value: '0', label: 'Crisp' }, '1', '3'], default: '0', description: 'How round the cards are' },
          },
        },
        Banner: { description: 'A strip' },
      },
    })
    // Its own label wins, the standard's names a step it leaves unlabeled, and a step of its own stays bare.
    expect(own).toMatch(/- shape: How round the cards are; 0 Crisp · 1 Soft · 3 \(default 0\)/)
  })

  it('says nothing of looks or families for a foundation that has neither', () => {
    const plain = vocabularyText({ ref: '@acme/site@1.0.0', schema: { Banner: { description: 'A strip' } } })
    expect(plain).not.toMatch(/What each family is|Its look/)
  })
})

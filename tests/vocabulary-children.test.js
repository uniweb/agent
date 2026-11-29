/**
 * A type that holds other sections says so to an agent, in the foundation's words (`children:` in
 * its `meta.js`), and the layouts it offers them are the section's own `grid:` key, listed with its
 * settings, the first being the one a section gets when it names none. Without these lines an agent
 * read a container as a type with a heading and two settings, and nothing said what goes inside it.
 */
import { describe, it, expect } from 'vitest'
import { vocabularyText } from '../src/vocabulary.js'

const text = vocabularyText({
  ref: '@acme/site@1.0.0',
  schema: {
    Columns: {
      description: 'Sections side by side.',
      content: { title: 'A heading above the columns [0-1]' },
      children: { label: 'The sections side by side', hint: 'Each section inside takes the next column.', grid: [2, 3, '60/40'] },
      params: { gap: { type: 'select', options: ['narrow', 'wide'], default: 'wide' } },
    },
    Tabs: {
      description: 'Parts under tabs.',
      children: { label: { en: 'The parts', fr: 'Les parties' }, hint: 'Its heading names its tab.' },
    },
    Slides: { description: 'Slides.', children: { max: 6, types: ['Slide'] } },
    Anything: { description: 'Holds anything.', children: true },
    Hero: { description: 'An opening.', content: { title: 'The line' } },
  },
})

const block = (name) => {
  const at = text.indexOf(`## ${name}`)
  const next = text.indexOf('\n## ', at + 1)
  return text.slice(at, next < 0 ? undefined : next)
}

describe('a type that holds other sections', () => {
  it('says what it holds, in its own words', () => {
    expect(block('Columns')).toMatch(/^ {2}sections it holds inside it, of any type: The sections side by side — Each section inside takes the next column\.$/m)
    expect(block('Tabs')).toMatch(/^ {2}sections it holds inside it, of any type: The parts — Its heading names its tab\.$/m)
  })

  it('says how many, and of which types, where it limits them', () => {
    expect(block('Slides')).toMatch(/^ {2}sections it holds inside it 0–6, of the types Slide$/m)
    expect(block('Anything')).toMatch(/^ {2}sections it holds inside it, of any type$/m)
  })

  it('lists its layouts as the grid setting a section writes, the first the default', () => {
    expect(block('Columns')).toMatch(/settings \(frontmatter\):\n {4}- grid: 2 \| 3 \| 60\/40 \(default 2\), how the sections inside it are laid out\n {4}- gap: narrow \| wide \(default "wide"\)/)
    expect(block('Tabs')).not.toMatch(/- grid:/)
  })

  it('says nothing of the kind for a type that holds none', () => {
    expect(block('Hero')).not.toMatch(/sections it holds/)
    expect(block('Hero')).not.toMatch(/- grid:/)
  })
})

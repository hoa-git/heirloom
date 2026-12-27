import source from '../demo/cards.json'
import type { Box, Card, Memory } from './backend'

// The sample box behind /demo: the same five cards demo/seed.mjs loads into a real box, bundled with the site so
// anyone can look inside a filled box without an account. It never touches the backend.
const photos = import.meta.glob<string>('../demo/cards/*.jpg', { eager: true, query: '?url', import: 'default' })
const thumbs = import.meta.glob<string>('../demo/cards/thumbs/*.jpg', { eager: true, query: '?url', import: 'default' })
const NAMES = { keeper: 'Nora', cousin: 'Ben' } as const
const BY = { created_by: 'demo', created_at: '', updated_at: '' }

type SourceCard = Pick<Card, 'title' | 'written_by' | 'written_when' | 'tags' | 'ingredients' | 'steps' | 'story'>
  & { file: string; back?: string; memories: { as: string; body: string }[] }
const sourceCards = source.cards as SourceCard[]

export const demoBox: Box = { id: 'demo', ...source.box, created_by: 'demo', created_at: '' }

export const demoCards: Card[] = sourceCards.map(c => ({
  id: c.file, box_id: 'demo', title: c.title, written_by: c.written_by, written_when: c.written_when, tags: c.tags,
  ingredients: c.ingredients, steps: c.steps, story: c.story, share_token: null, ...BY,
  photo: photos[`../demo/cards/${c.file}.jpg`],
  photo_back: c.back ? photos[`../demo/cards/${c.back}.jpg`] : null,
  thumb: thumbs[`../demo/cards/thumbs/${c.file}.jpg`],
}))

export const demoMemories: Memory[] = sourceCards
  .flatMap(c => c.memories.map(m => ({ card_id: c.file, body: m.body, author_name: NAMES[m.as as keyof typeof NAMES] })))
  .map((m, id) => ({ ...m, id, box_id: 'demo', created_by: 'demo', created_at: '' }))

/** Every word must appear somewhere on the card, like the full text search of a real box. */
export function searchDemo(q: string): Card[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  return demoCards.filter(c => {
    const text = [c.title, c.written_by, c.ingredients, c.steps, c.story, ...c.tags].join(' ').toLowerCase()
    return words.every(w => text.includes(w))
  })
}

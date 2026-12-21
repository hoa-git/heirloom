import type { Card } from '../backend'

type Text = Pick<Card, 'title' | 'written_by' | 'written_when' | 'ingredients' | 'steps' | 'story'> & { tags?: string[] }

export function RecipeText({ card, as = 'h1' }: { card: Text; as?: 'h1' | 'h2' }) {
  const H = as
  // section headings sit one level below the title, so the outline never skips a level
  const S = as === 'h1' ? 'h2' : 'h3'
  const lines = card.ingredients.split('\n').map(l => l.trim()).filter(Boolean)
  return (
    <div className="recipe-text">
      <H>{card.title}</H>
      {(card.written_by || card.written_when) && <p className="card-by">In the hand of {[card.written_by, card.written_when].filter(Boolean).join(', ')}</p>}
      {card.tags && card.tags.length > 0 && <p className="tags">{card.tags.map(t => <span key={t} className="tag">{t}</span>)}</p>}
      {lines.length > 0 && (<><S className="sub">Ingredients</S><ul className="ingredients">{lines.map((l, i) => <li key={i}>{l}</li>)}</ul></>)}
      {card.steps.trim() && (<><S className="sub">Method</S><div className="steps">{card.steps.split(/\n{2,}|\n/).filter(s => s.trim()).map((s, i) => <p key={i}>{s}</p>)}</div></>)}
      {card.story.trim() && <aside className="story"><S className="sub">The story</S><p>{card.story}</p></aside>}
    </div>
  )
}

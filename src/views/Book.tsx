import { useState } from 'react'
import type { Box, Card, Memory } from '../backend'
import { Link } from '../Link'
import { RecipeText } from './RecipeText'

/** The printable cookbook: cover, contents, then one recipe per page with its handwritten card. */
export function Book({ box, cards, memories, backTo }: { box: Box; cards: Card[]; memories: Memory[]; backTo: string }) {
  const [photos, setPhotos] = useState(true)
  return (
    <div className="print-book">
      <div className="print-toolbar no-print">
        <Link to={backTo}>Back to the box</Link>
        <label className="toggle"><input type="checkbox" checked={photos} onChange={e => setPhotos(e.target.checked)} /> Include the handwritten cards</label>
        <button className="btn primary" onClick={() => window.print()}>Print or save as PDF</button>
      </div>
      <section className="cover">
        <p className="eyebrow">A family cookbook</p>
        <h1>{box.name}</h1>
        {box.dedication && <p className="dedication">{box.dedication}</p>}
        <p className="muted">{cards.length} recipes</p>
      </section>
      <nav className="toc"><h2>Recipes</h2><ol>{cards.map(c => <li key={c.id}>{c.title}{c.written_by && <span className="muted">, {c.written_by}</span>}</li>)}</ol></nav>
      {cards.map(c => (
        <section key={c.id} className="recipe-page">
          {photos && c.photo && <img className="print-photo" src={c.photo} alt="" />}
          <RecipeText card={c} as="h2" />
          {memories.filter(m => m.card_id === c.id).map(m => (
            <blockquote key={m.id} className="print-memory">{m.body} <cite>{m.author_name}</cite></blockquote>
          ))}
        </section>
      ))}
    </div>
  )
}

import type { Card } from '../backend'
import { Link } from '../Link'

export type CardTile = Pick<Card, 'id' | 'title' | 'written_by' | 'written_when' | 'thumb'>

export function CardTiles({ cards, to }: { cards: CardTile[]; to: (id: string) => string }) {
  return (
    <ul className="card-grid">
      {cards.map((c, i) => (
        <li key={c.id} style={{ ['--tilt' as string]: `${((i * 37) % 7) - 3}deg` }}>
          <Link to={to(c.id)} className="card-tile">
            {c.thumb ? <img src={c.thumb} alt="" loading="lazy" /> : <div className="no-photo" aria-hidden>❦</div>}
            <span className="card-title">{c.title}</span>
            {(c.written_by || c.written_when) && <span className="card-by">{[c.written_by, c.written_when].filter(Boolean).join(', ')}</span>}
          </Link>
        </li>
      ))}
    </ul>
  )
}

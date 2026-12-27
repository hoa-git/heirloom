import { useState } from 'react'
import type { Card } from '../backend'

/** The handwritten card itself, with Front and Back tabs when both sides were photographed. */
export function CardPhoto({ card }: { card: Pick<Card, 'title' | 'written_by' | 'photo' | 'photo_back'> }) {
  const [side, setSide] = useState<'front' | 'back'>('front')
  const shown = side === 'back' && card.photo_back ? card.photo_back : card.photo
  return (
    <div className="card-photo">
      {shown ? <img src={shown} alt={`${card.title}, handwritten${card.written_by ? ` by ${card.written_by}` : ''}`} /> : <div className="no-photo big" aria-hidden>❦</div>}
      {card.photo_back && (
        <div className="side-tabs" role="tablist">
          <button role="tab" aria-selected={side === 'front'} onClick={() => setSide('front')}>Front</button>
          <button role="tab" aria-selected={side === 'back'} onClick={() => setSide('back')}>Back</button>
        </div>
      )}
    </div>
  )
}

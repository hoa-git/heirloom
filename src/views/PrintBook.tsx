import { useEffect, useState } from 'react'
import { backend, type Box, type Card, type Memory } from '../backend'
import { Book } from './Book'

export function PrintBook({ boxId }: { boxId: string }) {
  const [box, setBox] = useState<Box | null>(null)
  const [cards, setCards] = useState<Card[] | null>(null)
  const [memories, setMemories] = useState<Memory[]>([])

  useEffect(() => {
    backend.from('boxes').select('*').eq('id', boxId).maybeSingle().then(({ data }) => setBox(data as Box | null))
    backend.from('cards').select('*').eq('box_id', boxId).order('title').then(({ data }) => setCards((data as Card[]) ?? []))
    backend.from('memories').select('*').eq('box_id', boxId).order('created_at').then(({ data }) => setMemories((data as Memory[]) ?? []))
  }, [boxId])

  if (!box || !cards) return <p className="muted page">Gathering the cards…</p>
  return <Book box={box} cards={cards} memories={memories} backTo={`/box/${boxId}`} />
}

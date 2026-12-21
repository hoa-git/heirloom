import { useEffect, useState } from 'react'
import { backend, errText } from '../backend'
import { RecipeText } from './RecipeText'
import { Notice } from './Notice'

interface SharedCard { title: string; written_by: string; written_when: string; ingredients: string; steps: string; story: string; photo: string | null; box_name: string }

export function Shared({ token }: { token: string }) {
  const [card, setCard] = useState<SharedCard | null | undefined>(undefined)
  const [err, setErr] = useState('')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    backend.rpc('shared_card', { token }).then(({ data, error }) => {
      if (error) return setErr(errText(error))
      setCard((data as SharedCard[] | null)?.[0] ?? null)
    })
  }, [token, attempt])
  useEffect(() => { if (card) document.title = `${card.title} · Heirloom` }, [card])

  let body: React.ReactNode
  if (err) body = <Notice tone="error" title="Could not open this card." action={<button className="btn primary" onClick={() => { setErr(''); setAttempt(a => a + 1) }}>Try again</button>}>{err}</Notice>
  else if (card === undefined) body = <div className="loading" aria-busy="true">Opening the card…</div>
  else if (card === null) body = (
    <Notice title="This card is no longer shared." action={<a href="/" className="btn">What is Heirloom?</a>}>
      Whoever sent the link has stopped sharing it, or the link was copied wrong. Ask them for a new one.
    </Notice>
  )
  else body = (
    <>
      <p className="eyebrow">From the recipe box “{card.box_name}”</p>
      <div className="card-view-grid">
        <div className="card-photo">{card.photo && <img src={card.photo} alt={`${card.title}, handwritten`} />}</div>
        <RecipeText card={card} />
      </div>
    </>
  )
  return (
    <>
      <header className="topbar"><a href="/" className="brand" aria-label="Heirloom, home"><span className="brand-mark" aria-hidden>❦</span> Heirloom</a></header>
      <main className="page shared">
        {body}
        <footer className="shared-foot">Saved with <a href="/">Heirloom</a>, a shared recipe box that keeps the handwriting.</footer>
      </main>
    </>
  )
}

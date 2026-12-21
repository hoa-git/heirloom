import { useEffect, useState } from 'react'
import { backend, CARD_LIST_COLUMNS, errText, type Box, type Card, type Member } from '../backend'
import { Link } from '../Link'
import type { SessionUser } from '../session'
import { Notice } from './Notice'

type CardTile = Pick<Card, 'id' | 'box_id' | 'title' | 'written_by' | 'written_when' | 'tags' | 'thumb' | 'updated_at' | 'created_by'>

export function BoxView({ boxId, user }: { boxId: string; user: SessionUser }) {
  const [box, setBox] = useState<Box | null | undefined>(undefined)
  const [members, setMembers] = useState<Member[]>([])
  const [cards, setCards] = useState<CardTile[] | null>(null)
  const [q, setQ] = useState('')
  const [invite, setInvite] = useState<string>('')
  const [err, setErr] = useState('')
  const [loadErr, setLoadErr] = useState('')
  const [searchErr, setSearchErr] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    setLoadErr('')
    backend.from('boxes').select('*').eq('id', boxId).maybeSingle().then(({ data, error }) => {
      if (error) return setLoadErr(errText(error))
      setBox(data as Box | null)
    })
    backend.from('box_members').select('*').eq('box_id', boxId).order('joined_at').then(({ data }) => { if (data) setMembers(data as Member[]) })
  }, [boxId, attempt])

  useEffect(() => {
    const t = setTimeout(async () => {
      let query = backend.from('cards').select(CARD_LIST_COLUMNS).eq('box_id', boxId)
      if (q.trim()) query = query.textSearch('search', q.trim(), { type: 'websearch', config: 'simple' })
      const { data, error } = await query.order('title')
      setSearchErr(Boolean(error))
      // keep the cards already on screen when a search fails, rather than claiming nothing matches
      if (error) { setErr(errText(error)); setCards(c => c ?? []); return }
      setErr('')
      setCards(data as CardTile[])
    }, q ? 250 : 0)
    return () => clearTimeout(t)
  }, [boxId, q, attempt])

  const me = members.find(m => m.user_id === user.id)
  const keeper = me?.role === 'keeper'

  async function makeInvite() {
    setErr('')
    const { data, error } = await backend.from('invites').insert({ box_id: boxId }).select('code').single()
    if (error) return setErr(errText(error))
    setInvite(data.code)
  }

  if (loadErr && !box) return <Notice tone="error" title="Could not open the box." action={<button className="btn primary" onClick={() => setAttempt(a => a + 1)}>Try again</button>}>{loadErr}</Notice>
  if (box === undefined) return <div className="loading" aria-busy="true">Opening the box…</div>
  if (box === null) return (
    <Notice title="This box is not on your shelf." action={<Link to="/" className="btn">Your boxes</Link>}>
      It may have been removed, or you have not joined its family yet. A relative can send you an invite code.
    </Notice>
  )

  const inviteUrl = invite ? `${location.origin}/join/${invite}` : ''
  return (
    <div className="box-view">
      <div className="box-head">
        <div>
          <p className="eyebrow"><Link to="/">Your boxes</Link></p>
          <h1>{box.name}</h1>
          {box.dedication && <p className="dedication">{box.dedication}</p>}
        </div>
        <div className="box-actions">
          <Link to={`/box/${boxId}/new`} className="btn primary">Add a card</Link>
          <Link to={`/box/${boxId}/print`} className="btn">Print the cookbook</Link>
        </div>
      </div>

      <section className="family" aria-label="Family">
        <ul className="member-chips">
          {members.map(m => (
            <li key={m.user_id} className={m.role}>{m.display_name || 'Relative'}{m.role === 'keeper' && <span className="tag">keeper</span>}</li>
          ))}
        </ul>
        {keeper && (
          <div className="invite">
            {invite ? (
              <p>Send this to a relative: <code className="code">{invite}</code> or the link{' '}
                <button className="btn link" onClick={() => navigator.clipboard.writeText(inviteUrl).then(() => setCopied(true))}>{copied ? 'link copied' : 'copy link'}</button>
                <span className="muted small"> (works for 14 days)</span></p>
            ) : <button className="btn small" onClick={makeInvite}>Invite a relative</button>}
          </div>
        )}
      </section>

      <div className="search">
        <label className="sr-only" htmlFor="q">Search the cards</label>
        <input id="q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search: molasses, Christmas…" />
      </div>
      {err && <p className="error" role="alert">{err}</p>}

      {cards === null ? (
        <ul className="card-grid" aria-busy="true" aria-label="Loading cards">
          {[0, 1, 2, 3].map(i => <li key={i}><div className="card-tile skeleton"><div className="no-photo" /><span /><span /></div></li>)}
        </ul>
      ) : cards.length === 0 && !searchErr ? (
        q ? <Notice title={`No card mentions “${q}”.`}>Search looks through titles, ingredients, the method and the stories. Try one word, like an ingredient.</Notice> :
          <Notice title="The box is empty." action={<Link to={`/box/${boxId}/new`} className="btn primary">Add the first card</Link>}>
            Start with the card everyone asks about. A phone photo is enough; you can type it up later.
          </Notice>
      ) : cards.length === 0 ? null : (
        <ul className="card-grid">
          {cards.map((c, i) => (
            <li key={c.id} style={{ ['--tilt' as string]: `${((i * 37) % 7) - 3}deg` }}>
              <Link to={`/box/${boxId}/card/${c.id}`} className="card-tile">
                {c.thumb ? <img src={c.thumb} alt="" loading="lazy" /> : <div className="no-photo" aria-hidden>❦</div>}
                <span className="card-title">{c.title}</span>
                {(c.written_by || c.written_when) && <span className="card-by">{[c.written_by, c.written_when].filter(Boolean).join(', ')}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

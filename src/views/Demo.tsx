import { useState } from 'react'
import { demoBox, demoCards, demoMemories, searchDemo } from '../demo'
import { Link } from '../Link'
import { Book } from './Book'
import { CardPhoto } from './CardPhoto'
import { CardTiles } from './CardTiles'
import { Notice } from './Notice'
import { RecipeText } from './RecipeText'

/** A filled box anyone can look through without an account. Read only; see src/demo.ts. */
export function Demo({ page }: { page?: string }) {
  if (page === 'print') return <Book box={demoBox} cards={demoCards} memories={demoMemories} backTo="/demo" />
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand" aria-label="Heirloom, home"><span className="brand-mark" aria-hidden>❦</span> Heirloom</Link>
        <Link to="/" className="btn primary small">Start your own box</Link>
      </header>
      <main className="page">
        <p className="note">You are looking through a sample box. In your own box, relatives also add cards, fix the typing and write down what they remember.</p>
        {page ? <DemoCard id={page} /> : <DemoBox />}
      </main>
    </>
  )
}

function DemoBox() {
  const [q, setQ] = useState('')
  const cards = searchDemo(q)
  return (
    <div className="box-view">
      <div className="box-head">
        <div>
          <h1>{demoBox.name}</h1>
          <p className="dedication">{demoBox.dedication}</p>
        </div>
        <div className="box-actions"><Link to="/demo/print" className="btn">See the cookbook</Link></div>
      </div>
      <div className="search">
        <label className="sr-only" htmlFor="q">Search the cards</label>
        <input id="q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search: molasses, pineapple…" />
      </div>
      {cards.length ? <CardTiles cards={cards} to={id => `/demo/${id}`} /> : (
        <Notice title={`No card mentions “${q}”.`}>Search looks through titles, ingredients, the method and the stories. Try “lemon”.</Notice>
      )}
    </div>
  )
}

function DemoCard({ id }: { id: string }) {
  const card = demoCards.find(c => c.id === id)
  if (!card) return <Notice title="This card is not in the box." action={<Link to="/demo" className="btn">Back to the box</Link>} />
  const memories = demoMemories.filter(m => m.card_id === id)
  return (
    <article className="card-view">
      <p className="eyebrow"><Link to="/demo">Back to the box</Link></p>
      <div className="card-view-grid">
        <CardPhoto card={card} />
        <RecipeText card={card} />
      </div>
      {memories.length > 0 && (
        <section className="memories" aria-labelledby="mem-h">
          <h2 id="mem-h">What the family remembers</h2>
          <ul>{memories.map(m => <li key={m.id}><blockquote>{m.body}</blockquote><p className="mem-by">{m.author_name}</p></li>)}</ul>
        </section>
      )}
    </article>
  )
}

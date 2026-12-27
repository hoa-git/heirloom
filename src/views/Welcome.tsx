import { useState } from 'react'
import { backend, isNetworkError, OFFLINE_TEXT } from '../backend'
import { refreshSession } from '../session'
import { Link } from '../Link'

export function Welcome({ joinCode }: { joinCode?: string }) {
  const [mode, setMode] = useState<'in' | 'up'>(joinCode ? 'up' : 'in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setMsg('')
    try {
      if (mode === 'up') {
        const { data, error } = await backend.auth.signUp.email({ email, password, name, callbackURL: location.href })
        if (error) { setMsg(isNetworkError(error) ? OFFLINE_TEXT : error.message ?? 'Could not create the account.'); return }
        if (!data?.session) { setMsg('Check your email to confirm the account, then sign in.'); setMode('in'); return }
      } else {
        const { error } = await backend.auth.signIn.email({ email, password })
        if (error) { setMsg(isNetworkError(error) ? OFFLINE_TEXT : error.message ?? 'Email or password is not right.'); return }
      }
      await refreshSession()
    } catch (e) {
      setMsg(isNetworkError(e as Error) ? OFFLINE_TEXT : 'Something went wrong. Please try again.')
    } finally { setBusy(false) }
  }

  return (
    <main className="welcome">
      <section className="welcome-story">
        <p className="eyebrow">A shared recipe box for your family</p>
        <h1>Her handwriting stays.<br />The recipe gets saved.</h1>
        <p className="lede">
          Photograph the cards in the shoebox, type them up beside the photo, and write down the story that goes with
          each one. Invite your relatives to fill in what they remember. Print the book when it is done.
        </p>
        <ul className="steps-list">
          <li><span>1</span> Snap a card. Faded pencil is brought back in the browser.</li>
          <li><span>2</span> Transcribe it next to the photo, together with the family.</li>
          <li><span>3</span> Share one card by link, or print the whole cookbook.</li>
        </ul>
        <p className="welcome-demo"><Link to="/demo" className="btn">Look inside a sample box</Link> <span className="muted">No account needed.</span></p>
      </section>
      <div className="welcome-side">
        {/* drawn, not a scan: shows what a box holds without borrowing anyone's family card */}
        <figure className="hero-card" aria-hidden>
          <div className="hero-paper">
            <p className="hero-title">Apple Stack Cake <span>Lucy, '62</span></p>
            <p>2 c. sorghum molasses</p>
            <p>1 c. lard, 3 eggs, 5 c. flour</p>
            <p>dried apples, cooked down w/ cinnamon</p>
            <p>bake 7 thin layers. let stand 2 days</p>
          </div>
          <figcaption className="hero-note">Seven layers, never six. She said six was for company.<span>Ray</span></figcaption>
        </figure>
        <form className="auth-card" onSubmit={submit} aria-labelledby="auth-title">
          <h2 id="auth-title">{mode === 'in' ? 'Open your box' : 'Start a box'}</h2>
          {joinCode && <p className="note">You were invited with code <strong>{joinCode.toUpperCase()}</strong>. Create an account or sign in to join.</p>}
          {mode === 'up' && (
            <label>Your name<input value={name} onChange={e => setName(e.target.value)} required maxLength={60} autoComplete="name" /></label>
          )}
          <label>Email<input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" /></label>
          <label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'} /></label>
          {msg && <p className="error" role="alert">{msg}</p>}
          <button className="btn primary" disabled={busy}>{busy ? 'One moment…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
          <button type="button" className="btn link" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg('') }}>
            {mode === 'in' ? 'New here? Create an account' : 'Already have an account? Sign in'}
          </button>
        </form>
      </div>
    </main>
  )
}

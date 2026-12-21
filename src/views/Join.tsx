import { useEffect, useRef, useState } from 'react'
import { backend, errText, isNetworkError, OFFLINE_TEXT } from '../backend'
import { navigate } from '../router'
import { Link } from '../Link'
import type { SessionUser } from '../session'
import { Notice } from './Notice'

type Failure = { title: string; body: string; retry?: boolean }

// join_box messages (migrations/20261220153913_invite_errors.sql): "not valid" for a wrong code, "expired" after 14 days.
function failure(e: { message?: string }): Failure {
  const m = e.message ?? ''
  if (isNetworkError(e)) return { title: 'Could not reach the box.', body: OFFLINE_TEXT, retry: true }
  if (/expired/i.test(m)) return { title: 'This invite has expired.', body: 'Invite codes last 14 days. Ask the keeper of the box for a new one; it takes them one tap.' }
  if (/not valid/i.test(m)) return { title: 'That code does not open a box.', body: 'Check it against the message you were sent: 8 letters and numbers, like 7F3K9Q2A. Or ask for a new one.' }
  return { title: 'Could not join the box.', body: errText(e), retry: true }
}

export function Join({ code, user }: { code: string; user: SessionUser }) {
  const [fail, setFail] = useState<Failure | null>(null)
  const [attempt, setAttempt] = useState(0)
  const done = useRef(-1)
  useEffect(() => {
    if (done.current === attempt) return
    done.current = attempt
    backend.rpc('join_box', { invite_code: code, display_name: user.name ?? '' }).then(({ data, error }) => {
      if (error) setFail(failure(error))
      else navigate(`/box/${data}`)
    })
  }, [code, user.name, attempt])

  if (!fail) return <div className="loading" aria-busy="true">Opening the box…</div>
  return (
    <Notice tone="error" title={fail.title} action={
      <>
        {fail.retry && <button className="btn primary" onClick={() => { setFail(null); setAttempt(a => a + 1) }}>Try again</button>}
        <Link to="/" className="btn">Your boxes</Link>
      </>
    }>
      {fail.body}<br /><span className="muted small">The code you used: <code className="code">{code.toUpperCase()}</code></span>
    </Notice>
  )
}

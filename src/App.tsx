import { match, usePath } from './router'
import { useSession } from './session'
import { Welcome } from './views/Welcome'
import { Home } from './views/Home'
import { BoxView } from './views/BoxView'
import { CardEditor } from './views/CardEditor'
import { CardView } from './views/CardView'
import { PrintBook } from './views/PrintBook'
import { Demo } from './views/Demo'
import { Shared } from './views/Shared'
import { Join } from './views/Join'
import { Shell } from './views/Shell'
import { Notice } from './views/Notice'
import { Link } from './Link'
import { useOnline } from './online'

export default function App() {
  const online = useOnline()
  return (
    <>
      {!online && (
        <p className="offline-banner" role="status">
          You are offline. Cards already on screen stay readable; saving waits until the connection is back.
        </p>
      )}
      <Routes />
    </>
  )
}

function Routes() {
  const route = match(usePath())
  const user = useSession()

  // The sample box and a shared card are public: no sign-in needed.
  if (route.name === 'demo') return <Demo page={route.page} />
  if (route.name === 'shared') return <Shared token={route.token} />
  if (user === undefined) return <div className="loading" aria-busy="true">Opening the box…</div>
  if (!user) return <Welcome joinCode={route.name === 'join' ? route.code : undefined} />

  let page: React.ReactNode
  switch (route.name) {
    case 'home': page = <Home user={user} />; break
    case 'join': page = <Join code={route.code} user={user} />; break
    case 'box': page = <BoxView boxId={route.boxId} user={user} />; break
    case 'print': return <PrintBook boxId={route.boxId} />
    case 'newCard': page = <CardEditor boxId={route.boxId} />; break
    case 'editCard': page = <CardEditor boxId={route.boxId} cardId={route.cardId} />; break
    case 'card': page = <CardView boxId={route.boxId} cardId={route.cardId} user={user} />; break
    default: page = <Notice title="That page is not in the box." action={<Link to="/" className="btn">Go to your boxes</Link>} />
  }
  return <Shell user={user}>{page}</Shell>
}

import { useCallback, useEffect, useState } from 'react'
import { NavLink, Route, Routes } from 'react-router'
import { ensureSession, logout } from './lib/api'
import { useSession } from './lib/useSession'
import Account from './pages/Account'
import Calendar from './pages/Calendar'
import Settings from './pages/Settings'
import Stats from './pages/Stats'

export default function App() {
  const user = useSession()
  const [offline, setOffline] = useState(false)

  // Al primo avvio crea l'utente anonimo; dopo un logout ne crea uno nuovo.
  const start = useCallback(() => {
    ensureSession().then(
      () => setOffline(false),
      () => setOffline(true),
    )
  }, [])
  useEffect(start, [start])

  return (
    <div className="layout">
      <nav>
        <span className="brand">Quanteieri</span>
        <NavLink to="/" end>Calendario</NavLink>
        <NavLink to="/statistiche">Statistiche</NavLink>
        <NavLink to="/impostazioni">Impostazioni</NavLink>
        {user && !user.isAnonymous ? (
          <>
            <span className="muted">{user.email}</span>
            <button type="button" className="link" onClick={() => logout().catch(() => setOffline(true))}>
              Esci
            </button>
          </>
        ) : (
          <NavLink to="/accedi">Accedi</NavLink>
        )}
      </nav>
      {offline && !user && (
        <p className="error" role="alert">
          Impossibile raggiungere il server.{' '}
          <button type="button" className="link" onClick={start}>Riprova</button>
        </p>
      )}
      <main>
        <Routes>
          <Route path="/" element={<Calendar />} />
          <Route path="/statistiche" element={<Stats />} />
          <Route path="/impostazioni" element={<Settings />} />
          <Route path="/accedi" element={<Account key="login" mode="login" />} />
          <Route path="/registrati" element={<Account key="register" mode="register" />} />
        </Routes>
      </main>
    </div>
  )
}

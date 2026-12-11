import { useEffect } from 'react'
import { Link, NavLink, Route, Routes } from 'react-router'
import AppToast from './components/AppToast'
import AwardToast from './components/AwardToast'
import { logout } from './lib/api'
import { recordVisit, resetAwards } from './lib/awards'
import { useSession } from './lib/useSession'
import { useSettings } from './lib/useSettings'
import Account from './pages/Account'
import Awards from './pages/Awards'
import Calendar from './pages/Calendar'
import { DeleteAccount, Privacy } from './pages/Legal'
import Settings from './pages/Settings'
import Stats from './pages/Stats'
import Welcome from './pages/Welcome'

export default function App() {
  const user = useSession()
  // Le impostazioni servono a tutto il sito: il tema si applica a ogni pagina.
  const settings = useSettings(user)
  const userId = user?.id
  const isGuest = user?.isAnonymous

  // Premi: a ogni apertura (e quando si torna sulla scheda in un altro giorno) si segna la visita.
  // Si ricontrolla anche quando l'ospite crea un account, che è un premio a sé.
  useEffect(() => {
    if (!userId) return
    void recordVisit()
    const onFocus = () => void recordVisit()
    window.addEventListener('focus', onFocus)
    return () => {
      window.removeEventListener('focus', onFocus)
      resetAwards()
    }
  }, [userId])
  useEffect(() => {
    if (userId && isGuest === false) void recordVisit()
  }, [userId, isGuest])

  return (
    <div className="layout">
      <nav>
        <Link className="brand" to="/">Quanteieri</Link>
        {user && (
          <>
            <NavLink to="/" end>Calendario</NavLink>
            <NavLink to="/statistiche">Statistiche</NavLink>
            <NavLink to="/premi">Premi</NavLink>
            <NavLink to="/impostazioni">Impostazioni</NavLink>
            {user.isAnonymous ? (
              <NavLink to="/accedi">Accedi</NavLink>
            ) : (
              <>
                <span className="muted">{user.email}</span>
                <button type="button" className="link" onClick={() => void logout()}>Esci</button>
              </>
            )}
          </>
        )}
      </nav>
      <main>
        <Routes>
          <Route path="/accedi" element={<Account key="login" mode="login" />} />
          <Route path="/registrati" element={<Account key="register" mode="register" />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/elimina-account" element={<DeleteAccount />} />
          {user ? (
            <>
              <Route path="/" element={<Calendar />} />
              <Route path="/statistiche" element={<Stats />} />
              <Route path="/premi" element={<Awards />} />
              <Route path="/impostazioni" element={<Settings settings={settings} />} />
            </>
          ) : (
            // Senza sessione ogni pagina porta al benvenuto.
            <Route path="*" element={<Welcome />} />
          )}
        </Routes>
      </main>
      <AppToast />
      {user && <AwardToast />}
    </div>
  )
}

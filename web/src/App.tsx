import { Link, NavLink, Route, Routes } from 'react-router'
import { logout } from './lib/api'
import { useSession } from './lib/useSession'
import { useSettings } from './lib/useSettings'
import Account from './pages/Account'
import Calendar from './pages/Calendar'
import Settings from './pages/Settings'
import Stats from './pages/Stats'
import Welcome from './pages/Welcome'

export default function App() {
  const user = useSession()
  // Le impostazioni servono a tutto il sito: il tema si applica a ogni pagina.
  const settings = useSettings(user)

  return (
    <div className="layout">
      <nav>
        <Link className="brand" to="/">Quanteieri</Link>
        {user && (
          <>
            <NavLink to="/" end>Calendario</NavLink>
            <NavLink to="/statistiche">Statistiche</NavLink>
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
          {user ? (
            <>
              <Route path="/" element={<Calendar />} />
              <Route path="/statistiche" element={<Stats />} />
              <Route path="/impostazioni" element={<Settings settings={settings} />} />
            </>
          ) : (
            // Senza sessione ogni pagina porta al benvenuto.
            <Route path="*" element={<Welcome />} />
          )}
        </Routes>
      </main>
    </div>
  )
}

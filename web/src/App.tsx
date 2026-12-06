import { NavLink, Route, Routes } from 'react-router'
import { logout } from './lib/api'
import { useSession } from './lib/useSession'
import Account from './pages/Account'
import Calendar from './pages/Calendar'
import Settings from './pages/Settings'
import Stats from './pages/Stats'
import Welcome from './pages/Welcome'

export default function App() {
  const user = useSession()

  return (
    <div className="layout">
      <nav>
        <span className="brand">Quanteieri</span>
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
              <Route path="/impostazioni" element={<Settings />} />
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

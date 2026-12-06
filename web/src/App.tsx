import { NavLink, Route, Routes } from 'react-router'
import Calendar from './pages/Calendar'
import Settings from './pages/Settings'
import Stats from './pages/Stats'

export default function App() {
  return (
    <div className="layout">
      <nav>
        <span className="brand">Quanteieri</span>
        <NavLink to="/" end>Calendario</NavLink>
        <NavLink to="/statistiche">Statistiche</NavLink>
        <NavLink to="/impostazioni">Impostazioni</NavLink>
      </nav>
      <main>
        <Routes>
          <Route path="/" element={<Calendar />} />
          <Route path="/statistiche" element={<Stats />} />
          <Route path="/impostazioni" element={<Settings />} />
        </Routes>
      </main>
    </div>
  )
}

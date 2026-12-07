import { useState } from 'react'
import { Link } from 'react-router'
import { ApiError, continueAsGuest } from '../lib/api'

/** Prima schermata per chi non ha una sessione: accesso, registrazione oppure ospite. */
export default function Welcome() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function guest() {
    setBusy(true)
    setError(null)
    try {
      await continueAsGuest()
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 429
          ? 'Troppi tentativi. Riprova tra un minuto.'
          : 'Impossibile raggiungere il server. Riprova.',
      )
      setBusy(false)
    }
  }

  return (
    <section className="welcome">
      <span className="welcome-logo" aria-hidden="true" />
      <h1>Quanteieri</h1>
      <p className="muted">Per ogni giorno scegli una o più icone e, se vuoi, scrivi una nota accanto a ognuna.</p>
      <div className="welcome-actions">
        <Link className="button" to="/accedi">Accedi</Link>
        <Link className="button outline" to="/registrati">Crea un account</Link>
        <button type="button" className="button ghost" onClick={guest} disabled={busy}>
          Procedi come ospite
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <p className="muted small">
        Come ospite il calendario resta solo su questo browser. Puoi creare un account in seguito senza perdere i giorni segnati.
      </p>
      <p className="muted small"><Link to="/privacy">Privacy</Link></p>
    </section>
  )
}

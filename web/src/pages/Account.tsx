import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError, login, register } from '../lib/api'
import { useSession } from '../lib/useSession'

function message(err: unknown): string {
  if (!(err instanceof ApiError)) return 'Impossibile raggiungere il server. Riprova.'
  if (err.code === 'invalid_credentials') return 'Email o password sbagliate.'
  if (err.code === 'email_taken') return 'Questa email è già registrata.'
  if (err.status === 429) return 'Troppi tentativi. Riprova tra un minuto.'
  if (err.code === 'invalid_input') {
    const fields = err.issues.map((i) => i.path)
    if (fields.includes('email')) return "L'indirizzo email non è valido."
    if (fields.includes('password')) return 'La password deve avere almeno 8 caratteri.'
  }
  return 'Qualcosa è andato storto. Riprova.'
}

/** Pagina di accesso (`login`) o di registrazione (`register`). */
export default function Account({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login'
  const user = useSession()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await (isLogin ? login(email, password) : register(email, password))
      navigate('/')
    } catch (err) {
      setError(message(err))
      setBusy(false)
    }
  }

  return (
    <section className="account">
      <h1>{isLogin ? 'Accedi' : 'Crea un account'}</h1>
      <p className="muted">
        {isLogin
          ? 'I giorni segnati su questo dispositivo senza account non vengono trasferiti nel tuo account.'
          : user?.isAnonymous
            ? 'I giorni che hai già segnato restano nel tuo nuovo account.'
            : 'Con un account ritrovi il tuo calendario su ogni dispositivo.'}
      </p>
      <form onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button type="submit" disabled={busy}>
          {isLogin ? 'Accedi' : 'Registrati'}
        </button>
      </form>
      <p className="muted">
        {isLogin ? (
          <>Non hai un account? <Link to="/registrati">Registrati</Link></>
        ) : (
          <>Hai già un account? <Link to="/accedi">Accedi</Link></>
        )}
      </p>
    </section>
  )
}

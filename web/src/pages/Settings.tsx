import { useState, type CSSProperties, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { ApiError, api, changeEmail, changePassword, deleteAccount } from '../lib/api'
import { toISO } from '../lib/dates'
import {
  COLOR_LABELS, CUSTOM_THEME, PRESETS, backgroundOf, colorsOf, parseTheme, presetOf, type Colors,
} from '../lib/theme'
import { useSession } from '../lib/useSession'
import type { Settings as SettingsStore } from '../lib/useSettings'

function message(err: unknown): string {
  if (!(err instanceof ApiError)) return 'Impossibile raggiungere il server. Riprova.'
  if (err.code === 'wrong_password') return 'La password attuale non è giusta.'
  if (err.code === 'email_taken') return 'Questa email è già usata da un altro account.'
  if (err.status === 429) return 'Troppi tentativi. Riprova tra un minuto.'
  if (err.code === 'invalid_input') {
    const fields = err.issues.map((i) => i.path)
    if (fields.includes('email')) return "L'indirizzo email non è valido."
    if (fields.includes('newPassword')) return 'La nuova password deve avere almeno 8 caratteri.'
  }
  return 'Qualcosa è andato storto. Riprova.'
}

/** Piccola anteprima di un tema: sfondo, un pannello, il testo e il segno di oggi. */
function Swatch({ label, colors, photo, selected, onClick }: {
  label: string
  colors: Colors
  photo?: string
  selected: boolean
  onClick: () => void
}) {
  const style = {
    background: backgroundOf(colors, photo),
    '--swatch-ink': colors.ink,
    '--swatch-glass': colors.glass,
    '--swatch-indicator': colors.indicator,
  } as CSSProperties
  return (
    <button type="button" className={selected ? 'swatch selected' : 'swatch'} aria-pressed={selected} style={style} onClick={onClick}>
      <span className="swatch-card" aria-hidden="true">
        <span>Aa</span>
        <i />
      </span>
      <span className="swatch-name">{label}</span>
    </button>
  )
}

function ThemeSection({ settings }: { settings: SettingsStore }) {
  const choice = parseTheme(settings.data ?? {})
  const ready = settings.data !== null
  // Senza colori personalizzati salvati si parte da quelli del tema in uso.
  const custom = choice.custom ?? colorsOf(choice)

  return (
    <>
      <h2>Tema</h2>
      <div className="swatches">
        {PRESETS.map((p) => (
          <Swatch
            key={p.key}
            label={p.label}
            colors={p.colors}
            photo={p.photo}
            selected={ready && choice.theme === p.key}
            onClick={() => settings.save({ theme: p.key })}
          />
        ))}
        <Swatch
          label="Personalizzato"
          colors={custom}
          selected={ready && choice.theme === CUSTOM_THEME}
          onClick={() => settings.save({ theme: CUSTOM_THEME, customTheme: custom })}
        />
      </div>

      {choice.theme === CUSTOM_THEME && (
        <div className="colors">
          {COLOR_LABELS.map(({ key, label }) => (
            <label key={key}>
              <input
                type="color"
                value={custom[key]}
                onChange={(e) => settings.save({ customTheme: { ...custom, [key]: e.target.value } })}
              />
              {label}
            </label>
          ))}
          <p className="muted small">
            Riparti dai colori di:{' '}
            {PRESETS.map((p, i) => (
              <span key={p.key}>
                {i > 0 && ', '}
                <button type="button" className="link" onClick={() => settings.save({ customTheme: presetOf(p.key)!.colors })}>
                  {p.label}
                </button>
              </span>
            ))}
          </p>
        </div>
      )}

      {!ready && <p className="muted small">Carico le tue impostazioni…</p>}
      {settings.failed && <p className="error" role="alert">Il tema non è stato salvato. Controlla la connessione e riprova.</p>}
    </>
  )
}

/** Un modulo con il suo stato: occupato, errore, conferma. */
function Form({ title, done, submitLabel, action, children }: {
  title: string
  done: string
  submitLabel: string
  action: () => Promise<void>
  children: ReactNode
}) {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setBusy(true)
    setResult(null)
    try {
      await action()
      setResult({ ok: true, text: done })
    } catch (err) {
      setResult({ ok: false, text: message(err) })
    }
    setBusy(false)
  }

  return (
    <form onSubmit={submit}>
      <h3>{title}</h3>
      {children}
      {result && <p className={result.ok ? 'done' : 'error'} role={result.ok ? 'status' : 'alert'}>{result.text}</p>}
      <button type="submit" className="button" disabled={busy}>{submitLabel}</button>
    </form>
  )
}

function AccountSection({ email }: { email: string }) {
  const [newEmail, setNewEmail] = useState('')
  const [emailPassword, setEmailPassword] = useState('')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')

  return (
    <>
      <h2>Account</h2>
      <p className="muted">Sei registrato come <strong>{email}</strong>.</p>
      <div className="forms">
        <Form
          title="Cambia email"
          done="Email cambiata."
          submitLabel="Cambia email"
          action={async () => {
            await changeEmail(newEmail, emailPassword)
            setNewEmail('')
            setEmailPassword('')
          }}
        >
          <label>
            Nuova email
            <input type="email" autoComplete="email" required value={newEmail} onChange={(e) => setNewEmail(e.target.value)} />
          </label>
          <label>
            Password attuale
            <input type="password" autoComplete="current-password" required value={emailPassword} onChange={(e) => setEmailPassword(e.target.value)} />
          </label>
        </Form>
        <Form
          title="Cambia password"
          done="Password cambiata. Gli altri dispositivi dovranno accedere di nuovo."
          submitLabel="Cambia password"
          action={async () => {
            await changePassword(current, next)
            setCurrent('')
            setNext('')
          }}
        >
          <label>
            Password attuale
            <input type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label>
            Nuova password
            <input type="password" autoComplete="new-password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
        </Form>
      </div>
    </>
  )
}

function DataSection({ isGuest }: { isGuest: boolean }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(message(err))
    }
    setBusy(false)
  }

  /** Scarica un file JSON con profilo, impostazioni e tutti i giorni. */
  const download = () =>
    run(async () => {
      const data = await api<unknown>('/me/export')
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = url
      link.download = `quanteieri-dati-${toISO(new Date())}.json`
      link.click()
      URL.revokeObjectURL(url)
    })

  return (
    <>
      <h2>I tuoi dati</h2>
      <p className="muted small">Cosa viene salvato e perché: <Link to="/privacy">Privacy</Link>.</p>
      <p className="muted">Puoi scaricare una copia di tutto quello che hai salvato: giorni, note e impostazioni.</p>
      <button type="button" className="button" disabled={busy} onClick={() => void download()}>Scarica i miei dati</button>

      <h2>{isGuest ? 'Elimina i miei dati' : "Elimina l'account"}</h2>
      {confirming ? (
        <div className="confirm" role="alertdialog" aria-label="Conferma eliminazione">
          <p>
            <strong>Vuoi davvero eliminare tutto?</strong> {isGuest ? 'I tuoi giorni' : "L'account, i giorni"}, le note e le
            impostazioni vengono cancellati subito e non si possono recuperare.
          </p>
          <button type="button" className="button danger" disabled={busy} onClick={() => void run(deleteAccount)}>
            Sì, elimina tutto
          </button>
          <button type="button" className="button ghost" disabled={busy} onClick={() => setConfirming(false)}>Annulla</button>
        </div>
      ) : (
        <>
          <p className="muted">
            {isGuest
              ? 'Cancella dal server tutti i giorni segnati come ospite.'
              : "Cancella l'account e tutti i suoi dati, su tutti i dispositivi."}
          </p>
          <button type="button" className="button danger" onClick={() => setConfirming(true)}>
            {isGuest ? 'Elimina i miei dati' : "Elimina l'account"}
          </button>
        </>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}

export default function Settings({ settings }: { settings: SettingsStore }) {
  const user = useSession()
  if (!user) return null

  return (
    <section className="settings">
      <h1>Impostazioni</h1>
      <ThemeSection settings={settings} />
      {user.isAnonymous ? (
        <>
          <h2>Account</h2>
          <p className="muted">
            Stai usando il sito come ospite: i tuoi giorni sono legati a questo browser. Con un account li ritrovi su ogni
            dispositivo, e quelli che hai già segnato restano.
          </p>
          <Link className="button primary" to="/registrati">Crea un account</Link>
        </>
      ) : (
        <AccountSection email={user.email ?? ''} />
      )}
      <DataSection isGuest={user.isAnonymous} />
    </section>
  )
}

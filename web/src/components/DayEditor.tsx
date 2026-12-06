import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError, api } from '../lib/api'
import { dayLabel, weekdayOf } from '../lib/dates'
import { ICONS } from '../lib/icons'
import type { Entry } from '../pages/Calendar'

const NOTE_MAX = 500

/** Dove si trova sullo schermo la scheda del giorno, a zoom finito. */
export type Box = { left: number; top: number; width: number; height: number; radius: number }

type Props = {
  date: string
  box: Box
  entry: Entry | null
  /** Chiamata dopo un salvataggio (voce nuova) o una cancellazione (null). */
  onSaved: (entry: Entry | null) => void
  onClose: () => void
}

/**
 * Il contenuto del giorno ingrandito: scelta dell'icona e, se c'è un'icona, nota facoltativa.
 * È disegnato sopra la scheda del calendario, che nel frattempo si è ingrandita fino a `box`.
 */
export default function DayEditor({ date, box, entry, onSaved, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [icon, setIcon] = useState(entry?.icon ?? null)
  const [note, setNote] = useState(entry?.note ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useLayoutEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])

  async function run(action: () => Promise<Entry | null>) {
    setBusy(true)
    setError(null)
    try {
      onSaved(await action())
      onClose()
    } catch (err) {
      setError(
        err instanceof ApiError && err.code === 'date_not_editable'
          ? 'Questo giorno non si può modificare.'
          : 'Salvataggio non riuscito. Riprova.',
      )
      setBusy(false)
    }
  }

  function save(e: FormEvent) {
    e.preventDefault()
    if (!icon) return
    void run(async () => {
      const res = await api<{ entry: Entry }>(`/entries/${date}`, { method: 'PUT', body: { icon, note } })
      return res.entry
    })
  }

  function remove() {
    void run(async () => {
      await api(`/entries/${date}`, { method: 'DELETE' })
      return null
    })
  }

  return (
    <dialog
      ref={ref}
      className="day-editor"
      style={{ left: box.left, top: box.top, width: box.width, height: box.height, borderRadius: box.radius }}
      aria-labelledby="day-editor-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        // Click fuori dalla scheda: si torna al mese.
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <form onSubmit={save}>
        <header>
          <div className="date-day">
            <span className="date-day-of-month">{Number(date.slice(8))}</span>
            <span className="date-day-of-week">{weekdayOf(date)}</span>
          </div>
          <h2 id="day-editor-title">{dayLabel(date)}</h2>
          <button type="button" className="close" aria-label="Chiudi" onClick={onClose}>×</button>
        </header>

        <div className="icon-picker" role="group" aria-label="Icona del giorno">
          {ICONS.map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              className={key === icon ? 'selected' : undefined}
              aria-pressed={key === icon}
              aria-label={label}
              title={label}
              onClick={() => setIcon(key === icon ? null : key)}
            >
              <Icon weight="duotone" aria-hidden="true" />
            </button>
          ))}
        </div>

        {icon ? (
          <label className="note">
            Nota (facoltativa)
            <textarea rows={3} maxLength={NOTE_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        ) : (
          <p className="hint">Scegli un'icona per poter aggiungere una nota.</p>
        )}

        {error && <p className="error" role="alert">{error}</p>}

        <div className="day-editor-actions">
          {entry && (
            <button type="button" className="button ghost danger" disabled={busy} onClick={remove}>
              Togli
            </button>
          )}
          <button type="submit" className="button primary" disabled={busy || !icon}>Salva</button>
        </div>
      </form>
    </dialog>
  )
}

import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { ApiError, api } from '../lib/api'
import { dayLabel, weekdayOf } from '../lib/dates'
import { ICONS, ICON_BY_KEY, MAX_ITEMS_PER_DAY } from '../lib/icons'
import type { Entry } from '../pages/Calendar'

const NOTE_MAX = 500

/** Dove si trova sullo schermo la scheda del giorno, a zoom finito. */
export type Box = { left: number; top: number; width: number; height: number; radius: number }

/** Una riga in modifica: `id` serve solo a React per distinguere due righe con la stessa icona. */
type Row = { id: number; icon: string; note: string }

type Props = {
  date: string
  box: Box
  entry: Entry | null
  /** Chiamata dopo un salvataggio (voce nuova) o una cancellazione (null). */
  onSaved: (entry: Entry | null) => void
  onClose: () => void
}

/**
 * Il contenuto del giorno ingrandito: un elenco di righe, ognuna con un'icona e una nota facoltativa.
 * È disegnato sopra la scheda del calendario, che nel frattempo si è ingrandita fino a `box`.
 */
export default function DayEditor({ date, box, entry, onSaved, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [rows, setRows] = useState<Row[]>(() =>
    (entry?.items ?? []).map((item, id) => ({ id, icon: item.icon, note: item.note ?? '' })),
  )
  const [nextId, setNextId] = useState(rows.length)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const full = rows.length >= MAX_ITEMS_PER_DAY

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

  /** Aggiunge in fondo una riga con questa icona e porta il cursore sulla sua nota. */
  function add(icon: string) {
    if (full) return
    setRows([...rows, { id: nextId, icon, note: '' }])
    setNextId(nextId + 1)
    requestAnimationFrame(() => {
      const input = list.current?.querySelector<HTMLInputElement>('li:last-child input')
      input?.scrollIntoView({ block: 'nearest' })
      input?.focus()
    })
  }

  function setNote(id: number, note: string) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, note } : row)))
  }

  function remove(id: number) {
    setRows((prev) => prev.filter((row) => row.id !== id))
  }

  /** Salva le righe; se sono state tolte tutte, il giorno torna vuoto. */
  function save(e: FormEvent) {
    e.preventDefault()
    void run(async () => {
      if (rows.length === 0) {
        await api(`/entries/${date}`, { method: 'DELETE' })
        return null
      }
      const items = rows.map(({ icon, note }) => ({ icon, note }))
      const res = await api<{ entry: Entry }>(`/entries/${date}`, { method: 'PUT', body: { items } })
      return res.entry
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

        {rows.length > 0 ? (
          <ul ref={list} className="day-rows">
            {rows.map((row, i) => {
              const icon = ICON_BY_KEY[row.icon]
              const name = `riga ${i + 1}, ${icon?.label ?? row.icon}`
              return (
                <li key={row.id}>
                  {icon && <icon.Icon className="day-row-icon" weight="duotone" aria-hidden="true" />}
                  <input
                    type="text"
                    maxLength={NOTE_MAX}
                    placeholder="Nota (facoltativa)"
                    aria-label={`Nota della ${name}`}
                    value={row.note}
                    onChange={(e) => setNote(row.id, e.target.value)}
                  />
                  <button type="button" className="close" aria-label={`Togli la ${name}`} title="Togli" onClick={() => remove(row.id)}>
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="hint day-rows">
            {entry
              ? 'Hai tolto tutte le righe: con "Salva" il giorno torna vuoto.'
              : "Scegli un'icona qui sotto per aggiungere una riga. Accanto a ognuna puoi scrivere una nota."}
          </p>
        )}

        <div className="day-add">
          <p className="hint">
            {full
              ? `Hai raggiunto il massimo di ${MAX_ITEMS_PER_DAY} righe.`
              : `Aggiungi una riga (${rows.length} di ${MAX_ITEMS_PER_DAY})`}
          </p>
          <div className="icon-picker" role="group" aria-label="Aggiungi una riga con questa icona">
            {ICONS.map(({ key, label, Icon }) => (
              <button key={key} type="button" aria-label={`Aggiungi ${label}`} title={label} disabled={full} onClick={() => add(key)}>
                <Icon weight="duotone" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        {error && <p className="error" role="alert">{error}</p>}

        <div className="day-editor-actions">
          <button type="submit" className="button primary" disabled={busy || (rows.length === 0 && !entry)}>Salva</button>
        </div>
      </form>
    </dialog>
  )
}

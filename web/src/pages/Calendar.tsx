import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CaretLeft, CaretRight } from '@phosphor-icons/react'
import { useSearchParams } from 'react-router'
import DayEditor, { type Box } from '../components/DayEditor'
import { api } from '../lib/api'
import { refreshAwards } from '../lib/awards'
import {
  GRID_WEEKS, WEEKDAYS, addMonths, clampMonth, isEditable, monthGrid, monthLabel, monthLimits, monthOf, monthRange, today, weekdayOf,
} from '../lib/dates'
import { ICON_BY_KEY } from '../lib/icons'

/** Una riga del giorno: un'icona e la sua nota facoltativa. */
export type Item = { icon: string; note: string | null }
export type Entry = { date: string; items: Item[] }
type Entries = Record<string, Entry>
/** Giorno ingrandito: come spostare il calendario e dove disegnare la scheda. */
type Opened = { date: string; transform: string; box: Box }

/** Lato massimo, in pixel, del giorno ingrandito. */
const ZOOM_SIZE = 640
/** Altezza che serve al contenuto della scheda: icone da aggiungere, 10 righe, bottone. */
const EDITOR_MIN_HEIGHT = 640
/** Oltre questo raggio gli angoli della scheda taglierebbero il contenuto. */
const EDITOR_MAX_RADIUS = 56

export default function Calendar() {
  const now = today()
  const [params, setParams] = useSearchParams()
  const month = clampMonth(params.get('mese'), now)
  const { min, max } = monthLimits(now)
  const cells = monthGrid(month)

  // Voci del mese mostrato: `loaded` dice a quale mese appartengono.
  const [loaded, setLoaded] = useState<{ month: string; entries: Entries } | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [opened, setOpened] = useState<Opened | null>(null)
  const stage = useRef<HTMLElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let current = true
    const { from, to } = monthRange(month)
    api<{ entries: Entry[] }>(`/entries?from=${from}&to=${to}`).then(
      ({ entries }) => {
        if (!current) return
        setLoaded({ month, entries: Object.fromEntries(entries.map((e) => [e.date, e])) })
        setFailed(null)
      },
      () => {
        if (current) setFailed(month)
      },
    )
    return () => {
      current = false
    }
  }, [month, attempt])

  // Se la finestra cambia dimensione le misure dello zoom non valgono più.
  useEffect(() => {
    const close = () => setOpened(null)
    window.addEventListener('resize', close)
    return () => window.removeEventListener('resize', close)
  }, [])

  const entries = loaded?.month === month ? loaded.entries : null
  const error = failed === month && !entries

  function go(to: string) {
    setOpened(null)
    setParams(to === monthOf(now) ? {} : { mese: to })
  }

  /**
   * Come nell'esempio grafico: tutto il calendario si ingrandisce e si sposta
   * finché la scheda del giorno scelto è al centro, grande `ZOOM_SIZE`.
   */
  function open(date: string, button: HTMLButtonElement) {
    const card = button.querySelector('.date')!.getBoundingClientRect()
    const area = stage.current!.getBoundingClientRect()
    const whole = panel.current!.getBoundingClientRect()
    const width = Math.min(ZOOM_SIZE, area.width - 24, area.height - 24)
    const scale = width / card.width
    // La scheda ingrandita può essere più bassa del contenuto (oggi, per la barretta): allora si sporge.
    const height = Math.min(area.height - 24, Math.max(card.height * scale, EDITOR_MIN_HEIGHT))
    const center = { x: area.left + area.width / 2, y: area.top + area.height / 2 }
    const pivot = { x: whole.left + whole.width / 2, y: whole.top + whole.height / 2 }
    const x = center.x - pivot.x - (card.left + card.width / 2 - pivot.x) * scale
    const y = center.y - pivot.y - (card.top + card.height / 2 - pivot.y) * scale
    setOpened({
      date,
      transform: `translate(${x}px, ${y}px) scale(${scale})`,
      box: {
        left: center.x - width / 2,
        top: center.y - height / 2,
        width,
        height,
        radius: Math.min(EDITOR_MAX_RADIUS, parseFloat(getComputedStyle(button.querySelector('.date')!).borderRadius) * scale),
      },
    })
  }

  /** Aggiorna (o toglie, con null) la voce di un giorno dopo il salvataggio. */
  function update(date: string, entry: Entry | null) {
    // Un giorno salvato può far scattare un premio.
    if (entry) void refreshAwards()
    setLoaded((prev) => {
      if (!prev || prev.month !== monthOf(date)) return prev
      const next = { ...prev.entries }
      if (entry) next[date] = entry
      else delete next[date]
      return { month: prev.month, entries: next }
    })
  }

  return (
    <section
      ref={stage}
      className={opened ? 'stage zoomed' : 'stage'}
      style={{ '--rows': GRID_WEEKS } as CSSProperties}
    >
      <header className="calendar-head">
        <h1 aria-live="polite">{monthLabel(month)}</h1>
        <div className="calendar-nav">
          {month !== monthOf(now) && (
            <button type="button" className="button ghost" onClick={() => go(monthOf(now))}>Oggi</button>
          )}
          {/* Sul telefono le parole lasciano il posto alle frecce. */}
          <button type="button" className="button step" aria-label="Mese precedente" disabled={month <= min} onClick={() => go(addMonths(month, -1))}>
            <span aria-hidden="true">Precedente</span>
            <CaretLeft weight="bold" aria-hidden="true" />
          </button>
          <button type="button" className="button step" aria-label="Mese successivo" disabled={month >= max} onClick={() => go(addMonths(month, 1))}>
            <span aria-hidden="true">Successivo</span>
            <CaretRight weight="bold" aria-hidden="true" />
          </button>
        </div>
      </header>

      {error && (
        <p className="error" role="alert">
          Impossibile caricare il mese.{' '}
          <button type="button" className="link" onClick={() => setAttempt((n) => n + 1)}>Riprova</button>
        </p>
      )}

      <div
        ref={panel}
        className={entries ? 'calendar-dates' : 'calendar-dates loading'}
        style={{ transform: opened?.transform }}
      >
        {WEEKDAYS.map((w) => <span key={w} className="weekday" aria-hidden="true">{w}</span>)}
        {cells.map(({ date, inMonth }) => {
          const entry = inMonth ? entries?.[date] : undefined
          const icons = (entry?.items ?? []).flatMap((item) => ICON_BY_KEY[item.icon] ?? [])
          // Nella casella c'è posto per una nota sola: la prima scritta.
          const note = entry?.items.find((item) => item.note)?.note
          // Si aprono solo oggi e i giorni passati del mese mostrato.
          const editable = inMonth && !!entries && isEditable(date, now)
          const classes = [
            'date-wrapper',
            inMonth ? 'active-month' : 'other-month',
            inMonth && !isEditable(date, now) && 'locked',
            date === now && 'active-day',
            date === opened?.date && 'selected',
          ].filter(Boolean).join(' ')
          return (
            <button
              key={date}
              type="button"
              className={classes}
              disabled={!editable}
              aria-label={editable ? `${Number(date.slice(8))} ${monthLabel(month)}${icons.map((i) => `, ${i.label}`).join('')}` : undefined}
              onClick={(e) => open(date, e.currentTarget)}
            >
              <div className="date">
                <div className="date-day">
                  <span className="date-day-of-month">{Number(date.slice(8))}</span>
                  <span className="date-day-of-week">{weekdayOf(date)}</span>
                </div>
                {icons.length > 0 && (
                  <div className="date-icons" data-count={icons.length}>
                    {icons.map(({ Icon }, i) => <Icon key={i} weight="duotone" aria-hidden="true" />)}
                    {icons.length > 1 && <span className="date-more">+{icons.length - 1}</span>}
                  </div>
                )}
                {note && (
                  // Con tante icone non c'è posto per il testo: resta solo il puntino.
                  <div className={icons.length > 4 ? 'date-title compact' : 'date-title'}>
                    <span className="date-title-dot" />
                    <span className="date-title-text">{note}</span>
                  </div>
                )}
              </div>
              {date === now && <div className="active-day-indicator" />}
            </button>
          )
        })}
      </div>

      {opened && (
        <DayEditor
          key={opened.date}
          date={opened.date}
          box={opened.box}
          entry={entries?.[opened.date] ?? null}
          onSaved={(entry) => update(opened.date, entry)}
          onClose={() => setOpened(null)}
        />
      )}
    </section>
  )
}

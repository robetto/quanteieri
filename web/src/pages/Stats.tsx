import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../lib/api'
import { addMonths, dayLabel, monthLabel, monthOf, shiftDays, today } from '../lib/dates'
import { ICON_BY_KEY } from '../lib/icons'

type Stats = {
  totalDays: number
  firstDate: string | null
  lastDate: string | null
  byIcon: { icon: string; count: number }[]
  byMonth: { month: string; total: number; icons: Record<string, number> }[]
  longestStreak: { length: number; from: string | null; to: string | null }
}

/** I periodi tra cui scegliere: `from` è il primo giorno contato, null per "da sempre". */
const PERIODS: { key: string; label: string; from: (now: string) => string | null }[] = [
  { key: 'sempre', label: 'Da sempre', from: () => null },
  { key: 'anno', label: "Quest'anno", from: (now) => `${now.slice(0, 4)}-01-01` },
  { key: '12mesi', label: 'Ultimi 12 mesi', from: (now) => `${addMonths(monthOf(now), -11)}-01` },
  { key: '30giorni', label: 'Ultimi 30 giorni', from: (now) => shiftDays(now, -29) },
]

const days = (n: number) => (n === 1 ? '1 giorno' : `${n} giorni`)
const times = (n: number) => (n === 1 ? '1 volta' : `${n} volte`)
const shortDay = (date: string) => dayLabel(date).split(' ').slice(1).join(' ')

/** Tutti i mesi da `from` a `to` compresi, anche quelli senza giorni segnati. */
function monthsBetween(from: string, to: string): string[] {
  const months: string[] = []
  for (let m = from; m <= to; m = addMonths(m, 1)) months.push(m)
  return months
}

function Tile({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <div className="tile">
      <span className="tile-label">{label}</span>
      <strong className="tile-value">{value}</strong>
      {detail && <span className="tile-detail">{detail}</span>}
    </div>
  )
}

/** Barre orizzontali: quante volte è stata usata ogni icona, dalla più usata. */
function IconChart({ rows }: { rows: Stats['byIcon'] }) {
  const max = Math.max(...rows.map((r) => r.count))
  return (
    <ul className="icon-chart">
      {rows.map(({ icon, count }) => {
        const known = ICON_BY_KEY[icon]
        return (
          <li key={icon}>
            {known ? <known.Icon weight="duotone" aria-hidden="true" /> : <span />}
            <span className="icon-chart-name">{known?.label ?? icon}</span>
            <span className="bar-track">
              <span className="bar" style={{ width: `${(count / max) * 100}%` }} />
            </span>
            <span className="icon-chart-count">{times(count)}</span>
          </li>
        )
      })}
    </ul>
  )
}

/** Colonne: quanti giorni segnati in ogni mese del periodo. */
function MonthChart({ months, totals }: { months: string[]; totals: Map<string, number> }) {
  const max = Math.max(1, ...months.map((m) => totals.get(m) ?? 0))
  // Con pochi mesi c'è posto per il numero sopra ogni colonna e il nome sotto.
  const roomy = months.length <= 12
  return (
    <>
      <div className={roomy ? 'month-chart roomy' : 'month-chart'} aria-hidden="true">
        {months.map((month) => {
          const total = totals.get(month) ?? 0
          const [name, year] = monthLabel(month).split(' ') as [string, string]
          const january = month.endsWith('-01')
          return (
            <div key={month} className="month-col" tabIndex={0}>
              <span className="tip">{monthLabel(month)}: {days(total)}</span>
              {roomy && <span className="month-value">{total > 0 ? total : ''}</span>}
              <span className="col" style={{ height: `${(total / max) * 100}%` }} />
              <span className="month-name">{roomy ? name.slice(0, 3) : january ? year : ''}</span>
            </div>
          )
        })}
      </div>
      <table className="sr-only">
        <caption>Giorni segnati per mese</caption>
        <thead><tr><th>Mese</th><th>Giorni segnati</th></tr></thead>
        <tbody>
          {months.map((month) => (
            <tr key={month}><td>{monthLabel(month)}</td><td>{totals.get(month) ?? 0}</td></tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

export default function Stats() {
  const now = today()
  const [period, setPeriod] = useState(PERIODS[0]!)
  const [loaded, setLoaded] = useState<{ key: string; stats: Stats } | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const from = period.from(now)

  useEffect(() => {
    let current = true
    api<Stats>(from ? `/stats?from=${from}&to=${now}` : '/stats').then(
      (stats) => {
        if (!current) return
        setLoaded({ key: period.key, stats })
        setFailed(null)
      },
      () => {
        if (current) setFailed(period.key)
      },
    )
    return () => {
      current = false
    }
  }, [period, from, now, attempt])

  const stats = loaded?.key === period.key ? loaded.stats : null
  const used = stats?.byIcon.filter((r) => r.count > 0) ?? []
  const totalIcons = used.reduce((sum, r) => sum + r.count, 0)
  const top = used[0] ? ICON_BY_KEY[used[0].icon] : undefined
  const streak = stats?.longestStreak
  // "Da sempre" parte dal primo giorno segnato; gli altri periodi dal loro inizio.
  const firstMonth = from ? monthOf(from) : stats?.firstDate ? monthOf(stats.firstDate) : monthOf(now)
  const months = monthsBetween(firstMonth, monthOf(now))

  return (
    <section className="stats">
      <h1>Statistiche</h1>
      <div className="periods" role="group" aria-label="Periodo">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            className={p.key === period.key ? 'button primary' : 'button'}
            aria-pressed={p.key === period.key}
            onClick={() => setPeriod(p)}
          >
            {p.label}
          </button>
        ))}
      </div>

      {failed === period.key && !stats && (
        <p className="error" role="alert">
          Impossibile caricare le statistiche.{' '}
          <button type="button" className="link" onClick={() => setAttempt((n) => n + 1)}>Riprova</button>
        </p>
      )}
      {!stats && failed !== period.key && <p className="muted">Carico le statistiche…</p>}

      {stats && stats.totalDays === 0 && (
        <p className="muted">
          {from ? 'In questo periodo non hai segnato nessun giorno.' : 'Non hai ancora segnato nessun giorno.'}{' '}
          <Link to="/">Vai al calendario</Link>
        </p>
      )}

      {stats && stats.totalDays > 0 && (
        <>
          <div className="tiles">
            <Tile
              label="Giorni segnati"
              value={String(stats.totalDays)}
              detail={stats.firstDate ? `dal ${shortDay(stats.firstDate)}` : undefined}
            />
            <Tile label="Icone messe" value={String(totalIcons)} detail={`${used.length} diverse`} />
            <Tile
              label="Serie più lunga"
              value={days(streak!.length)}
              detail={
                streak!.from && streak!.to && streak!.length > 1
                  ? `dal ${shortDay(streak!.from)} al ${shortDay(streak!.to)}`
                  : streak!.from
                    ? shortDay(streak!.from)
                    : undefined
              }
            />
            <Tile label="Icona più usata" value={top?.label ?? used[0]!.icon} detail={times(used[0]!.count)} />
          </div>

          <h2>Quante volte per icona</h2>
          <IconChart rows={used} />

          {months.length > 1 && (
            <>
              <h2>Giorni segnati per mese</h2>
              <MonthChart months={months} totals={new Map(stats.byMonth.map((m) => [m.month, m.total]))} />
            </>
          )}
        </>
      )}
    </section>
  )
}

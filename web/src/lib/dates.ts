// Date del calendario. Un giorno è una stringa 'AAAA-MM-GG', un mese 'AAAA-MM',
// sempre nel fuso orario di chi usa il sito.

/** Si possono modificare oggi e i giorni passati fino a 5 anni indietro. */
export const EDITABLE_YEARS_BACK = 5
/** Il calendario si può sfogliare fino a 2 anni in avanti. */
export const BROWSABLE_YEARS_AHEAD = 2

const pad = (n: number) => String(n).padStart(2, '0')

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function parse(date: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y!, m! - 1, d ?? 1)
}

export function today(): string {
  return toISO(new Date())
}

/** Il giorno più vecchio che si può ancora modificare. */
export function oldestEditable(now = today()): string {
  const d = parse(now)
  d.setFullYear(d.getFullYear() - EDITABLE_YEARS_BACK)
  return toISO(d)
}

export function isEditable(date: string, now = today()): boolean {
  return date <= now && date >= oldestEditable(now)
}

/** Il giorno che viene `n` giorni dopo (o prima, con `n` negativo). */
export function shiftDays(date: string, n: number): string {
  const d = parse(date)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

export const monthOf = (date: string) => date.slice(0, 7)

export function addMonths(month: string, n: number): string {
  const d = parse(month)
  d.setMonth(d.getMonth() + n)
  return monthOf(toISO(d))
}

/** Primo e ultimo mese che si possono aprire. */
export function monthLimits(now = today()): { min: string; max: string } {
  return { min: monthOf(oldestEditable(now)), max: addMonths(monthOf(now), BROWSABLE_YEARS_AHEAD * 12) }
}

/** Riporta dentro i limiti un mese letto dall'indirizzo; se non è valido, il mese attuale. */
export function clampMonth(month: string | null, now = today()): string {
  if (!month || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return monthOf(now)
  const { min, max } = monthLimits(now)
  return month < min ? min : month > max ? max : month
}

export type Cell = { date: string; inMonth: boolean }

/** Ogni mese è disegnato su 6 settimane, così il calendario ha sempre la stessa misura. */
export const GRID_WEEKS = 6

/**
 * Sei settimane intere (da lunedì a domenica) a partire da quella che contiene il primo del mese:
 * i giorni dei mesi vicini che le completano hanno `inMonth: false`.
 */
export function monthGrid(month: string): Cell[] {
  const first = parse(month)
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - ((first.getDay() + 6) % 7))
  const cells: Cell[] = []
  for (const d = start; cells.length < GRID_WEEKS * 7; d.setDate(d.getDate() + 1)) {
    const date = toISO(d)
    cells.push({ date, inMonth: monthOf(date) === month })
  }
  return cells
}

/** Primo e ultimo giorno del mese. */
export function monthRange(month: string): { from: string; to: string } {
  const first = parse(month)
  return { from: `${month}-01`, to: toISO(new Date(first.getFullYear(), first.getMonth() + 1, 0)) }
}

/** "LUN", "MAR"... per un giorno. */
export const weekdayOf = (date: string) => WEEKDAYS[(parse(date).getDay() + 6) % 7]!

export const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom']

const monthFormat = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' })
const dayFormat = new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** "Dicembre 2026" */
export const monthLabel = (month: string) => capitalize(monthFormat.format(parse(month)))
/** "Domenica 6 dicembre 2026" */
export const dayLabel = (date: string) => capitalize(dayFormat.format(parse(date)))

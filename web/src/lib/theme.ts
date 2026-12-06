// Temi del sito. Un tema è un insieme di sei colori; lo stile li legge dalle variabili CSS
// definite in index.css. Il tema scelto sta nelle impostazioni dell'utente (`theme` e
// `customTheme`) e, in copia, nel browser, così al prossimo avvio non si vede un cambio di colori.

export type Colors = {
  /** Sfondo: sfumatura dal primo al secondo colore. */
  bg1: string
  bg2: string
  /** Testo e icone. */
  ink: string
  /** Colore opposto al testo: scritte sui bottoni pieni, fondo dei campi e del giorno ingrandito. */
  contrast: string
  /** Tinta dei pannelli di vetro. */
  glass: string
  /** Barra sotto il giorno di oggi. */
  indicator: string
}

export type Preset = { key: string; label: string; colors: Colors; photo?: string }

export const COLOR_LABELS: { key: keyof Colors; label: string }[] = [
  { key: 'bg1', label: 'Sfondo, primo colore' },
  { key: 'bg2', label: 'Sfondo, secondo colore' },
  { key: 'ink', label: 'Testo e icone' },
  { key: 'glass', label: 'Pannelli' },
  { key: 'contrast', label: 'Fondo dei campi e scritte dei bottoni pieni' },
  { key: 'indicator', label: 'Segno del giorno di oggi' },
]

/** Il primo è il tema predefinito: i colori e la foto dell'esempio grafico. */
export const PRESETS: Preset[] = [
  {
    key: 'aurora',
    label: 'Aurora',
    photo: '/sfondi/aurora.jpg',
    colors: { bg1: '#b0124e', bg2: '#8093b4', ink: '#ffffff', contrast: '#282828', glass: '#ffffff', indicator: '#e1f5fe' },
  },
  {
    key: 'notte',
    label: 'Notte',
    colors: { bg1: '#0b1026', bg2: '#27408b', ink: '#ffffff', contrast: '#101936', glass: '#c7d7ff', indicator: '#7dd3fc' },
  },
  {
    key: 'tramonto',
    label: 'Tramonto',
    colors: { bg1: '#f08a24', bg2: '#a3195b', ink: '#ffffff', contrast: '#4a1230', glass: '#ffffff', indicator: '#fde68a' },
  },
  {
    key: 'bosco',
    label: 'Bosco',
    colors: { bg1: '#14532d', bg2: '#0f766e', ink: '#f4fff8', contrast: '#0b2e1c', glass: '#d9ffe8', indicator: '#bbf7d0' },
  },
  {
    key: 'grafite',
    label: 'Grafite',
    colors: { bg1: '#18181b', bg2: '#52525b', ink: '#fafafa', contrast: '#18181b', glass: '#ffffff', indicator: '#fafafa' },
  },
  {
    key: 'carta',
    label: 'Carta',
    colors: { bg1: '#f6efe3', bg2: '#dccbb2', ink: '#2b2622', contrast: '#fffaf2', glass: '#6b5844', indicator: '#c2410c' },
  },
]

export const DEFAULT_THEME = PRESETS[0]!.key
export const CUSTOM_THEME = 'custom'

/** La scelta dell'utente: un tema pronto oppure `custom`, più gli ultimi colori personalizzati. */
export type ThemeChoice = { theme: string; custom: Colors | null }

const HEX = /^#[0-9a-f]{6}$/i

function parseColors(value: unknown): Colors | null {
  if (!value || typeof value !== 'object') return null
  const v = value as Record<string, unknown>
  const colors = {} as Colors
  for (const { key } of COLOR_LABELS) {
    const c = v[key]
    if (typeof c !== 'string' || !HEX.test(c)) return null
    colors[key] = c
  }
  return colors
}

/** Legge la scelta dalle impostazioni salvate; quello che non è valido torna al tema predefinito. */
export function parseTheme(settings: unknown): ThemeChoice {
  const s = (settings && typeof settings === 'object' ? settings : {}) as Record<string, unknown>
  const custom = parseColors(s.customTheme)
  const known = PRESETS.some((p) => p.key === s.theme) || (s.theme === CUSTOM_THEME && custom)
  return { theme: known ? (s.theme as string) : DEFAULT_THEME, custom }
}

export const presetOf = (key: string) => PRESETS.find((p) => p.key === key)

/** I colori in uso con questa scelta. */
export function colorsOf(choice: ThemeChoice): Colors {
  if (choice.theme === CUSTOM_THEME && choice.custom) return choice.custom
  return (presetOf(choice.theme) ?? PRESETS[0]!).colors
}

/** Lo sfondo CSS di un tema: la sua foto oppure la sfumatura dei due colori. */
export function backgroundOf(colors: Colors, photo?: string): string {
  return photo ? `url('${photo}') center / cover` : `linear-gradient(135deg, ${colors.bg1}, ${colors.bg2})`
}

/** '#rrggbb' → 'r g b', la forma usata dalle variabili --glass e --shade. */
function triplet(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  return `${n >> 16} ${(n >> 8) & 255} ${n & 255}`
}

/** Vero se il colore è chiaro (luminosità percepita). */
function isLight(hex: string): boolean {
  const [r, g, b] = triplet(hex).split(' ').map(Number) as [number, number, number]
  return 0.299 * r + 0.587 * g + 0.114 * b > 150
}

const VARS = [
  '--bg', '--bg-image', '--bg-opacity', '--ink', '--ink-dark', '--weekday', '--glass', '--shade', '--indicator', '--danger', 'color-scheme',
]
const CACHE_KEY = 'quanteieri.theme'

/** Applica il tema a tutto il sito. Con `null` (nessun utente) torna quello predefinito. */
export function applyTheme(choice: ThemeChoice | null): void {
  const style = document.documentElement.style
  try {
    if (choice) localStorage.setItem(CACHE_KEY, JSON.stringify({ theme: choice.theme, customTheme: choice.custom }))
    else localStorage.removeItem(CACHE_KEY)
  } catch {
    // Senza spazio nel browser il tema si applica lo stesso: non viene solo ricordato.
  }
  // Il tema predefinito è quello scritto in index.css: basta togliere le variabili.
  if (!choice || choice.theme === DEFAULT_THEME) {
    VARS.forEach((name) => style.removeProperty(name))
    return
  }
  const colors = colorsOf(choice)
  const photo = choice.theme === CUSTOM_THEME ? undefined : presetOf(choice.theme)?.photo
  const lightText = isLight(colors.ink)
  style.setProperty('--bg', colors.bg1)
  style.setProperty('--bg-image', photo ? `url('${photo}')` : `linear-gradient(135deg, ${colors.bg1}, ${colors.bg2})`)
  style.setProperty('--bg-opacity', photo ? '0.7' : '1')
  style.setProperty('--ink', colors.ink)
  style.setProperty('--ink-dark', colors.contrast)
  // Nell'esempio il giorno della settimana è scuro su uno sfondo acceso; qui lo sfondo può
  // essere qualsiasi, quindi si usa il colore del testo, attenuato, che si legge sempre.
  style.setProperty('--weekday', `color-mix(in srgb, ${colors.ink} 60%, transparent)`)
  style.setProperty('--glass', triplet(colors.glass))
  style.setProperty('--shade', triplet(colors.contrast))
  style.setProperty('--indicator', colors.indicator)
  // Il colore degli errori deve leggersi sia con il testo chiaro sia con quello scuro.
  style.setProperty('--danger', lightText ? '#ffd9d6' : '#a11616')
  style.setProperty('color-scheme', lightText ? 'dark' : 'light')
}

/** All'avvio: rimette subito il tema ricordato dal browser, prima di sentire il server. */
export function restoreTheme(): void {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (raw) applyTheme(parseTheme(JSON.parse(raw)))
  } catch {
    // Copia rovinata: resta il tema predefinito.
  }
}

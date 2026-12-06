// Client dell'API: tiene la sessione (utente e token) e la rinnova da solo.
// Senza sessione non si entra: si accede, ci si registra o si procede come ospite.
// Indirizzo dell'API: in sviluppo il proxy di Vite, in produzione lo stesso dominio.
const BASE = import.meta.env.VITE_API_URL ?? '/api/v1'
const STORAGE_KEY = 'quanteieri.session'

export type User = { id: string; email: string | null; isAnonymous: boolean }
type Tokens = { accessToken: string; refreshToken: string }
type Session = Tokens & { user: User }
type Issue = { path: string; message: string }

/** Errore restituito dall'API: `code` è il campo `error` della risposta. */
export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly issues: Issue[]

  constructor(status: number, code: string, issues: Issue[] = []) {
    super(`API ${status}: ${code}`)
    this.status = status
    this.code = code
    this.issues = issues
  }
}

// --- Sessione salvata nel browser ---

function load(): Session | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Session) : null
  } catch {
    return null
  }
}

let session: Session | null = load()
const listeners = new Set<() => void>()

function setSession(next: Session | null, persist = true) {
  session = next
  if (persist) {
    if (next) localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    else localStorage.removeItem(STORAGE_KEY)
  }
  listeners.forEach((fn) => fn())
}

// Un'altra scheda ha fatto login, logout o rinnovato i token: questa la segue.
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) setSession(load(), false)
})

export function subscribe(fn: () => void): () => void {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getUser(): User | null {
  return session?.user ?? null
}

// --- Chiamate ---

type Options = { method?: string; body?: unknown }

function send(path: string, { method = 'GET', body }: Options, accessToken?: string): Promise<Response> {
  const headers: Record<string, string> = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  return fetch(`${BASE}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
}

async function read<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.error ?? 'unknown_error', data?.issues)
  return data as T
}

let starting: Promise<Session> | null = null

/** "Procedi come ospite": crea un utente anonimo, se non c'è già una sessione. */
export function continueAsGuest(): Promise<Session> {
  if (session) return Promise.resolve(session)
  starting ??= send('/auth/anonymous', { method: 'POST', body: { device: 'web' } })
    .then((res) => read<Session>(res))
    .then((created) => {
      setSession(created)
      return created
    })
    .finally(() => {
      starting = null
    })
  return starting
}

let refreshing: Promise<Session | null> | null = null

/** Rinnova i token. Restituisce null se la sessione non è più valida. */
function refresh(): Promise<Session | null> {
  refreshing ??= (async () => {
    const current = session
    if (!current) return null
    // Se un'altra scheda ha già rinnovato, il vecchio token non vale più: uso il suo.
    const stored = load()
    if (stored && stored.refreshToken !== current.refreshToken) {
      setSession(stored, false)
      return stored
    }
    const res = await send('/auth/refresh', { method: 'POST', body: { refreshToken: current.refreshToken } })
    if (res.status === 401) {
      setSession(null)
      return null
    }
    const tokens = await read<Tokens>(res)
    const next = { ...current, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
    setSession(next)
    return next
  })().finally(() => {
    refreshing = null
  })
  return refreshing
}

/** Chiamata a una rotta protetta. Se il token di accesso è scaduto lo rinnova e riprova una volta. */
export async function api<T>(path: string, options: Options = {}): Promise<T> {
  let current = session
  if (!current) throw new ApiError(401, 'session_expired')
  let res = await send(path, options, current.accessToken)
  if (res.status === 401) {
    const renewed = await refresh()
    if (!renewed) throw new ApiError(401, 'session_expired')
    current = renewed
    res = await send(path, options, current.accessToken)
  }
  return read<T>(res)
}

// --- Accesso ---

export async function login(email: string, password: string): Promise<void> {
  const res = await send('/auth/login', { method: 'POST', body: { email, password, device: 'web' } })
  setSession(await read<Session>(res))
}

/**
 * Registrazione. Se l'utente attuale è anonimo, l'API lo trasforma in registrato
 * e conserva i suoi giorni: per questo serve un token di accesso non scaduto.
 */
export async function register(email: string, password: string): Promise<void> {
  let accessToken: string | undefined
  if (session?.user.isAnonymous) {
    try {
      await api('/me')
      accessToken = session?.accessToken
    } catch (err) {
      if (!(err instanceof ApiError) || err.status !== 401) throw err
    }
  }
  const res = await send('/auth/register', { method: 'POST', body: { email, password, device: 'web' } }, accessToken)
  setSession(await read<Session>(res))
}

/** Cambia l'email dell'account; serve la password attuale. */
export async function changeEmail(email: string, password: string): Promise<void> {
  const { user } = await api<{ user: User }>('/me/email', { method: 'PUT', body: { email, password } })
  if (session) setSession({ ...session, user: { ...session.user, email: user.email } })
}

/** Cambia la password. Il server chiude tutte le sessioni e ne apre una nuova per questo browser. */
export async function changePassword(currentPassword: string, newPassword: string): Promise<void> {
  const tokens = await api<Tokens>('/me/password', { method: 'PUT', body: { currentPassword, newPassword, device: 'web' } })
  if (session) setSession({ ...session, accessToken: tokens.accessToken, refreshToken: tokens.refreshToken })
}

/** Cancella l'utente e tutti i suoi dati, poi esce. */
export async function deleteAccount(): Promise<void> {
  await api('/me', { method: 'DELETE' })
  setSession(null)
}

/** Chiude la sessione, anche sul server. */
export async function logout(): Promise<void> {
  const current = session
  setSession(null)
  if (current) {
    await send('/auth/logout', { method: 'POST', body: { refreshToken: current.refreshToken } }).catch(() => {})
  }
}

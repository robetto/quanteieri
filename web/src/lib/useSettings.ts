import { useCallback, useEffect, useRef, useState } from 'react'
import { api, type User } from './api'
import { applyTheme, parseTheme } from './theme'

export type SettingsData = Record<string, unknown>

export type Settings = {
  /** Le impostazioni dell'utente; null finché non sono arrivate dal server. */
  data: SettingsData | null
  /** Vero se l'ultimo salvataggio non è riuscito. */
  failed: boolean
  /** Cambia alcune voci: l'effetto è immediato, il salvataggio parte poco dopo. */
  save: (patch: SettingsData) => void
}

/** Attesa prima di salvare: trascinando un colore arrivano molte modifiche di fila. */
const SAVE_DELAY = 500

/** Carica le impostazioni dell'utente, applica il tema e salva le modifiche. */
export function useSettings(user: User | null): Settings {
  const userId = user?.id ?? null
  const [loaded, setLoaded] = useState<{ userId: string; data: SettingsData } | null>(null)
  const [failed, setFailed] = useState(false)
  const latest = useRef<SettingsData | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    latest.current = null
    if (!userId) {
      // Nessun utente (benvenuto, dopo il logout): si torna al tema predefinito.
      applyTheme(null)
      return
    }
    let current = true
    api<{ settings: SettingsData }>('/settings').then(
      ({ settings }) => {
        if (!current) return
        latest.current = settings
        setLoaded({ userId, data: settings })
        setFailed(false)
        applyTheme(parseTheme(settings))
      },
      () => {
        // Senza risposta resta il tema ricordato dal browser.
      },
    )
    return () => {
      current = false
      window.clearTimeout(timer.current)
    }
  }, [userId])

  const save = useCallback(
    (patch: SettingsData) => {
      if (!userId || !latest.current) return
      const data = { ...latest.current, ...patch }
      latest.current = data
      setLoaded({ userId, data })
      applyTheme(parseTheme(data))
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => {
        api('/settings', { method: 'PUT', body: data }).then(
          () => setFailed(false),
          () => setFailed(true),
        )
      }, SAVE_DELAY)
    },
    [userId],
  )

  return { data: loaded && loaded.userId === userId ? loaded.data : null, failed, save }
}

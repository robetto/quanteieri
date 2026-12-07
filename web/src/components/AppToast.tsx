import { useState } from 'react'

/** Indirizzo dell'app su Google Play: finché manca, l'invito non si mostra. */
const APP_URL = (import.meta.env.VITE_APP_URL as string | undefined)?.trim()
const DISMISSED_KEY = 'quanteieri.app-toast'

/** L'app esiste solo per Android: l'invito ha senso solo su quei telefoni e tablet. */
function shouldShow(): boolean {
  if (!APP_URL || !/Android/i.test(navigator.userAgent)) return false
  try {
    return localStorage.getItem(DISMISSED_KEY) === null
  } catch {
    return true
  }
}

/** Invito a scaricare l'app, in basso, per chi apre il sito da un telefono o tablet Android. */
export default function AppToast() {
  const [shown, setShown] = useState(shouldShow)
  if (!shown) return null

  /** Chiuso una volta, non torna più su questo browser. */
  function dismiss() {
    setShown(false)
    try {
      localStorage.setItem(DISMISSED_KEY, '1')
    } catch {
      // Senza memoria del browser l'invito tornerà alla prossima visita.
    }
  }

  return (
    <div className="award-toast app-toast" role="status">
      <span className="app-toast-logo" aria-hidden="true" />
      <div className="award-text">
        <strong>C'è anche l'app!</strong>
        <span>Sul telefono te la consigliamo: è più comoda e più fluida del sito.</span>
        <a href={APP_URL} onClick={dismiss}>Scarica l'app per Android</a>
      </div>
      <button type="button" className="close" aria-label="Chiudi" onClick={dismiss}>×</button>
    </div>
  )
}

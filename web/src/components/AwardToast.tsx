import { useEffect } from 'react'
import { Link } from 'react-router'
import { dismissFresh, useAwards } from '../lib/awards'
import AwardBadge from './AwardBadge'

/** Quanto resta visibile l'annuncio, in millisecondi. */
const VISIBLE_MS = 9000

/** Annuncio in basso quando si ottiene un premio. */
export default function AwardToast() {
  const { fresh } = useAwards()

  useEffect(() => {
    if (fresh.length === 0) return
    const timer = window.setTimeout(dismissFresh, VISIBLE_MS)
    return () => window.clearTimeout(timer)
  }, [fresh])

  if (fresh.length === 0) return null

  return (
    <div className="award-toast" role="status">
      <AwardBadge group={fresh[0]!.group} earned />
      <div className="award-text">
        <strong>{fresh.length === 1 ? 'Nuovo premio' : `${fresh.length} nuovi premi`}</strong>
        <span>{fresh.map((a) => a.title).join(', ')}</span>
        <Link to="/premi" onClick={dismissFresh}>Vedi i premi</Link>
      </div>
      <button type="button" className="close" aria-label="Chiudi" onClick={dismissFresh}>×</button>
    </div>
  )
}

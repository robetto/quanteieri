import { useEffect } from 'react'
import AwardBadge from '../components/AwardBadge'
import { dismissFresh, refreshAwards, useAwards, type Award } from '../lib/awards'

/** I premi sono raccolti per quello che contano; i premi singoli stanno insieme in "Speciali". */
const GROUPS: { title: string; groups: string[] }[] = [
  { title: 'Aperture di fila', groups: ['visitStreak'] },
  { title: 'Giorni segnati', groups: ['days'] },
  { title: 'Giorni segnati di fila', groups: ['dayStreak'] },
  { title: 'Speciali', groups: ['distinctIcons', 'maxItemsInDay', 'notes', 'registered'] },
]

const dateFormat = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })

function Card({ award }: { award: Award }) {
  const earned = award.earnedAt !== null
  return (
    <li className={earned ? 'award earned' : 'award'}>
      <AwardBadge group={award.group} earned={earned} />
      <div className="award-text">
        <strong>{award.title}</strong>
        <span className="award-description">{earned ? award.description : award.goal}</span>
        {earned ? (
          <span className="award-date">Ottenuto il {dateFormat.format(new Date(award.earnedAt!))}</span>
        ) : (
          <span className="award-progress">
            <span className="bar-track"><span className="bar" style={{ width: `${(award.progress / award.target) * 100}%` }} /></span>
            <span>{award.progress} di {award.target}</span>
          </span>
        )}
      </div>
    </li>
  )
}

export default function Awards() {
  const { awards } = useAwards()

  useEffect(() => {
    // Chi è già su questa pagina vede i premi nuovi qui: l'annuncio non serve.
    void refreshAwards().then(dismissFresh)
  }, [])

  const earned = awards?.filter((a) => a.earnedAt).length ?? 0

  return (
    <section className="awards">
      <h1>Premi</h1>
      {!awards && <p className="muted">Carico i premi…</p>}
      {awards && (
        <>
          <p className="muted">
            {earned === 0
              ? `Ci sono ${awards.length} premi da ottenere: il primo arriva segnando un giorno.`
              : `Ne hai ottenuti ${earned} su ${awards.length}.`}
          </p>
          {GROUPS.map(({ title, groups }) => (
            <div key={title}>
              <h2>{title}</h2>
              <ul className="award-list">
                {awards.filter((a) => groups.includes(a.group)).map((a) => <Card key={a.key} award={a} />)}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  )
}

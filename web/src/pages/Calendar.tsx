import { ICONS } from '../lib/icons'

export default function Calendar() {
  return (
    <section>
      <h1>Calendario</h1>
      <p className="muted">In arrivo nella fase 5. Icone disponibili:</p>
      <ul className="icon-grid">
        {ICONS.map(({ key, label, Icon }) => (
          <li key={key}>
            <Icon size={32} weight="duotone" />
            <span>{label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

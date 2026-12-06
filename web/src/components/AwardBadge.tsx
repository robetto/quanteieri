import { CalendarCheck, Flame, House, Lightning, NotePencil, SquaresFour, Stack, Trophy, type Icon } from '@phosphor-icons/react'

/** Un'icona per ogni cosa che un premio può contare (`group` dell'API). */
const ICONS: Record<string, Icon> = {
  visitStreak: Flame,
  days: CalendarCheck,
  dayStreak: Lightning,
  distinctIcons: SquaresFour,
  maxItemsInDay: Stack,
  notes: NotePencil,
  registered: House,
}

/** Il tondo con l'icona del premio: pieno se ottenuto. */
export default function AwardBadge({ group, earned }: { group: string; earned: boolean }) {
  const Icon = ICONS[group] ?? Trophy
  return (
    <span className="award-badge">
      <Icon weight={earned ? 'fill' : 'duotone'} aria-hidden="true" />
    </span>
  )
}

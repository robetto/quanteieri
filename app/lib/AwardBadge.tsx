import { CalendarCheck, Flame, House, Lightning, NotePencil, SquaresFour, Stack, Trophy, type Icon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { useTheme } from './theme';

/** Un'icona per ogni cosa che un premio può contare (`group` dell'API). */
const ICONS: Record<string, Icon> = {
  visitStreak: Flame,
  days: CalendarCheck,
  dayStreak: Lightning,
  distinctIcons: SquaresFour,
  maxItemsInDay: Stack,
  notes: NotePencil,
  registered: House,
};

/** Il tondo con l'icona del premio: pieno e chiaro se ottenuto. */
export default function AwardBadge({ group, earned }: { group: string; earned: boolean }) {
  const theme = useTheme();
  const Icon = ICONS[group] ?? Trophy;
  return (
    <View
      style={[
        styles.badge,
        earned
          ? { backgroundColor: theme.ink, borderColor: theme.ink }
          : { backgroundColor: theme.glass(0.12), borderColor: theme.glass(0.2) },
      ]}
    >
      <Icon color={earned ? theme.contrast : theme.ink} size={26} weight={earned ? 'fill' : 'duotone'} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

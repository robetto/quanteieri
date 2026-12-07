import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { api } from '../../lib/api';
import { addMonths, dayLabel, monthLabel, monthOf, shiftDays, today } from '../../lib/dates';
import { ICON_BY_KEY } from '../../lib/icons';
import { PressableScale, SPRING_SOFT } from '../../lib/motion';
import { useTheme } from '../../lib/theme';
import { Button, FONT, Panel, Screen, Txt } from '../../lib/ui';

type Stats = {
  totalDays: number;
  firstDate: string | null;
  lastDate: string | null;
  byIcon: { icon: string; count: number }[];
  byMonth: { month: string; total: number; icons: Record<string, number> }[];
  longestStreak: { length: number; from: string | null; to: string | null };
};

/** I periodi tra cui scegliere: `from` è il primo giorno contato, null per "da sempre". */
const PERIODS: { key: string; label: string; from: (now: string) => string | null }[] = [
  { key: 'sempre', label: 'Da sempre', from: () => null },
  { key: 'anno', label: "Quest'anno", from: (now) => `${now.slice(0, 4)}-01-01` },
  { key: '12mesi', label: 'Ultimi 12 mesi', from: (now) => `${addMonths(monthOf(now), -11)}-01` },
  { key: '30giorni', label: 'Ultimi 30 giorni', from: (now) => shiftDays(now, -29) },
];

const days = (n: number) => (n === 1 ? '1 giorno' : `${n} giorni`);
const times = (n: number) => (n === 1 ? '1 volta' : `${n} volte`);
const shortDay = (date: string) => dayLabel(date).split(' ').slice(1).join(' ');

/** Tutti i mesi da `from` a `to` compresi, anche quelli senza giorni segnati. */
function monthsBetween(from: string, to: string): string[] {
  const months: string[] = [];
  for (let m = from; m <= to; m = addMonths(m, 1)) months.push(m);
  return months;
}

/** Conta da zero fino a `target`: i numeri dei riquadri salgono invece di comparire. */
function useCountUp(target: number): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => {
      const t = Math.min(1, (Date.now() - start) / 600);
      setValue(Math.round(target * (1 - (1 - t) ** 3)));
      if (t === 1) clearInterval(timer);
    }, 30);
    return () => clearInterval(timer);
  }, [target]);
  return value;
}

/** Un riquadro con un numero: se `count` c'è, il valore sale contando. */
function Tile({ label, value, count, detail, order }: {
  label: string;
  value: (n: number) => string;
  count: number;
  detail?: string;
  order: number;
}) {
  const theme = useTheme();
  const n = useCountUp(count);
  return (
    <Animated.View
      entering={FadeInDown.delay(order * 70).springify().damping(18).stiffness(180)}
      style={[styles.tile, { backgroundColor: theme.glass(0.1), borderColor: theme.glass(0.15) }]}
    >
      <Txt variant="small">{label}</Txt>
      <Txt style={styles.tileValue} numberOfLines={1} adjustsFontSizeToFit>{value(n)}</Txt>
      {detail && <Txt variant="small">{detail}</Txt>}
    </Animated.View>
  );
}

/** Una barra (o una colonna) che cresce da zero fino alla sua misura. */
function Grow({ ratio, order, vertical }: { ratio: number; order: number; vertical?: boolean }) {
  const theme = useTheme();
  const size = useSharedValue(0);
  useEffect(() => {
    size.value = withDelay(120 + order * 35, withSpring(ratio, SPRING_SOFT));
  }, [ratio, order, size]);
  const style = useAnimatedStyle(() => {
    const percent = `${Math.max(0, size.value) * 100}%` as const;
    return vertical ? { height: percent } : { width: percent };
  });
  return <Animated.View style={[vertical ? styles.col : styles.bar, { backgroundColor: theme.ink }, style]} />;
}

/** Barre orizzontali: quante volte è stata usata ogni icona, dalla più usata. */
function IconChart({ rows }: { rows: Stats['byIcon'] }) {
  const theme = useTheme();
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <View style={styles.iconChart}>
      {rows.map(({ icon, count }, i) => {
        const known = ICON_BY_KEY[icon];
        return (
          <View key={icon} style={styles.iconRow} accessible accessibilityLabel={`${known?.label ?? icon}: ${times(count)}`}>
            {known ? <known.Icon color={theme.ink} size={22} weight="duotone" /> : <View style={styles.iconGap} />}
            <Txt variant="small" style={styles.iconName} numberOfLines={1}>{known?.label ?? icon}</Txt>
            <View style={[styles.track, { backgroundColor: theme.glass(0.12) }]}>
              <Grow ratio={count / max} order={i} />
            </View>
            <Txt variant="small" style={[styles.iconCount, { color: theme.ink }]}>{times(count)}</Txt>
          </View>
        );
      })}
    </View>
  );
}

/** Colonne: quanti giorni segnati in ogni mese del periodo. Toccando una colonna si legge il mese. */
function MonthChart({ months, totals }: { months: string[]; totals: Map<string, number> }) {
  const theme = useTheme();
  const [picked, setPicked] = useState<string | null>(null);
  const max = Math.max(1, ...months.map((m) => totals.get(m) ?? 0));
  // Con pochi mesi c'è posto per il numero sopra ogni colonna e il nome sotto.
  const roomy = months.length <= 12;
  const shown = picked && months.includes(picked) ? picked : months[months.length - 1]!;
  return (
    <View>
      <Txt variant="small" style={{ color: theme.ink }}>{monthLabel(shown)}: {days(totals.get(shown) ?? 0)}</Txt>
      <View style={[styles.monthChart, { borderBottomColor: theme.glass(0.3) }]}>
        {months.map((month, i) => {
          const total = totals.get(month) ?? 0;
          return (
            <PressableScale
              key={month}
              outerStyle={styles.monthSlot}
              style={[styles.monthCol, month === shown && { backgroundColor: theme.glass(0.14) }]}
              scaleTo={1}
              feedback="tick"
              onPress={() => setPicked(month)}
              accessibilityRole="button"
              accessibilityLabel={`${monthLabel(month)}: ${days(total)}`}
            >
              {roomy && <Txt style={styles.monthValue}>{total > 0 ? total : ''}</Txt>}
              {/* Con i numeri sopra, la colonna più alta lascia loro un po' di posto. */}
              <Grow ratio={(total / max) * (roomy ? 0.88 : 1)} order={Math.min(i, 12)} vertical />
            </PressableScale>
          );
        })}
      </View>
      <View style={styles.monthNames}>
        {months.map((month) => {
          const [name, year] = monthLabel(month).split(' ') as [string, string];
          return (
            <View key={month} style={styles.monthSlot}>
              <Txt style={styles.monthName} numberOfLines={1}>
                {roomy ? name.slice(0, 3) : month.endsWith('-01') ? year : ''}
              </Txt>
            </View>
          );
        })}
      </View>
    </View>
  );
}

export default function StatsScreen() {
  const now = today();
  const [period, setPeriod] = useState(PERIODS[0]!);
  const [loaded, setLoaded] = useState<{ key: string; stats: Stats } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const from = period.from(now);

  // Ogni volta che si torna su questa scheda i numeri si ricaricano: nel frattempo
  // si può aver segnato un giorno nel calendario.
  useFocusEffect(useCallback(() => setAttempt((n) => n + 1), []));

  useEffect(() => {
    let current = true;
    api<Stats>(from ? `/stats?from=${from}&to=${now}` : '/stats').then(
      (stats) => {
        if (!current) return;
        setLoaded({ key: period.key, stats });
        setFailed(null);
      },
      () => {
        if (current) setFailed(period.key);
      },
    );
    return () => {
      current = false;
    };
  }, [period, from, now, attempt]);

  const stats = loaded?.key === period.key ? loaded.stats : null;
  const used = stats?.byIcon.filter((r) => r.count > 0) ?? [];
  const totalIcons = used.reduce((sum, r) => sum + r.count, 0);
  const top = used[0] ? ICON_BY_KEY[used[0].icon] : undefined;
  const streak = stats?.longestStreak;
  // "Da sempre" parte dal primo giorno segnato; gli altri periodi dal loro inizio.
  const firstMonth = from ? monthOf(from) : stats?.firstDate ? monthOf(stats.firstDate) : monthOf(now);
  const months = monthsBetween(firstMonth, monthOf(now));

  return (
    <Screen title="Statistiche" scroll>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.periodsScroll} contentContainerStyle={styles.periods}>
        {PERIODS.map((p) => (
          <Button
            key={p.key}
            label={p.label}
            variant={p.key === period.key ? 'primary' : 'default'}
            onPress={() => setPeriod(p)}
            small
            selected={p.key === period.key}
          />
        ))}
      </ScrollView>

      {failed === period.key && !stats && (
        <Panel>
          <Txt variant="error" accessibilityRole="alert">Impossibile caricare le statistiche.</Txt>
          <Button label="Riprova" onPress={() => setAttempt((n) => n + 1)} />
        </Panel>
      )}
      {!stats && failed !== period.key && (
        <Animated.View entering={FadeIn.delay(300)}>
          <Txt variant="soft">Carico le statistiche…</Txt>
        </Animated.View>
      )}

      {stats && stats.totalDays === 0 && (
        <Panel key={period.key}>
          <Txt variant="soft">
            {from ? 'In questo periodo non hai segnato nessun giorno.' : 'Non hai ancora segnato nessun giorno.'}
          </Txt>
          <Button label="Vai al calendario" onPress={() => router.navigate('/')} />
        </Panel>
      )}

      {stats && stats.totalDays > 0 && (
        // Cambiando periodo tutto il contenuto rientra da capo, con le sue animazioni.
        <View key={period.key} style={styles.content}>
          <View style={styles.tiles}>
            <Tile
              order={0}
              label="Giorni segnati"
              count={stats.totalDays}
              value={String}
              detail={stats.firstDate ? `dal ${shortDay(stats.firstDate)}` : undefined}
            />
            <Tile order={1} label="Icone messe" count={totalIcons} value={String} detail={`${used.length} diverse`} />
            <Tile
              order={2}
              label="Serie più lunga"
              count={streak!.length}
              value={days}
              detail={
                streak!.from && streak!.to && streak!.length > 1
                  ? `dal ${shortDay(streak!.from)} al ${shortDay(streak!.to)}`
                  : streak!.from
                    ? shortDay(streak!.from)
                    : undefined
              }
            />
            <Tile
              order={3}
              label="Icona più usata"
              count={used[0]!.count}
              value={() => top?.label ?? used[0]!.icon}
              detail={times(used[0]!.count)}
            />
          </View>

          <Panel order={3} style={styles.chartPanel}>
            <Txt variant="heading" accessibilityRole="header">Quante volte per icona</Txt>
            <IconChart rows={used} />
          </Panel>

          {months.length > 1 && (
            <Panel order={4} style={styles.chartPanel}>
              <Txt variant="heading" accessibilityRole="header">Giorni segnati per mese</Txt>
              <MonthChart months={months} totals={new Map(stats.byMonth.map((m) => [m.month, m.total]))} />
            </Panel>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  periodsScroll: { flexGrow: 0, marginHorizontal: -16 },
  periods: { gap: 8, paddingHorizontal: 16 },
  content: { gap: 16 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tile: { flexBasis: '47%', flexGrow: 1, gap: 4, padding: 12, borderRadius: 16, borderWidth: 1 },
  tileValue: { fontFamily: FONT.medium, fontSize: 24, lineHeight: 30 },
  chartPanel: { padding: 16 },
  iconChart: { gap: 10 },
  iconRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconGap: { width: 22 },
  iconName: { width: 98 },
  iconCount: { width: 58, textAlign: 'right', fontVariant: ['tabular-nums'] },
  track: { flex: 1, height: 12, borderRadius: 4, overflow: 'hidden' },
  bar: { height: '100%', minWidth: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  monthChart: { flexDirection: 'row', alignItems: 'stretch', gap: 2, height: 160, marginTop: 10, borderBottomWidth: 1 },
  monthSlot: { flex: 1, minWidth: 0 },
  monthCol: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  monthValue: { fontSize: 11, lineHeight: 14, marginBottom: 3, fontVariant: ['tabular-nums'] },
  col: { width: '100%', maxWidth: 30, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  monthNames: { flexDirection: 'row', gap: 2, marginTop: 5 },
  monthName: { fontSize: 10, lineHeight: 13, textAlign: 'center' },
});

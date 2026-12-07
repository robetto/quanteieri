import { CaretLeft, CaretRight } from 'phosphor-react-native';
import { memo, useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  FadeIn, FadeInDown, FadeOut, ZoomIn, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../lib/api';
import { refreshAwards } from '../../lib/awards';
import DayEditor, { type Rect } from '../../lib/DayEditor';
import { Overlay } from '../../lib/overlay';
import {
  GRID_WEEKS, WEEKDAYS, addMonths, isEditable, monthGrid, monthLabel, monthLimits, monthOf, monthRange, today, type Cell,
} from '../../lib/dates';
import { ICON_BY_KEY, type Entry } from '../../lib/icons';
import { PressableScale, SPRING, SPRING_SOFT, haptic } from '../../lib/motion';
import { useTheme, type Theme } from '../../lib/theme';
import { Button, FONT, RoundButton, Screen, Txt } from '../../lib/ui';

type Entries = Record<string, Entry>;
/** Giorno ingrandito: quale, e dove sta la sua casella sullo schermo. */
type Opened = { date: string; from: Rect };

const PAD = 8;
const GAP = 4;
const WEEKDAY_ROW = 20;
/** Spazio preso dal numero del giorno in cima alla casella. */
const HEAD = 19;
/** Di quanto bisogna trascinare per cambiare mese. */
const SWIPE = 56;

/** Misure delle caselle per questo spazio: strette e alte, per riempire lo schermo. */
function measure(width: number, height: number) {
  // Tolti il bordo del pannello e mezzo pixel di margine: altrimenti la settima casella va a capo.
  const cellW = Math.floor(((width - 2 * PAD - 2 - 6 * GAP) / 7) * 2) / 2;
  const cellH = Math.max(cellW, Math.min(2.3 * cellW, (height - 2 * PAD - WEEKDAY_ROW - GRID_WEEKS * GAP) / GRID_WEEKS));
  // Le icone hanno tutte la stessa misura, calcolata perché ce ne stiano otto: 2 per riga su 4 righe.
  // In larghezza: via il bordo della casella (2), i margini (10) e lo spazio tra le due icone (2).
  const icon = Math.max(8, Math.floor(Math.min((cellW - 2 - 10 - 2) / 2, (cellH - 2 - HEAD - 10 - 3 * 2) / 4)));
  return { cellW, cellH, icon };
}

export default function Calendar() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const now = today();
  const { min, max } = monthLimits(now);
  const [month, setMonth] = useState(monthOf(now));
  const cells = monthGrid(month);

  // Voci del mese mostrato: `loaded` dice a quale mese appartengono.
  const [loaded, setLoaded] = useState<{ month: string; entries: Entries } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    let current = true;
    const { from, to } = monthRange(month);
    api<{ entries: Entry[] }>(`/entries?from=${from}&to=${to}`).then(
      ({ entries }) => {
        if (!current) return;
        setLoaded({ month, entries: Object.fromEntries(entries.map((e) => [e.date, e])) });
        setFailed(null);
      },
      () => {
        if (current) setFailed(month);
      },
    );
    return () => {
      current = false;
    };
  }, [month, attempt]);

  const entries = loaded?.month === month ? loaded.entries : null;
  const error = failed === month && !entries;

  // --- Cambio di mese: il mese esce da un lato e il nuovo entra dall'altro ---

  /** Spostamento orizzontale del mese, in pixel: segue il dito, poi scivola via. */
  const offset = useSharedValue(0);
  /** Da che lato deve entrare il mese appena scelto (1: da destra, -1: da sinistra). */
  const entering = useRef(0);
  const width = size?.width ?? 0;

  function commit(to: string, direction: number) {
    entering.current = direction;
    setMonth(to);
  }

  /** Passa al mese `to`, facendo uscire quello attuale verso sinistra (1) o destra (-1). */
  function go(to: string, direction: number) {
    if (to === month || to < min || to > max) {
      offset.value = withSpring(0, SPRING);
      return;
    }
    haptic.tick();
    offset.value = withTiming(-direction * width, { duration: 150 }, (finished) => {
      if (finished) runOnJS(commit)(to, direction);
    });
  }

  // Il mese nuovo è già disegnato: parte dal lato opposto e scivola al centro.
  useEffect(() => {
    if (!entering.current) return;
    offset.value = entering.current * width * 0.6;
    offset.value = withSpring(0, SPRING_SOFT);
    entering.current = 0;
  }, [month, offset, width]);

  const swipe = Gesture.Pan()
    .activeOffsetX([-14, 14])
    .failOffsetY([-14, 14])
    .onUpdate((e) => {
      offset.value = e.translationX;
    })
    .onEnd((e) => {
      const direction = e.translationX < -SWIPE || e.velocityX < -700 ? 1 : e.translationX > SWIPE || e.velocityX > 700 ? -1 : 0;
      if (direction) runOnJS(step)(direction);
      else offset.value = withSpring(0, SPRING);
    });

  function step(direction: number) {
    go(addMonths(month, direction), direction);
  }

  const slide = useAnimatedStyle(() => ({
    transform: [{ translateX: offset.value }],
    opacity: width ? interpolate(Math.abs(offset.value), [0, width], [1, 0], 'clamp') : 1,
  }));

  // --- Giorno ingrandito: mentre è aperto il mese si allontana ---

  const away = useSharedValue(0);
  useEffect(() => {
    away.value = withSpring(opened ? 1 : 0, SPRING_SOFT);
  }, [opened, away]);
  const depth = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - away.value * 0.06 }],
    opacity: 1 - away.value * 0.5,
  }));

  /** Aggiorna (o toglie, con null) la voce di un giorno dopo il salvataggio. */
  function update(date: string, entry: Entry | null) {
    // Un giorno salvato può far scattare un premio.
    if (entry) void refreshAwards();
    setLoaded((prev) => {
      if (!prev || prev.month !== monthOf(date)) return prev;
      const next = { ...prev.entries };
      if (entry) next[date] = entry;
      else delete next[date];
      return { month: prev.month, entries: next };
    });
  }

  const layout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    if (!size || Math.abs(size.width - w) > 1 || Math.abs(size.height - h) > 1) setSize({ width: w, height: h });
  };
  const sizes = size && measure(size.width, size.height);

  return (
    <Screen>
      <Animated.View style={[styles.flex, depth]}>
        <View style={styles.head}>
          <Animated.View key={month} entering={FadeInDown.duration(220)} style={styles.flex}>
            <Txt variant="title" accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit>{monthLabel(month)}</Txt>
          </Animated.View>
          {month !== monthOf(now) && (
            <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
              <Button label="Oggi" variant="ghost" onPress={() => go(monthOf(now), month < monthOf(now) ? 1 : -1)} />
            </Animated.View>
          )}
          <RoundButton label="Mese precedente" disabled={month <= min} onPress={() => step(-1)}>
            <CaretLeft color={theme.ink} size={18} weight="bold" />
          </RoundButton>
          <RoundButton label="Mese successivo" disabled={month >= max} onPress={() => step(1)}>
            <CaretRight color={theme.ink} size={18} weight="bold" />
          </RoundButton>
        </View>

        {error && (
          <Animated.View entering={FadeIn} style={styles.error}>
            <Txt variant="error" accessibilityRole="alert">Impossibile caricare il mese.</Txt>
            <Button label="Riprova" onPress={() => setAttempt((n) => n + 1)} />
          </Animated.View>
        )}

        {/* Lo spazio che resta è del mese: le caselle si misurano su di lui. */}
        <View style={styles.flex} onLayout={layout}>
          {sizes && (
            <GestureDetector gesture={swipe}>
              <Animated.View
                style={[styles.panel, { backgroundColor: theme.glass(0.15), borderColor: theme.glass(0.15) }, slide]}
              >
                <View style={styles.weekdays}>
                  {WEEKDAYS.map((w) => (
                    <Txt key={w} variant="small" center style={[styles.weekday, { width: sizes.cellW }]}>{w}</Txt>
                  ))}
                </View>
                <View style={styles.grid}>
                  {cells.map((cell) => (
                    <DayCell
                      key={cell.date}
                      cell={cell}
                      entry={cell.inMonth ? entries?.[cell.date] : undefined}
                      editable={cell.inMonth && !!entries && isEditable(cell.date, now)}
                      future={cell.inMonth && !isEditable(cell.date, now)}
                      isToday={cell.date === now}
                      hidden={cell.date === opened?.date}
                      width={sizes.cellW}
                      height={sizes.cellH}
                      icon={sizes.icon}
                      theme={theme}
                      onOpen={(from) => setOpened({ date: cell.date, from })}
                    />
                  ))}
                </View>
              </Animated.View>
            </GestureDetector>
          )}
        </View>
      </Animated.View>

      {opened && (
        <Overlay>
        <DayEditor
          key={opened.date}
          date={opened.date}
          from={opened.from}
          entry={entries?.[opened.date] ?? null}
          insets={insets}
          onSaved={(entry) => update(opened.date, entry)}
          onClosed={() => setOpened(null)}
        />
        </Overlay>
      )}
    </Screen>
  );
}

type DayCellProps = {
  cell: Cell;
  entry: Entry | undefined;
  /** Si può aprire: oggi e i giorni passati del mese mostrato. */
  editable: boolean;
  future: boolean;
  isToday: boolean;
  /** La casella è diventata la scheda ingrandita: qui resta il vuoto. */
  hidden: boolean;
  width: number;
  height: number;
  icon: number;
  theme: Theme;
  onOpen: (from: Rect) => void;
};

/** Una casella del mese: numero, icone del giorno, puntino se c'è una nota. */
const DayCell = memo(function DayCell({ cell, entry, editable, future, isToday, hidden, width, height, icon, theme, onOpen }: DayCellProps) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const day = Number(cell.date.slice(8));
  const icons = (entry?.items ?? []).flatMap((item) => ICON_BY_KEY[item.icon] ?? []);
  const hasNote = entry?.items.some((item) => item.note) ?? false;
  // Tre livelli: passati pieni, futuri sbiaditi, giorni degli altri mesi quasi spenti.
  const opacity = hidden ? 0 : !cell.inMonth ? 0.25 : future ? 0.4 : 1;

  return (
    <PressableScale
      outerStyle={{ width, height, opacity }}
      style={[styles.cell, { height, backgroundColor: theme.glass(0.1), borderColor: theme.glass(isToday ? 0.45 : 0.12) }]}
      scaleTo={0.9}
      disabled={!editable}
      onPress={() => ref.current?.measureInWindow((x, y, w, h) => onOpen({ x, y, width: w, height: h }))}
      accessibilityRole="button"
      accessibilityLabel={`${day}${icons.map((i) => `, ${i.label}`).join('')}`}
      accessibilityState={{ disabled: !editable }}
    >
      <View ref={ref} collapsable={false} style={StyleSheet.absoluteFill} />
      <Txt style={[styles.day, isToday && styles.today]} center>{day}</Txt>
      {hasNote && <View style={[styles.dot, { backgroundColor: theme.ink }]} />}
      <View style={styles.icons}>
        {icons.map(({ Icon }, i) => (
          <Animated.View key={`${i}-${entry!.items[i]?.icon}`} entering={ZoomIn.delay(i * 25).springify().damping(12).stiffness(220)}>
            <Icon color={theme.ink} size={icon} weight="duotone" />
          </Animated.View>
        ))}
      </View>
      {isToday && <View style={[styles.bar, { backgroundColor: theme.indicator }]} />}
    </PressableScale>
  );
});

const styles = StyleSheet.create({
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginBottom: 12 },
  error: { gap: 10, marginBottom: 12, alignItems: 'flex-start' },
  panel: { padding: PAD, borderRadius: 16, borderWidth: 1, alignSelf: 'stretch' },
  weekdays: { flexDirection: 'row', gap: GAP, height: WEEKDAY_ROW },
  weekday: { fontFamily: FONT.medium, fontSize: 11 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  cell: { borderRadius: 8, borderWidth: 1, overflow: 'hidden' },
  day: { fontFamily: FONT.regular, fontSize: 12, lineHeight: 15, marginTop: 3 },
  today: { fontFamily: FONT.bold },
  dot: { position: 'absolute', right: 5, top: 5, width: 4, height: 4, borderRadius: 2 },
  icons: { flexDirection: 'row', flexWrap: 'wrap', gap: 2, paddingHorizontal: 5, paddingTop: 1 },
  bar: { position: 'absolute', left: 6, right: 6, bottom: 3, height: 3, borderRadius: 3 },
});

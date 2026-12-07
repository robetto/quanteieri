import { BlurView } from 'expo-blur';
import { X } from 'phosphor-react-native';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, ScrollView, StyleSheet, TextInput, View, useWindowDimensions } from 'react-native';
import Animated, {
  FadeIn, FadeInDown, FadeOut, LinearTransition, ZoomIn, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming,
} from 'react-native-reanimated';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { ApiError, api } from './api';
import { dayLabel, weekdayOf } from './dates';
import { ICONS, ICON_BY_KEY, MAX_ITEMS_PER_DAY, type Entry } from './icons';
import { PressableScale, SPRING, SPRING_SOFT, haptic } from './motion';
import { blurTarget } from './overlay';
import { useTheme } from './theme';
import { Button, FONT, RoundButton, Txt } from './ui';

const NOTE_MAX = 500;
/** Altezza che serve alla scheda: icone da aggiungere, 8 righe, bottone. */
const CARD_HEIGHT = 600;
const MARGIN = 12;
/** Prima di Android 12 la sfocatura costa troppo: lì la scheda resta scura e piena. */
const CAN_BLUR = Platform.OS !== 'android' || Number(Platform.Version) >= 31;

/** Un rettangolo sullo schermo: dove sta la casella del giorno prima dello zoom. */
export type Rect = { x: number; y: number; width: number; height: number };

/** Una riga in modifica: `id` serve solo a React per distinguere due righe con la stessa icona. */
type Row = { id: number; icon: string; note: string };

type Props = {
  date: string;
  /** La casella da cui parte (e in cui torna) la scheda. */
  from: Rect;
  entry: Entry | null;
  insets: EdgeInsets;
  /** Chiamata dopo un salvataggio (voce nuova) o una cancellazione (null). */
  onSaved: (entry: Entry | null) => void;
  /** Chiamata quando la scheda è tornata nella casella. */
  onClosed: () => void;
};

/**
 * Il giorno ingrandito: la casella del calendario cresce fino a diventare una scheda con le
 * icone da aggiungere e, sotto, le righe del giorno, ognuna con la sua nota facoltativa.
 */
export default function DayEditor({ date, from, entry, insets, onSaved, onClosed }: Props) {
  const theme = useTheme();
  const window = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [rows, setRows] = useState<Row[]>(() =>
    (entry?.items ?? []).map((item, id) => ({ id, icon: item.icon, note: item.note ?? '' })),
  );
  const [nextId, setNextId] = useState(rows.length);
  const [focusId, setFocusId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const full = rows.length >= MAX_ITEMS_PER_DAY;

  // Dove arriva la scheda: larga quasi tutto lo schermo, in alto, così la tastiera sta sotto.
  const top = insets.top + MARGIN;
  const room = window.height - top - insets.bottom - MARGIN;
  const target = { x: MARGIN, y: top, width: window.width - 2 * MARGIN, height: Math.min(CARD_HEIGHT, room) };

  /** 0: la scheda è la casella del calendario; 1: è aperta. */
  const open = useSharedValue(0);
  /** Spazio preso dalla tastiera, che accorcia la scheda. */
  const keyboard = useSharedValue(0);

  useEffect(() => {
    open.value = withSpring(1, SPRING_SOFT);
    const show = Keyboard.addListener('keyboardDidShow', (e) => {
      keyboard.value = withTiming(e.endCoordinates.height, { duration: 180 });
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      keyboard.value = withTiming(0, { duration: 180 });
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, [open, keyboard]);

  function close() {
    Keyboard.dismiss();
    open.value = withTiming(0, { duration: 240 }, (finished) => {
      if (finished) runOnJS(onClosed)();
    });
  }

  // Il tasto "indietro" di Android chiude la scheda invece di uscire dall'app.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    return () => sub.remove();
  });

  const backdrop = useAnimatedStyle(() => ({ opacity: open.value }));
  const card = useAnimatedStyle(() => {
    // Con la tastiera aperta la scheda finisce sopra di lei.
    const height = Math.min(target.height, window.height - target.y - keyboard.value - MARGIN);
    return {
      left: interpolate(open.value, [0, 1], [from.x, target.x]),
      top: interpolate(open.value, [0, 1], [from.y, target.y]),
      width: interpolate(open.value, [0, 1], [from.width, target.width]),
      height: interpolate(open.value, [0, 1], [from.height, height]),
      borderRadius: interpolate(open.value, [0, 1], [8, 28]),
    };
  });
  // Il contenuto compare quando la scheda è quasi arrivata, e sparisce per primo.
  const content = useAnimatedStyle(() => ({ opacity: interpolate(open.value, [0.55, 1], [0, 1], 'clamp') }));

  /** Aggiunge in fondo una riga con questa icona e porta il cursore sulla sua nota. */
  function add(icon: string) {
    if (full) return;
    setRows([...rows, { id: nextId, icon, note: '' }]);
    setFocusId(nextId);
    setNextId(nextId + 1);
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 80);
  }

  function setNote(id: number, note: string) {
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, note } : row)));
  }

  function remove(id: number) {
    setRows((prev) => prev.filter((row) => row.id !== id));
  }

  /** Salva le righe; se sono state tolte tutte, il giorno torna vuoto. */
  async function save() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (rows.length === 0) {
        await api(`/entries/${date}`, { method: 'DELETE' });
        onSaved(null);
      } else {
        const items = rows.map(({ icon, note }) => ({ icon, note }));
        const res = await api<{ entry: Entry }>(`/entries/${date}`, { method: 'PUT', body: { items } });
        onSaved(res.entry);
      }
      haptic.success();
      close();
    } catch (err) {
      haptic.error();
      setError(
        err instanceof ApiError && err.code === 'date_not_editable'
          ? 'Questo giorno non si può modificare.'
          : 'Salvataggio non riuscito. Riprova.',
      );
      setBusy(false);
    }
  }

  return (
    <>
      {/* Tocco fuori dalla scheda: si torna al mese. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Chiudi" accessibilityRole="button">
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]} />
      </Pressable>

      <Animated.View
        style={[styles.card, { backgroundColor: theme.shade(CAN_BLUR ? 0.35 : 0.92), borderColor: theme.glass(0.25) }, card]}
        accessibilityViewIsModal
      >
        {/* Il vetro: dietro la scheda il calendario si vede sfocato. */}
        {CAN_BLUR && (
          <BlurView
            style={StyleSheet.absoluteFill}
            blurTarget={blurTarget}
            blurMethod="dimezisBlurViewSdk31Plus"
            intensity={70}
            tint={theme.lightText ? 'dark' : 'light'}
          />
        )}
        <Animated.View style={[styles.content, content]}>
          <View style={styles.header}>
            <View style={[styles.pill, { borderColor: theme.glass(0.2), backgroundColor: theme.glass(0.08) }]}>
              <Txt style={styles.pillDay}>{Number(date.slice(8))}</Txt>
              <Txt style={[styles.pillWeekday, { color: theme.inkSoft }]}>{weekdayOf(date).toUpperCase()}</Txt>
            </View>
            <Txt variant="heading" style={styles.title} numberOfLines={1} adjustsFontSizeToFit accessibilityRole="header">
              {dayLabel(date)}
            </Txt>
            <RoundButton label="Chiudi" onPress={close} size={36}>
              <X color={theme.ink} size={16} weight="bold" />
            </RoundButton>
          </View>

          <View style={styles.picker} accessibilityLabel="Aggiungi una riga con questa icona">
            {ICONS.map(({ key, label, Icon }) => (
              <PressableScale
                key={key}
                outerStyle={styles.pickerSlot}
                style={[styles.pickerButton, { backgroundColor: theme.glass(0.1), borderColor: theme.glass(0.15) }, full && styles.disabled]}
                scaleTo={0.8}
                feedback="tick"
                disabled={full}
                onPress={() => add(key)}
                accessibilityRole="button"
                accessibilityLabel={full ? `Massimo ${MAX_ITEMS_PER_DAY} righe` : `Aggiungi ${label}`}
                accessibilityState={{ disabled: full }}
              >
                <Icon color={theme.ink} size={26} weight="duotone" />
              </PressableScale>
            ))}
          </View>

          <ScrollView
            ref={scroll}
            style={styles.rows}
            contentContainerStyle={styles.rowsContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {rows.map((row, i) => {
              const icon = ICON_BY_KEY[row.icon];
              const name = `riga ${i + 1}, ${icon?.label ?? row.icon}`;
              return (
                <Animated.View
                  key={row.id}
                  style={styles.row}
                  entering={FadeInDown.springify().damping(SPRING.damping).stiffness(SPRING.stiffness)}
                  exiting={FadeOut.duration(140)}
                  layout={LinearTransition.springify().damping(SPRING.damping).stiffness(SPRING.stiffness)}
                >
                  {icon && (
                    <Animated.View entering={ZoomIn.springify().damping(12).stiffness(220)}>
                      <icon.Icon color={theme.ink} size={30} weight="duotone" />
                    </Animated.View>
                  )}
                  <TextInput
                    style={[styles.input, { color: theme.ink, backgroundColor: theme.glass(0.08), borderColor: theme.glass(0.25) }]}
                    value={row.note}
                    onChangeText={(note) => setNote(row.id, note)}
                    maxLength={NOTE_MAX}
                    placeholder="Nota (facoltativa)"
                    placeholderTextColor={theme.glass(0.5)}
                    selectionColor={theme.ink}
                    accessibilityLabel={`Nota della ${name}`}
                    autoFocus={row.id === focusId}
                    returnKeyType="done"
                  />
                  <RoundButton label={`Togli la ${name}`} onPress={() => remove(row.id)} size={30}>
                    <X color={theme.ink} size={13} weight="bold" />
                  </RoundButton>
                </Animated.View>
              );
            })}
            {rows.length === 0 && entry && (
              <Animated.View entering={FadeIn}>
                <Txt variant="small">Hai tolto tutte le righe: con "Salva" il giorno torna vuoto.</Txt>
              </Animated.View>
            )}
          </ScrollView>

          {error && <Txt variant="error" accessibilityRole="alert">{error}</Txt>}
          <Button label="Salva" variant="primary" onPress={save} disabled={busy || (rows.length === 0 && !entry)} />
        </Animated.View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  backdrop: { backgroundColor: 'rgba(0, 0, 0, 0.45)' },
  card: { position: 'absolute', overflow: 'hidden', borderWidth: 1 },
  content: { flex: 1, padding: 18, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pill: { flexDirection: 'row', alignItems: 'baseline', gap: 5, paddingVertical: 4, paddingHorizontal: 12, borderRadius: 100, borderWidth: 1 },
  pillDay: { fontFamily: FONT.medium, fontSize: 20 },
  pillWeekday: { fontFamily: FONT.bold, fontSize: 12 },
  title: { flex: 1, fontSize: 16 },
  picker: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -3, rowGap: 6 },
  pickerSlot: { width: '20%', paddingHorizontal: 3 },
  pickerButton: { height: 46, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  rows: { flex: 1 },
  rowsContent: { gap: 6, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  input: { flex: 1, minWidth: 0, fontFamily: FONT.regular, fontSize: 15, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
});

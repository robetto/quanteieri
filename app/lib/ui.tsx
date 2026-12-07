// I mattoni delle schermate, nello stile del sito: sfondo sfumato o con la foto,
// pannelli di vetro, carattere Rubik. I colori vengono tutti dal tema.
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { CaretLeft } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView, ScrollView, StyleSheet, Text, TextInput, View,
  type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { PressableScale } from './motion';
import { useTheme } from './theme';

/** I nomi dei caratteri caricati in app/_layout.tsx. */
export const FONT = { regular: 'Rubik_400Regular', medium: 'Rubik_500Medium', bold: 'Rubik_700Bold' } as const;

type TxtProps = TextProps & {
  /** `title`: titolo della schermata; `heading`: titolo di un pannello; `soft`: testo secondario; `small`: note. */
  variant?: 'body' | 'title' | 'heading' | 'soft' | 'small' | 'error' | 'done';
  center?: boolean;
};

/** Testo con il carattere e i colori del tema. */
export function Txt({ variant = 'body', center, style, ...rest }: TxtProps) {
  const theme = useTheme();
  const color = variant === 'error' ? theme.danger : variant === 'soft' || variant === 'small' ? theme.inkSoft : theme.ink;
  return <Text {...rest} style={[styles.text, styles[variant], { color }, center && styles.center, style]} />;
}

type ScreenProps = {
  children: ReactNode;
  /** Titolo in cima alla schermata. */
  title?: string;
  /** Mostra la freccia per tornare indietro accanto al titolo. */
  back?: boolean;
  /** Il contenuto scorre (schermate lunghe o con campi da riempire). */
  scroll?: boolean;
  /** Centra il contenuto in verticale. */
  centered?: boolean;
  /** Lati su cui rispettare le zone del telefono (tacca, barra in basso). */
  edges?: Edge[];
};

/** Una schermata intera con lo sfondo del tema. */
export function Screen({ children, title, back, scroll, centered, edges = ['top', 'left', 'right'] }: ScreenProps) {
  const theme = useTheme();
  const header = (title || back) && (
    <View style={styles.header}>
      {back && (
        <RoundButton label="Indietro" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <CaretLeft color={theme.ink} size={18} weight="bold" />
        </RoundButton>
      )}
      {title && <Txt variant="title" accessibilityRole="header">{title}</Txt>}
    </View>
  );
  const content = [styles.content, centered && styles.centered];
  return (
    <View style={[styles.flex, { backgroundColor: theme.base }]}>
      {theme.photo ? (
        <Image source={theme.photo} style={[StyleSheet.absoluteFill, styles.photo]} contentFit="cover" />
      ) : (
        <LinearGradient
          colors={[theme.colors.bg1, theme.colors.bg2]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      )}
      <SafeAreaView style={styles.flex} edges={edges}>
        {scroll ? (
          <KeyboardAvoidingView style={styles.flex} behavior="padding">
            <ScrollView contentContainerStyle={[content, styles.grow]} keyboardShouldPersistTaps="handled">
              {header}
              {children}
            </ScrollView>
          </KeyboardAvoidingView>
        ) : (
          <View style={[styles.flex, content]}>
            {header}
            {children}
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

/** Bottone tondo con dentro un'icona: indietro, chiudi, mese precedente. */
export function RoundButton({ label, onPress, disabled, children, size = 40 }: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  children: ReactNode;
  size?: number;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      style={[
        styles.round,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: theme.glass(0.15), borderColor: theme.glass(0.25) },
        disabled && styles.disabled,
      ]}
      scaleTo={0.85}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      hitSlop={8}
    >
      {children}
    </PressableScale>
  );
}

/**
 * Pannello di vetro. Compare salendo dal basso; con più pannelli nella stessa schermata
 * `order` (0, 1, 2...) li fa arrivare uno dopo l'altro. Se un pannello cambia altezza
 * (un modulo che si apre), lui e quelli sotto si spostano con una molla invece di saltare.
 */
export function Panel({ children, style, order = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; order?: number }) {
  const theme = useTheme();
  return (
    <Animated.View
      entering={FadeInDown.delay(60 + order * 70).springify().damping(18).stiffness(180)}
      layout={LinearTransition.springify().damping(20).stiffness(180)}
      style={[styles.panel, { backgroundColor: theme.glass(0.15), borderColor: theme.glass(0.15) }, style]}
    >
      {children}
    </Animated.View>
  );
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  /** `primary`: pieno, l'azione principale; `ghost`: senza bordo, l'azione meno importante. */
  variant?: 'default' | 'primary' | 'ghost' | 'danger';
  disabled?: boolean;
  /** Più basso e con il testo più piccolo: i bottoni in fila, come la scelta del periodo. */
  small?: boolean;
  /** Per i bottoni che fanno da scelta: dice ai lettori di schermo qual è quello attivo. */
  selected?: boolean;
};

export function Button({ label, onPress, variant = 'default', disabled, small, selected }: ButtonProps) {
  const theme = useTheme();
  const look =
    variant === 'primary'
      ? { backgroundColor: theme.ink, borderColor: theme.ink }
      : variant === 'ghost'
        ? { backgroundColor: 'transparent', borderColor: 'transparent' }
        : variant === 'danger'
          ? { backgroundColor: theme.shade(0.35), borderColor: theme.glass(0.25) }
          : { backgroundColor: theme.glass(0.15), borderColor: theme.glass(0.25) };
  const color = variant === 'primary' ? theme.contrast : variant === 'danger' ? theme.danger : theme.ink;
  return (
    <PressableScale
      style={[styles.button, small && styles.buttonSmall, look, disabled && styles.disabled]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, selected }}
    >
      <Text style={[styles.text, styles.buttonText, small && styles.small, { color }]}>
        {label}
      </Text>
    </PressableScale>
  );
}

/** Campo di testo con la sua etichetta. */
export function Field({ label, style, ...rest }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <View style={styles.field}>
      <Txt variant="small">{label}</Txt>
      <TextInput
        {...rest}
        accessibilityLabel={label}
        placeholderTextColor={theme.inkSoft}
        selectionColor={theme.ink}
        style={[styles.text, styles.input, { color: theme.ink, backgroundColor: theme.shade(0.3), borderColor: theme.glass(0.25) }, style]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  grow: { flexGrow: 1 },
  photo: { opacity: 0.7 },
  content: { padding: 16, gap: 16 },
  centered: { justifyContent: 'center' },
  center: { textAlign: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  round: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: FONT.regular, fontSize: 16 },
  body: {},
  title: { fontFamily: FONT.medium, fontSize: 24 },
  heading: { fontFamily: FONT.medium, fontSize: 19 },
  soft: {},
  small: { fontSize: 14 },
  error: { fontFamily: FONT.medium },
  done: { fontFamily: FONT.medium },
  panel: { padding: 24, gap: 14, borderRadius: 20, borderWidth: 1 },
  button: { paddingVertical: 12, paddingHorizontal: 18, borderRadius: 100, borderWidth: 1, alignItems: 'center' },
  buttonSmall: { paddingVertical: 8, paddingHorizontal: 16 },
  buttonText: { fontFamily: FONT.medium },
  disabled: { opacity: 0.4 },
  field: { gap: 6 },
  input: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1 },
});

// Movimento e risposta tattile, in un posto solo: così tutta l'app si muove allo stesso modo.
// Le animazioni di Reanimated rispettano da sole l'impostazione "riduci animazioni" del telefono.
import * as Haptics from 'expo-haptics';
import { useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from 'react-native-reanimated';
import { useTheme } from './theme';

/** Molla pronta, senza rimbalzi lunghi: pressioni, comparse, spostamenti. */
export const SPRING = { mass: 1, damping: 18, stiffness: 220 } as const;
/** Molla più morbida, per i movimenti grandi (lo zoom sul giorno, il cambio di mese). */
export const SPRING_SOFT = { mass: 1, damping: 20, stiffness: 150 } as const;

const quiet = (p: Promise<void>) => void p.catch(() => {});

/** Vibrazioni brevi. Dove il telefono non le ha non succede niente. */
export const haptic = {
  /** Tocco su un bottone. */
  tap: () => quiet(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  /** Scelta tra più cose: un'icona, un mese. */
  tick: () => quiet(Haptics.selectionAsync()),
  /** Azione riuscita: giorno salvato. */
  success: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** Azione non riuscita. */
  error: () => quiet(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
};

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children: ReactNode;
  /** Stile della parte che si vede (e che si rimpicciolisce). */
  style?: StyleProp<ViewStyle>;
  /** Stile del contenitore che riceve il tocco: serve per le misure (flex, larghezza). */
  outerStyle?: StyleProp<ViewStyle>;
  /** Quanto si rimpicciolisce mentre è premuto. */
  scaleTo?: number;
  /** Vibrazione al tocco; `false` per nessuna. */
  feedback?: 'tap' | 'tick' | false;
};

/** Qualsiasi cosa si possa toccare: si rimpicciolisce sotto il dito e torna su con una molla. */
export function PressableScale({ children, style, outerStyle, scaleTo = 0.94, feedback = 'tap', onPress, disabled, ...rest }: Props) {
  const pressed = useSharedValue(0);
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pressed.value * (1 - scaleTo) }],
    opacity: 1 - pressed.value * 0.15,
  }));
  return (
    <Pressable
      {...rest}
      style={outerStyle}
      disabled={disabled}
      onPressIn={() => {
        pressed.value = withSpring(1, SPRING);
      }}
      onPressOut={() => {
        pressed.value = withSpring(0, SPRING);
      }}
      onPress={(e) => {
        if (feedback) haptic[feedback]();
        onPress?.(e);
      }}
    >
      <Animated.View style={[style, animated]}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * Una barra (o, con `vertical`, una colonna) che cresce da zero fino a `ratio` (da 0 a 1)
 * dello spazio che ha. Con più barre `order` le fa partire una dopo l'altra.
 */
export function Grow({ ratio, order = 0, vertical }: { ratio: number; order?: number; vertical?: boolean }) {
  const theme = useTheme();
  const size = useSharedValue(0);
  useEffect(() => {
    size.value = withDelay(120 + order * 35, withSpring(ratio, SPRING_SOFT));
  }, [ratio, order, size]);
  const style = useAnimatedStyle(() => {
    const percent = `${Math.max(0, size.value) * 100}%` as const;
    return vertical ? { height: percent } : { width: percent };
  });
  return <Animated.View style={[vertical ? grow.col : grow.bar, { backgroundColor: theme.ink }, style]} />;
}

const grow = StyleSheet.create({
  // L'estremo che dice il valore è arrotondato, quello sulla base no.
  bar: { height: '100%', minWidth: 4, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  col: { width: '100%', maxWidth: 30, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
});

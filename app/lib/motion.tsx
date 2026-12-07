// Movimento e risposta tattile, in un posto solo: così tutta l'app si muove allo stesso modo.
// Le animazioni di Reanimated rispettano da sole l'impostazione "riduci animazioni" del telefono.
import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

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

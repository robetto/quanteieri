import { router } from 'expo-router';
import { X } from 'phosphor-react-native';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown, FadeOutDown, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AwardBadge from './AwardBadge';
import { dismissFresh, useAwards } from './awards';
import { PressableScale, haptic } from './motion';
import { useTheme } from './theme';
import { FONT, RoundButton, Txt } from './ui';

/** Quanto resta visibile l'annuncio, in millisecondi. */
const VISIBLE_MS = 9000;
/** Altezza della barra delle schede: l'annuncio le sta sopra. */
const TAB_BAR = 58;

/** Annuncio in basso quando si ottiene un premio: sale, il tondo rimbalza, il telefono vibra. */
export default function AwardToast() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { fresh } = useAwards();
  const shown = fresh.length > 0;
  const pop = useSharedValue(0);

  useEffect(() => {
    if (!shown) return;
    haptic.success();
    // Il tondo arriva con un rimbalzo, poi pulsa piano finché l'annuncio resta.
    pop.value = 0;
    pop.value = withSequence(
      withDelay(180, withSpring(1, { mass: 1, damping: 7, stiffness: 180 })),
      withRepeat(withSequence(withTiming(1.08, { duration: 700 }), withTiming(1, { duration: 700 })), -1),
    );
    const timer = setTimeout(dismissFresh, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [shown, fresh, pop]);

  const badge = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }, { rotate: `${(1 - Math.min(1, pop.value)) * -40}deg` }],
  }));

  if (!shown) return null;

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(16).stiffness(170)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.wrap, { bottom: insets.bottom + TAB_BAR + 12 }]}
      pointerEvents="box-none"
    >
      <View style={[styles.toast, { backgroundColor: theme.shade(0.94), borderColor: theme.glass(0.25) }]} accessibilityRole="alert">
        <PressableScale
          outerStyle={styles.main}
          style={styles.row}
          scaleTo={0.97}
          onPress={() => {
            dismissFresh();
            router.navigate('/premi');
          }}
          accessibilityRole="button"
          accessibilityLabel={`${fresh.length === 1 ? 'Nuovo premio' : `${fresh.length} nuovi premi`}: ${fresh.map((a) => a.title).join(', ')}. Vedi i premi`}
        >
          <Animated.View style={badge}>
            <AwardBadge group={fresh[0]!.group} earned />
          </Animated.View>
          <View style={styles.text}>
            <Txt style={styles.title}>{fresh.length === 1 ? 'Nuovo premio' : `${fresh.length} nuovi premi`}</Txt>
            <Txt variant="small" numberOfLines={2}>{fresh.map((a) => a.title).join(', ')}</Txt>
            <Txt variant="small" style={styles.link}>Vedi i premi</Txt>
          </View>
        </PressableScale>
        <RoundButton label="Chiudi" onPress={dismissFresh} size={32}>
          <X color={theme.ink} size={14} weight="bold" />
        </RoundButton>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: 12, right: 12 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: 20, borderWidth: 1 },
  main: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: FONT.medium },
  link: { textDecorationLine: 'underline' },
});

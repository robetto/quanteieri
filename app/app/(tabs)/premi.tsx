import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';
import AwardBadge from '../../lib/AwardBadge';
import { dismissFresh, refreshAwards, useAwards, type Award } from '../../lib/awards';
import { shortDate } from '../../lib/dates';
import { Grow } from '../../lib/motion';
import { useTheme } from '../../lib/theme';
import { FONT, Screen, Txt } from '../../lib/ui';

/** I premi sono raccolti per quello che contano; i premi singoli stanno insieme in "Speciali". */
const GROUPS: { title: string; groups: string[] }[] = [
  { title: 'Aperture di fila', groups: ['visitStreak'] },
  { title: 'Giorni segnati', groups: ['days'] },
  { title: 'Giorni segnati di fila', groups: ['dayStreak'] },
  { title: 'Speciali', groups: ['distinctIcons', 'maxItemsInDay', 'notes', 'registered'] },
];

/** Un premio: `order` è la sua posizione nella pagina, per farli arrivare uno dopo l'altro. */
function Card({ award, order }: { award: Award; order: number }) {
  const theme = useTheme();
  const earned = award.earnedAt !== null;
  // I primi arrivano in sequenza; da un certo punto in poi insieme, per non far aspettare.
  const delay = Math.min(order, 8) * 45;
  return (
    <Animated.View
      entering={FadeInDown.delay(delay).springify().damping(18).stiffness(180)}
      style={[
        styles.card,
        { backgroundColor: theme.glass(earned ? 0.18 : 0.08), borderColor: theme.glass(earned ? 0.3 : 0.12) },
      ]}
      accessible
      accessibilityLabel={
        earned
          ? `${award.title}. ${award.description} Ottenuto il ${shortDate(award.earnedAt!)}`
          : `${award.title}. ${award.goal} ${award.progress} di ${award.target}`
      }
    >
      <Animated.View entering={ZoomIn.delay(delay + 120).springify().damping(10).stiffness(200)}>
        <AwardBadge group={award.group} earned={earned} />
      </Animated.View>
      <View style={styles.text}>
        <Txt style={styles.title}>{award.title}</Txt>
        <Txt variant="small">{earned ? award.description : award.goal}</Txt>
        {earned ? (
          <Txt variant="small" style={styles.date}>Ottenuto il {shortDate(award.earnedAt!)}</Txt>
        ) : (
          <View style={styles.progress}>
            <View style={[styles.track, { backgroundColor: theme.glass(0.12) }]}>
              <Grow ratio={Math.min(1, award.progress / award.target)} order={Math.min(order, 8)} />
            </View>
            <Txt variant="small" style={[styles.count, { color: theme.ink }]}>{award.progress} di {award.target}</Txt>
          </View>
        )}
      </View>
    </Animated.View>
  );
}

export default function AwardsScreen() {
  const { awards } = useAwards();

  // Chi è già su questa scheda vede i premi nuovi qui: l'annuncio non serve.
  useFocusEffect(
    useCallback(() => {
      void refreshAwards().then(dismissFresh);
    }, []),
  );

  const earned = awards?.filter((a) => a.earnedAt).length ?? 0;
  let order = 0;

  return (
    <Screen title="Premi" scroll>
      {!awards && (
        <Animated.View entering={FadeIn.delay(300)}>
          <Txt variant="soft">Carico i premi…</Txt>
        </Animated.View>
      )}
      {awards && (
        <>
          <Animated.View entering={FadeIn}>
            <Txt variant="soft">
              {earned === 0
                ? `Ci sono ${awards.length} premi da ottenere: il primo arriva segnando un giorno.`
                : `Ne hai ottenuti ${earned} su ${awards.length}.`}
            </Txt>
          </Animated.View>
          {GROUPS.map(({ title, groups }) => (
            <View key={title} style={styles.group}>
              <Txt variant="heading" accessibilityRole="header">{title}</Txt>
              {awards.filter((a) => groups.includes(a.group)).map((a) => <Card key={a.key} award={a} order={order++} />)}
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10, marginTop: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 14, borderRadius: 16, borderWidth: 1 },
  text: { flex: 1, gap: 3 },
  title: { fontFamily: FONT.medium },
  date: { marginTop: 2 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 4 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  count: { fontVariant: ['tabular-nums'] },
});

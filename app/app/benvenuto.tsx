import { Image } from 'expo-image';
import { router } from 'expo-router';
import * as Linking from 'expo-linking';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ApiError, PRIVACY_URL, continueAsGuest } from '../lib/api';
import { useTheme } from '../lib/theme';
import { Button, Panel, Screen, Txt } from '../lib/ui';

/** Prima schermata per chi non ha una sessione: accesso, registrazione oppure ospite. */
export default function Welcome() {
  const theme = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function guest() {
    setBusy(true);
    setError(null);
    try {
      // Con la sessione creata l'app passa da sola al calendario.
      await continueAsGuest();
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 429
          ? 'Troppi tentativi. Riprova tra un minuto.'
          : 'Impossibile raggiungere il server. Riprova.',
      );
      setBusy(false);
    }
  }

  return (
    <Screen centered edges={['top', 'bottom', 'left', 'right']}>
      <Panel>
        <Image source={require('../assets/logo.png')} style={styles.logo} tintColor={theme.ink} contentFit="contain" accessible={false} />
        <Txt variant="title" center accessibilityRole="header">Quanteieri</Txt>
        <Txt variant="soft" center>
          Per ogni giorno scegli una o più icone e, se vuoi, scrivi una nota accanto a ognuna.
        </Txt>
        <View style={styles.actions}>
          <Button label="Accedi" onPress={() => router.push('/accedi')} />
          <Button label="Crea un account" onPress={() => router.push('/registrati')} />
          <Button label="Procedi come ospite" variant="ghost" onPress={guest} disabled={busy} />
        </View>
        {error && <Txt variant="error" center accessibilityRole="alert">{error}</Txt>}
        <Txt variant="small" center>
          Come ospite il calendario resta solo su questo telefono. Puoi creare un account in seguito senza perdere i giorni segnati.
        </Txt>
        <Pressable onPress={() => void Linking.openURL(PRIVACY_URL)} accessibilityRole="link" hitSlop={8}>
          <Txt variant="small" center style={styles.link}>Privacy</Txt>
        </Pressable>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { width: 120, height: 96, alignSelf: 'center' },
  actions: { gap: 12, marginVertical: 12 },
  link: { textDecorationLine: 'underline' },
});

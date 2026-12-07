import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { useFonts } from 'expo-font';
import { BlurTargetView } from 'expo-blur';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import AwardToast from '../lib/AwardToast';
import { recordVisit, resetAwards } from '../lib/awards';
import { OverlayHost, blurTarget } from '../lib/overlay';
import { ThemeProvider, useTheme } from '../lib/theme';
import { useSession } from '../lib/useSession';

// La schermata di avvio resta finché il carattere non è pronto.
SplashScreen.preventAutoHideAsync();

function Screens() {
  const theme = useTheme();
  const userId = useSession()?.id ?? null;
  const signedIn = userId !== null;

  // Premi: a ogni utente si riparte da zero; l'apertura di oggi si segnala all'avvio
  // e ogni volta che l'app torna in primo piano (può essere passata la mezzanotte).
  useEffect(() => {
    resetAwards();
    if (!userId) return;
    void recordVisit();
    const sub = AppState.addEventListener('change', (status) => {
      if (status === 'active') void recordVisit();
    });
    return () => sub.remove();
  }, [userId]);

  return (
    <>
      <StatusBar style={theme.lightText ? 'light' : 'dark'} />
      {/* Ogni schermata disegna il suo sfondo e il suo titolo: niente barra in cima. */}
      {/* Le schermate si danno il cambio in dissolvenza; accesso e registrazione salgono dal basso. */}
      {/* Le schermate stanno in un contenitore che il giorno ingrandito può sfocare. */}
      <BlurTargetView ref={blurTarget} style={styles.flex}>
      <Stack screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: theme.base } }}>
        {/* Senza sessione (primo avvio, dopo "Esci") si vede solo il benvenuto. */}
        <Stack.Protected guard={signedIn} redirectTo="/benvenuto">
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="benvenuto" />
        </Stack.Protected>
        <Stack.Screen name="accedi" options={{ animation: 'fade_from_bottom' }} />
        <Stack.Screen name="registrati" options={{ animation: 'fade_from_bottom' }} />
      </Stack>
      </BlurTargetView>
      <OverlayHost />
      {signedIn && <AwardToast />}
    </>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Rubik_400Regular, Rubik_500Medium, Rubik_700Bold });
  const ready = loaded || error !== null;

  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  // Se il carattere non si carica l'app parte lo stesso, con quello del telefono.
  if (!ready) return null;
  return (
    <GestureHandlerRootView style={styles.flex}>
      <ThemeProvider>
        <Screens />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });

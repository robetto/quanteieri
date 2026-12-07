import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_500Medium } from '@expo-google-fonts/rubik/500Medium';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ThemeProvider, useTheme } from '../lib/theme';
import { useSession } from '../lib/useSession';

// La schermata di avvio resta finché il carattere non è pronto.
SplashScreen.preventAutoHideAsync();

function Screens() {
  const theme = useTheme();
  const signedIn = useSession() !== null;
  return (
    <>
      <StatusBar style={theme.lightText ? 'light' : 'dark'} />
      {/* Ogni schermata disegna il suo sfondo e il suo titolo: niente barra in cima. */}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.base } }}>
        {/* Senza sessione (primo avvio, dopo "Esci") si vede solo il benvenuto. */}
        <Stack.Protected guard={signedIn} redirectTo="/benvenuto">
          <Stack.Screen name="(tabs)" />
        </Stack.Protected>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="benvenuto" />
        </Stack.Protected>
        <Stack.Screen name="accedi" />
        <Stack.Screen name="registrati" />
      </Stack>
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
    <ThemeProvider>
      <Screens />
    </ThemeProvider>
  );
}

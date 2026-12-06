import { Stack } from 'expo-router/stack';
import { useEffect } from 'react';
import { ensureSession } from '../lib/api';

export default function RootLayout() {
  // Al primo avvio crea l'utente anonimo. Se il server non risponde,
  // ci riprova la prima chiamata all'API.
  useEffect(() => {
    ensureSession().catch(() => {});
  }, []);

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="accedi" options={{ title: 'Accedi' }} />
      <Stack.Screen name="registrati" options={{ title: 'Crea un account' }} />
    </Stack>
  );
}

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { logout } from '../../lib/api';
import { useSession } from '../../lib/useSession';

export default function Settings() {
  const user = useSession();
  const [error, setError] = useState(false);
  const registered = user && !user.isAnonymous;

  return (
    <View style={styles.page}>
      <Text style={styles.title}>Account</Text>
      {registered ? (
        <>
          <Text>{user.email}</Text>
          <Pressable
            style={styles.outline}
            accessibilityRole="button"
            onPress={() => {
              setError(false);
              logout().catch(() => setError(true));
            }}
          >
            <Text style={styles.outlineText}>Esci</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.muted}>
            Stai usando l'app senza account. Registrati per ritrovare il calendario su altri dispositivi.
          </Text>
          <Pressable style={styles.button} accessibilityRole="button" onPress={() => router.push('/registrati')}>
            <Text style={styles.buttonText}>Crea un account</Text>
          </Pressable>
          <Pressable style={styles.outline} accessibilityRole="button" onPress={() => router.push('/accedi')}>
            <Text style={styles.outlineText}>Accedi</Text>
          </Pressable>
        </>
      )}
      {error && <Text style={styles.error}>Impossibile raggiungere il server.</Text>}
      <Text style={[styles.muted, styles.rest]}>Le altre impostazioni arrivano nella fase 7.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12 },
  title: { fontSize: 18, fontWeight: '600' },
  muted: { color: '#6e6e73' },
  rest: { marginTop: 24 },
  error: { color: '#c0392b' },
  button: { padding: 14, borderRadius: 10, alignItems: 'center', backgroundColor: '#5b5bd6' },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  outline: { padding: 14, borderRadius: 10, alignItems: 'center', borderWidth: 1, borderColor: '#5b5bd6' },
  outlineText: { color: '#5b5bd6', fontWeight: '600', fontSize: 16 },
});

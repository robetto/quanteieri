import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { ApiError, login, register } from './api';
import { useSession } from './useSession';

function message(err: unknown): string {
  if (!(err instanceof ApiError)) return 'Impossibile raggiungere il server. Riprova.';
  if (err.code === 'invalid_credentials') return 'Email o password sbagliate.';
  if (err.code === 'email_taken') return 'Questa email è già registrata.';
  if (err.status === 429) return 'Troppi tentativi. Riprova tra un minuto.';
  if (err.code === 'invalid_input') {
    const fields = err.issues.map((i) => i.path);
    if (fields.includes('email')) return "L'indirizzo email non è valido.";
    if (fields.includes('password')) return 'La password deve avere almeno 8 caratteri.';
  }
  return 'Qualcosa è andato storto. Riprova.';
}

/** Modulo di accesso (`login`) o di registrazione (`register`). */
export function AccountForm({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const user = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await (isLogin ? login(email, password) : register(email, password));
      router.back();
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={styles.muted}>
          {isLogin
            ? 'I giorni segnati su questo telefono senza account non vengono trasferiti nel tuo account.'
            : user?.isAnonymous
              ? 'I giorni che hai già segnato restano nel tuo nuovo account.'
              : 'Con un account ritrovi il tuo calendario su ogni dispositivo.'}
        </Text>
        <Text style={styles.label}>Email</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          textContentType={isLogin ? 'password' : 'newPassword'}
          onSubmitEditing={submit}
        />
        {error && <Text style={styles.error}>{error}</Text>}
        <Pressable
          style={[styles.button, busy && styles.disabled]}
          onPress={submit}
          disabled={busy}
          accessibilityRole="button"
        >
          <Text style={styles.buttonText}>{isLogin ? 'Accedi' : 'Registrati'}</Text>
        </Pressable>
        <Pressable
          onPress={() => router.replace(isLogin ? '/registrati' : '/accedi')}
          accessibilityRole="link"
          hitSlop={8}
        >
          <Text style={styles.link}>{isLogin ? 'Non hai un account? Registrati' : 'Hai già un account? Accedi'}</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: 20, gap: 10 },
  muted: { color: '#6e6e73', marginBottom: 8 },
  label: { fontSize: 14, marginTop: 6 },
  input: {
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#c7c7cc',
    backgroundColor: '#fff',
    color: '#1d1d1f',
  },
  error: { color: '#c0392b' },
  button: { marginTop: 10, padding: 14, borderRadius: 10, alignItems: 'center', backgroundColor: '#5b5bd6' },
  disabled: { opacity: 0.6 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  link: { color: '#5b5bd6', textAlign: 'center', marginTop: 12 },
});

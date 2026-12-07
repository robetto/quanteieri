import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { ApiError, login, register } from './api';
import { Button, Field, Panel, Screen, Txt } from './ui';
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

/** Schermata di accesso (`login`) o di registrazione (`register`). */
export function AccountForm({ mode }: { mode: 'login' | 'register' }) {
  const isLogin = mode === 'login';
  const guest = useSession()?.isAnonymous ?? false;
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
      // Si riparte dal calendario: il benvenuto, se c'era, non è più raggiungibile.
      router.replace('/');
    } catch (err) {
      setError(message(err));
      setBusy(false);
    }
  }

  // Chi è entrato come ospite deve sapere che fine fanno i giorni già segnati.
  const note = isLogin
    ? guest && 'I giorni segnati su questo telefono come ospite non vengono trasferiti nel tuo account.'
    : guest
      ? 'I giorni che hai già segnato restano nel tuo nuovo account.'
      : 'Con un account ritrovi il tuo calendario su ogni dispositivo.';

  return (
    <Screen title={isLogin ? 'Accedi' : 'Crea un account'} back scroll edges={['top', 'bottom', 'left', 'right']}>
      <Panel>
        {note && <Txt variant="soft">{note}</Txt>}
        <Field
          label="Email"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoComplete={isLogin ? 'current-password' : 'new-password'}
          textContentType={isLogin ? 'password' : 'newPassword'}
          onSubmitEditing={submit}
        />
        {error && <Txt variant="error" accessibilityRole="alert">{error}</Txt>}
        <Button label={isLogin ? 'Accedi' : 'Registrati'} variant="primary" onPress={submit} disabled={busy} />
        <Pressable onPress={() => router.replace(isLogin ? '/registrati' : '/accedi')} accessibilityRole="link" hitSlop={8}>
          <Txt variant="small" center style={styles.link}>
            {isLogin ? 'Non hai un account? Registrati' : 'Hai già un account? Accedi'}
          </Txt>
        </Pressable>
      </Panel>
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: { textDecorationLine: 'underline', marginTop: 4 },
});

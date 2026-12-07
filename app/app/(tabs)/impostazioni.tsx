import { Image } from 'expo-image';
import { File, Paths } from 'expo-file-system';
import { LinearGradient } from 'expo-linear-gradient';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { Check } from 'phosphor-react-native';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { ApiError, PRIVACY_URL, api, changeEmail, changePassword, deleteAccount, logout } from '../../lib/api';
import { today } from '../../lib/dates';
import { PressableScale, haptic } from '../../lib/motion';
import {
  COLOR_LABELS, CUSTOM_THEME, PRESETS, alpha, colorsOf, useTheme, useThemeSettings, type Colors,
} from '../../lib/theme';
import { Button, FONT, Field, Panel, Screen, Txt } from '../../lib/ui';
import { useSession } from '../../lib/useSession';

function message(err: unknown): string {
  if (!(err instanceof ApiError)) return 'Impossibile raggiungere il server. Riprova.';
  if (err.code === 'wrong_password') return 'La password attuale non è giusta.';
  if (err.code === 'email_taken') return 'Questa email è già usata da un altro account.';
  if (err.status === 429) return 'Troppi tentativi. Riprova tra un minuto.';
  if (err.code === 'invalid_input') {
    const fields = err.issues.map((i) => i.path);
    if (fields.includes('email')) return "L'indirizzo email non è valido.";
    if (fields.includes('newPassword')) return 'La nuova password deve avere almeno 8 caratteri.';
  }
  return 'Qualcosa è andato storto. Riprova.';
}

const SOFT = LinearTransition.springify().damping(20).stiffness(180);

// --- Tema ---

/** Piccola anteprima di un tema: sfondo, un pannello, il testo e il segno di oggi. */
function Swatch({ label, colors, photo, selected, onPress }: {
  label: string;
  colors: Colors;
  photo?: number;
  selected: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <PressableScale
      outerStyle={styles.swatchSlot}
      style={[styles.swatch, { borderColor: selected ? theme.ink : theme.glass(0.25) }]}
      scaleTo={0.92}
      feedback="tick"
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Tema ${label}`}
      accessibilityState={{ selected }}
    >
      {photo ? (
        <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <LinearGradient colors={[colors.bg1, colors.bg2]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      )}
      <View style={[styles.swatchCard, { backgroundColor: alpha(colors.glass, 0.22), borderColor: alpha(colors.glass, 0.3) }]}>
        <Text style={[styles.swatchAa, { color: colors.ink }]}>Aa</Text>
        <View style={[styles.swatchBar, { backgroundColor: colors.indicator }]} />
      </View>
      <View style={[styles.swatchName, { backgroundColor: alpha(colors.glass, 0.22) }]}>
        <Text style={[styles.swatchLabel, { color: colors.ink }]} numberOfLines={1}>{label}</Text>
      </View>
      {selected && (
        <Animated.View
          entering={ZoomIn.springify().damping(11).stiffness(220)}
          exiting={ZoomOut.duration(120)}
          style={[styles.check, { backgroundColor: colors.ink }]}
        >
          <Check color={colors.contrast} size={12} weight="bold" />
        </Animated.View>
      )}
    </PressableScale>
  );
}

/** Da tinta (0-360), saturazione e luminosità (0-100) a '#rrggbb'. */
function hsl(h: number, s: number, l: number): string {
  const a = (s / 100) * Math.min(l / 100, 1 - l / 100);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const c = l / 100 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * c).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** I colori tra cui scegliere: dodici grigi dal nero al bianco, poi dodici tinte in quattro toni. */
const PALETTE: string[] = [
  ...[4, 12, 20, 28, 38, 48, 58, 68, 78, 88, 95, 100].map((l) => hsl(0, 0, l)),
  ...[22, 40, 58, 82].flatMap((l) => Array.from({ length: 12 }, (_, i) => hsl(i * 30, l > 70 ? 85 : 72, l))),
];
const HEX = /^#[0-9a-f]{6}$/i;

/** Un colore del tema personalizzato: toccandolo si apre la tavolozza. */
function ColorRow({ label, value, open, onToggle, onChange }: {
  label: string;
  value: string;
  open: boolean;
  onToggle: () => void;
  onChange: (hex: string) => void;
}) {
  const theme = useTheme();
  const [text, setText] = useState(value);
  // Il campo segue il colore scelto dalla tavolozza, ma non mentre ci si sta scrivendo.
  const [typed, setTyped] = useState(false);
  const shown = typed ? text : value;
  return (
    <Animated.View layout={SOFT} style={styles.colorRow}>
      <PressableScale style={styles.colorHead} scaleTo={0.97} feedback="tick" onPress={onToggle} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`} accessibilityState={{ expanded: open }}>
        <View style={[styles.colorChip, { backgroundColor: value, borderColor: theme.glass(0.4) }]} />
        <Txt variant="small" style={styles.flex}>{label}</Txt>
      </PressableScale>
      {open && (
        <Animated.View entering={FadeInDown.springify().damping(18).stiffness(200)} exiting={FadeOut.duration(120)} style={styles.palette}>
          <View style={styles.paletteGrid}>
            {PALETTE.map((hex, i) => (
              <Pressable
                key={`${hex}-${i}`}
                style={styles.paletteSlot}
                onPress={() => {
                  haptic.tick();
                  setTyped(false);
                  onChange(hex);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Colore ${hex}`}
              >
                <View style={[styles.paletteDot, { backgroundColor: hex, borderColor: hex === value ? theme.ink : theme.glass(0.25) }, hex === value && styles.paletteDotOn]} />
              </Pressable>
            ))}
          </View>
          <TextInput
            style={[styles.hex, { color: theme.ink, backgroundColor: theme.shade(0.3), borderColor: theme.glass(0.25) }]}
            value={shown}
            onChangeText={(t) => {
              setTyped(true);
              setText(t);
              if (HEX.test(t)) onChange(t.toLowerCase());
            }}
            onBlur={() => setTyped(false)}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={7}
            accessibilityLabel={`${label}, codice del colore`}
            selectionColor={theme.ink}
          />
        </Animated.View>
      )}
    </Animated.View>
  );
}

function ThemeSection() {
  const { choice, ready, failed, save } = useThemeSettings();
  const [openColor, setOpenColor] = useState<keyof Colors | null>(null);
  // Senza colori personalizzati salvati si parte da quelli del tema in uso.
  const custom = choice.custom ?? colorsOf(choice);

  return (
    <Panel order={0}>
      <Txt variant="heading" accessibilityRole="header">Tema</Txt>
      <View style={styles.swatches}>
        {PRESETS.map((p) => (
          <Swatch
            key={p.key}
            label={p.label}
            colors={p.colors}
            photo={p.photo}
            selected={ready && choice.theme === p.key}
            onPress={() => save({ theme: p.key })}
          />
        ))}
        <Swatch
          label="Su misura"
          colors={custom}
          selected={ready && choice.theme === CUSTOM_THEME}
          onPress={() => save({ theme: CUSTOM_THEME, customTheme: custom })}
        />
      </View>

      {choice.theme === CUSTOM_THEME && (
        <Animated.View entering={FadeInDown.springify().damping(18).stiffness(180)} exiting={FadeOut.duration(150)} layout={SOFT} style={styles.colors}>
          {COLOR_LABELS.map(({ key, label }) => (
            <ColorRow
              key={key}
              label={label}
              value={custom[key]}
              open={openColor === key}
              onToggle={() => setOpenColor(openColor === key ? null : key)}
              onChange={(hex) => save({ customTheme: { ...custom, [key]: hex } })}
            />
          ))}
          <Animated.View layout={SOFT} style={styles.restart}>
            <Txt variant="small">Riparti dai colori di:</Txt>
            <View style={styles.restartButtons}>
              {PRESETS.map((p) => (
                <Button key={p.key} label={p.label} small onPress={() => save({ customTheme: p.colors })} />
              ))}
            </View>
          </Animated.View>
        </Animated.View>
      )}

      {!ready && <Txt variant="small">Carico le tue impostazioni…</Txt>}
      {failed && <Txt variant="error" accessibilityRole="alert">Il tema non è stato salvato. Controlla la connessione e riprova.</Txt>}
    </Panel>
  );
}

// --- Account ---

/** Un modulo che si apre sotto il suo bottone, con il suo stato: occupato, errore, conferma. */
function Form({ title, done, action, children }: {
  title: string;
  done: string;
  action: () => Promise<void>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setResult(null);
    try {
      await action();
      haptic.success();
      setResult({ ok: true, text: done });
      setOpen(false);
    } catch (err) {
      haptic.error();
      setResult({ ok: false, text: message(err) });
    }
    setBusy(false);
  }

  return (
    <Animated.View layout={SOFT} style={styles.form}>
      {open ? (
        <Animated.View entering={FadeInDown.springify().damping(18).stiffness(200)} style={styles.formBody}>
          <Txt style={styles.formTitle}>{title}</Txt>
          {children}
          <View style={styles.actions}>
            <Button label={title} variant="primary" onPress={submit} disabled={busy} />
            <Button label="Annulla" variant="ghost" onPress={() => setOpen(false)} disabled={busy} />
          </View>
        </Animated.View>
      ) : (
        <Button label={title} onPress={() => { setResult(null); setOpen(true); }} />
      )}
      {result && (
        <Animated.View entering={FadeIn}>
          <Txt variant={result.ok ? 'done' : 'error'} accessibilityRole="alert">{result.text}</Txt>
        </Animated.View>
      )}
    </Animated.View>
  );
}

function AccountSection({ email }: { email: string }) {
  const [newEmail, setNewEmail] = useState('');
  const [emailPassword, setEmailPassword] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState(false);

  return (
    <Panel order={1}>
      <Txt variant="heading" accessibilityRole="header">Account</Txt>
      <Txt variant="soft">Sei registrato come <Txt style={styles.strong}>{email}</Txt>.</Txt>
      <Form
        title="Cambia email"
        done="Email cambiata."
        action={async () => {
          await changeEmail(newEmail, emailPassword);
          setNewEmail('');
          setEmailPassword('');
        }}
      >
        <Field label="Nuova email" value={newEmail} onChangeText={setNewEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" keyboardType="email-address" />
        <Field label="Password attuale" value={emailPassword} onChangeText={setEmailPassword} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
      </Form>
      <Form
        title="Cambia password"
        done="Password cambiata. Gli altri dispositivi dovranno accedere di nuovo."
        action={async () => {
          await changePassword(current, next);
          setCurrent('');
          setNext('');
        }}
      >
        <Field label="Password attuale" value={current} onChangeText={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" />
        <Field label="Nuova password (almeno 8 caratteri)" value={next} onChangeText={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" />
      </Form>
      <Animated.View layout={SOFT}>
        <Button
          label="Esci"
          variant="ghost"
          onPress={() => {
            setError(false);
            logout().catch(() => setError(true));
          }}
        />
      </Animated.View>
      {error && <Txt variant="error" accessibilityRole="alert">Impossibile raggiungere il server.</Txt>}
    </Panel>
  );
}

// --- Dati ---

function DataSection({ isGuest }: { isGuest: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      haptic.error();
      setError(message(err));
    }
    setBusy(false);
  }

  /** Scrive un file JSON con profilo, impostazioni e tutti i giorni, e lo passa al telefono per salvarlo o inviarlo. */
  const download = () =>
    run(async () => {
      const data = await api<unknown>('/me/export');
      const file = new File(Paths.cache, `quanteieri-dati-${today()}.json`);
      file.create({ overwrite: true });
      await file.write(JSON.stringify(data, null, 2));
      await Sharing.shareAsync(file.uri, { mimeType: 'application/json', dialogTitle: 'I tuoi dati di Quanteieri' });
    });

  return (
    <>
      <Panel order={2}>
        <Txt variant="heading" accessibilityRole="header">I tuoi dati</Txt>
        <Txt variant="soft">Puoi scaricare una copia di tutto quello che hai salvato: giorni, note e impostazioni.</Txt>
        <Button label="Scarica i miei dati" onPress={() => void download()} disabled={busy} />
        <Pressable onPress={() => void Linking.openURL(PRIVACY_URL)} accessibilityRole="link" hitSlop={8}>
          <Txt variant="small" style={styles.link}>Cosa viene salvato e perché: Privacy</Txt>
        </Pressable>
      </Panel>

      <Panel order={3}>
        <Txt variant="heading" accessibilityRole="header">{isGuest ? 'Elimina i miei dati' : "Elimina l'account"}</Txt>
        {confirming ? (
          <Animated.View entering={FadeInDown.springify().damping(18).stiffness(200)} style={styles.formBody}>
            <Txt>
              <Txt style={styles.strong}>Vuoi davvero eliminare tutto?</Txt> {isGuest ? 'I tuoi giorni' : "L'account, i giorni"}, le note e le
              impostazioni vengono cancellati subito e non si possono recuperare.
            </Txt>
            <View style={styles.actions}>
              <Button label="Sì, elimina tutto" variant="danger" onPress={() => void run(deleteAccount)} disabled={busy} />
              <Button label="Annulla" variant="ghost" onPress={() => setConfirming(false)} disabled={busy} />
            </View>
          </Animated.View>
        ) : (
          <>
            <Txt variant="soft">
              {isGuest
                ? 'Cancella dal server tutti i giorni segnati come ospite.'
                : "Cancella l'account e tutti i suoi dati, su tutti i dispositivi."}
            </Txt>
            <Button label={isGuest ? 'Elimina i miei dati' : "Elimina l'account"} variant="danger" onPress={() => setConfirming(true)} />
          </>
        )}
        {error && <Txt variant="error" accessibilityRole="alert">{error}</Txt>}
      </Panel>
    </>
  );
}

export default function Settings() {
  const user = useSession();
  if (!user) return null;

  return (
    <Screen title="Impostazioni" scroll>
      <ThemeSection />
      {user.isAnonymous ? (
        <Panel order={1}>
          <Txt variant="heading" accessibilityRole="header">Account</Txt>
          <Txt variant="soft">
            Stai usando l&apos;app come ospite: i tuoi giorni sono legati a questo telefono. Con un account li ritrovi su ogni
            dispositivo, e quelli che hai già segnato restano.
          </Txt>
          <Button label="Crea un account" variant="primary" onPress={() => router.push('/registrati')} />
          <Button label="Accedi" onPress={() => router.push('/accedi')} />
        </Panel>
      ) : (
        <AccountSection email={user.email ?? ''} />
      )}
      <DataSection isGuest={user.isAnonymous} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  strong: { fontFamily: FONT.medium },
  link: { textDecorationLine: 'underline' },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5, rowGap: 10 },
  swatchSlot: { width: '33.33%', paddingHorizontal: 5 },
  swatch: { gap: 8, padding: 8, borderRadius: 16, borderWidth: 2, overflow: 'hidden', alignItems: 'flex-start' },
  swatchCard: { gap: 5, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1 },
  swatchAa: { fontFamily: FONT.medium, fontSize: 17 },
  swatchBar: { width: 26, height: 4, borderRadius: 4 },
  swatchName: { paddingVertical: 2, paddingHorizontal: 8, borderRadius: 100, maxWidth: '100%' },
  swatchLabel: { fontFamily: FONT.medium, fontSize: 12 },
  check: { position: 'absolute', right: 6, top: 6, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  colors: { gap: 10 },
  colorRow: { gap: 8 },
  colorHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  colorChip: { width: 40, height: 32, borderRadius: 10, borderWidth: 1 },
  palette: { gap: 10 },
  paletteGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  paletteSlot: { width: `${100 / 12}%`, aspectRatio: 1, padding: 2 },
  paletteDot: { flex: 1, borderRadius: 6, borderWidth: 1 },
  paletteDotOn: { borderWidth: 3 },
  hex: { alignSelf: 'flex-start', minWidth: 110, fontFamily: FONT.regular, fontSize: 15, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1 },
  restart: { gap: 8, marginTop: 4 },
  restartButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  form: { gap: 10 },
  formBody: { gap: 12 },
  formTitle: { fontFamily: FONT.medium },
  actions: { gap: 8 },
});

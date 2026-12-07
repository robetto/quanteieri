// Temi dell'app: gli stessi del sito (web/src/lib/theme.ts). Un tema è un insieme di sei colori.
// Il tema scelto sta nelle impostazioni dell'utente sul server (`theme` e `customTheme`),
// quindi chi lo cambia sul sito lo ritrova qui.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api } from './api';
import { useSession } from './useSession';

export type Colors = {
  /** Sfondo: sfumatura dal primo al secondo colore. */
  bg1: string;
  bg2: string;
  /** Testo e icone. */
  ink: string;
  /** Colore opposto al testo: scritte sui bottoni pieni, fondo dei campi e del giorno ingrandito. */
  contrast: string;
  /** Tinta dei pannelli di vetro. */
  glass: string;
  /** Barra sotto il giorno di oggi. */
  indicator: string;
};

/** `photo` è un'immagine dell'app (il risultato di `require`). */
export type Preset = { key: string; label: string; colors: Colors; photo?: number };

/** I sei colori nell'ordine in cui si scelgono, con il nome che si legge nelle impostazioni. */
export const COLOR_LABELS: { key: keyof Colors; label: string }[] = [
  { key: 'bg1', label: 'Sfondo, primo colore' },
  { key: 'bg2', label: 'Sfondo, secondo colore' },
  { key: 'ink', label: 'Testo e icone' },
  { key: 'glass', label: 'Pannelli' },
  { key: 'contrast', label: 'Fondo dei campi e scritte dei bottoni pieni' },
  { key: 'indicator', label: 'Segno del giorno di oggi' },
];
const COLOR_KEYS = COLOR_LABELS.map((c) => c.key);

/** Il primo è il tema predefinito: i colori e la foto dell'esempio grafico. */
export const PRESETS: Preset[] = [
  {
    key: 'aurora',
    label: 'Aurora',
    photo: require('../assets/sfondi/aurora.jpg'),
    colors: { bg1: '#b0124e', bg2: '#8093b4', ink: '#ffffff', contrast: '#282828', glass: '#ffffff', indicator: '#e1f5fe' },
  },
  {
    key: 'notte',
    label: 'Notte',
    colors: { bg1: '#0b1026', bg2: '#27408b', ink: '#ffffff', contrast: '#101936', glass: '#c7d7ff', indicator: '#7dd3fc' },
  },
  {
    key: 'tramonto',
    label: 'Tramonto',
    colors: { bg1: '#f08a24', bg2: '#a3195b', ink: '#ffffff', contrast: '#4a1230', glass: '#ffffff', indicator: '#fde68a' },
  },
  {
    key: 'bosco',
    label: 'Bosco',
    colors: { bg1: '#14532d', bg2: '#0f766e', ink: '#f4fff8', contrast: '#0b2e1c', glass: '#d9ffe8', indicator: '#bbf7d0' },
  },
  {
    key: 'grafite',
    label: 'Grafite',
    colors: { bg1: '#18181b', bg2: '#52525b', ink: '#fafafa', contrast: '#18181b', glass: '#ffffff', indicator: '#fafafa' },
  },
  {
    key: 'carta',
    label: 'Carta',
    colors: { bg1: '#f6efe3', bg2: '#dccbb2', ink: '#2b2622', contrast: '#fffaf2', glass: '#6b5844', indicator: '#c2410c' },
  },
];

export const DEFAULT_THEME = PRESETS[0]!.key;
export const CUSTOM_THEME = 'custom';

/** La scelta dell'utente: un tema pronto oppure `custom`, più gli ultimi colori personalizzati. */
export type ThemeChoice = { theme: string; custom: Colors | null };

const HEX = /^#[0-9a-f]{6}$/i;

function parseColors(value: unknown): Colors | null {
  if (!value || typeof value !== 'object') return null;
  const v = value as Record<string, unknown>;
  const colors = {} as Colors;
  for (const key of COLOR_KEYS) {
    const c = v[key];
    if (typeof c !== 'string' || !HEX.test(c)) return null;
    colors[key] = c;
  }
  return colors;
}

/** Legge la scelta dalle impostazioni salvate; quello che non è valido torna al tema predefinito. */
export function parseTheme(settings: unknown): ThemeChoice {
  const s = (settings && typeof settings === 'object' ? settings : {}) as Record<string, unknown>;
  const custom = parseColors(s.customTheme);
  const known = PRESETS.some((p) => p.key === s.theme) || (s.theme === CUSTOM_THEME && custom);
  return { theme: known ? (s.theme as string) : DEFAULT_THEME, custom };
}

/** '#rrggbb' e un'opacità da 0 a 1 → 'rgba(r, g, b, a)'. */
export function alpha(hex: string, opacity: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${opacity})`;
}

/** Vero se il colore è chiaro (luminosità percepita). */
function isLight(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  return 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
}

/** Quello che serve alle schermate per disegnarsi: i colori del tema e quelli che ne derivano. */
export type Theme = {
  colors: Colors;
  /** Foto di sfondo, se il tema ne ha una; altrimenti lo sfondo è la sfumatura. */
  photo?: number;
  /** Colore dietro alla foto o alla sfumatura. */
  base: string;
  ink: string;
  /** Testo secondario. */
  inkSoft: string;
  contrast: string;
  indicator: string;
  /** Errori: si legge sia con il testo chiaro sia con quello scuro. */
  danger: string;
  /** Vero se il testo è chiaro (quindi lo sfondo è scuro). */
  lightText: boolean;
  /** Tinta dei pannelli di vetro con questa opacità. */
  glass: (opacity: number) => string;
  /** Tinta scura (il colore di contrasto) con questa opacità: campi, giorno ingrandito. */
  shade: (opacity: number) => string;
};

function build(choice: ThemeChoice): Theme {
  const preset = PRESETS.find((p) => p.key === choice.theme) ?? PRESETS[0]!;
  const custom = choice.theme === CUSTOM_THEME && choice.custom;
  const colors = custom || preset.colors;
  const photo = custom ? undefined : preset.photo;
  const lightText = isLight(colors.ink);
  return {
    colors,
    photo,
    // Sul sito la foto sta sopra un fondo quasi nero, al 70%.
    base: photo ? '#141414' : colors.bg1,
    ink: colors.ink,
    inkSoft: alpha(colors.ink, 0.78),
    contrast: colors.contrast,
    indicator: colors.indicator,
    danger: lightText ? '#ffd9d6' : '#a11616',
    lightText,
    glass: (opacity) => alpha(colors.glass, opacity),
    shade: (opacity) => alpha(colors.contrast, opacity),
  };
}

/** I colori in uso con questa scelta. */
export function colorsOf(choice: ThemeChoice): Colors {
  if (choice.theme === CUSTOM_THEME && choice.custom) return choice.custom;
  return (PRESETS.find((p) => p.key === choice.theme) ?? PRESETS[0]!).colors;
}

type SettingsData = Record<string, unknown>;

/** Le impostazioni del tema, per la schermata che le cambia. */
export type ThemeSettings = {
  choice: ThemeChoice;
  /** Falso finché le impostazioni non sono arrivate dal server: fino ad allora non si può salvare. */
  ready: boolean;
  /** Vero se l'ultimo salvataggio non è riuscito. */
  failed: boolean;
  /** Cambia alcune voci (`theme`, `customTheme`): l'effetto è immediato, il salvataggio parte poco dopo. */
  save: (patch: SettingsData) => void;
};

/** Attesa prima di salvare: scegliendo i colori arrivano più modifiche di fila. */
const SAVE_DELAY = 500;

const DEFAULT_CHOICE: ThemeChoice = { theme: DEFAULT_THEME, custom: null };
const ThemeContext = createContext<Theme>(build(DEFAULT_CHOICE));
const SettingsContext = createContext<ThemeSettings>({ choice: DEFAULT_CHOICE, ready: false, failed: false, save: () => {} });

/** Tiene le impostazioni dell'utente attuale: le legge quando cambia utente e salva le modifiche. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const userId = useSession()?.id ?? null;
  const [loaded, setLoaded] = useState<{ userId: string; data: SettingsData } | null>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef<SettingsData | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    latest.current = null;
    if (!userId) return;
    let current = true;
    api<{ settings: SettingsData }>('/settings').then(
      ({ settings }) => {
        if (!current) return;
        latest.current = settings;
        setLoaded({ userId, data: settings });
        setFailed(false);
      },
      () => {
        // Senza risposta resta il tema predefinito.
      },
    );
    return () => {
      current = false;
      clearTimeout(timer.current);
    };
  }, [userId]);

  const save = useCallback(
    (patch: SettingsData) => {
      if (!userId || !latest.current) return;
      const data = { ...latest.current, ...patch };
      latest.current = data;
      setLoaded({ userId, data });
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        api('/settings', { method: 'PUT', body: data }).then(
          () => setFailed(false),
          () => setFailed(true),
        );
      }, SAVE_DELAY);
    },
    [userId],
  );

  // Senza utente (benvenuto, dopo il logout) si torna al tema predefinito.
  const data = loaded && loaded.userId === userId ? loaded.data : null;
  const choice = useMemo(() => (data ? parseTheme(data) : DEFAULT_CHOICE), [data]);
  const theme = useMemo(() => build(choice), [choice]);
  const settings = useMemo(() => ({ choice, ready: data !== null, failed, save }), [choice, data, failed, save]);
  return (
    <ThemeContext.Provider value={theme}>
      <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>
    </ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

export function useThemeSettings(): ThemeSettings {
  return useContext(SettingsContext);
}

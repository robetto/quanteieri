// Temi dell'app: gli stessi del sito (web/src/lib/theme.ts). Un tema è un insieme di sei colori.
// Il tema scelto sta nelle impostazioni dell'utente sul server (`theme` e `customTheme`),
// quindi chi lo cambia sul sito lo ritrova qui.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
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

const COLOR_KEYS: (keyof Colors)[] = ['bg1', 'bg2', 'ink', 'glass', 'contrast', 'indicator'];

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

const DEFAULT_CHOICE: ThemeChoice = { theme: DEFAULT_THEME, custom: null };
const ThemeContext = createContext<Theme>(build(DEFAULT_CHOICE));

/** Tiene il tema dell'utente attuale: lo legge dalle sue impostazioni quando cambia utente. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const userId = useSession()?.id ?? null;
  const [loaded, setLoaded] = useState<{ userId: string; choice: ThemeChoice } | null>(null);

  useEffect(() => {
    if (!userId) return;
    let current = true;
    api<{ settings: unknown }>('/settings').then(
      ({ settings }) => {
        if (current) setLoaded({ userId, choice: parseTheme(settings) });
      },
      () => {
        // Senza risposta resta il tema predefinito.
      },
    );
    return () => {
      current = false;
    };
  }, [userId]);

  // Senza utente (benvenuto, dopo il logout) si torna al tema predefinito.
  const choice = loaded && loaded.userId === userId ? loaded.choice : DEFAULT_CHOICE;
  const theme = useMemo(() => build(choice), [choice]);
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}

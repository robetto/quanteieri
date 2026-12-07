import {
  CloudRain, FlyingSaucer, Ghost, Heart, MusicNote, Pizza, Rocket, SoccerBall, Star, Sun,
  type Icon,
} from 'phosphor-react-native';

// Stesse chiavi di api/src/icons.ts: il database salva solo la chiave.
export const ICONS: { key: string; label: string; Icon: Icon }[] = [
  { key: 'ball', label: 'Palla', Icon: SoccerBall },
  { key: 'ufo', label: 'Disco volante', Icon: FlyingSaucer },
  { key: 'rocket', label: 'Razzo', Icon: Rocket },
  { key: 'heart', label: 'Cuore', Icon: Heart },
  { key: 'star', label: 'Stella', Icon: Star },
  { key: 'sun', label: 'Sole', Icon: Sun },
  { key: 'rain', label: 'Pioggia', Icon: CloudRain },
  { key: 'pizza', label: 'Pizza', Icon: Pizza },
  { key: 'music', label: 'Musica', Icon: MusicNote },
  { key: 'ghost', label: 'Fantasma', Icon: Ghost },
];

export const ICON_BY_KEY = Object.fromEntries(ICONS.map((icon) => [icon.key, icon]));

/** Quante righe (icona + nota) può avere al massimo un giorno (stesso limite dell'API). */
export const MAX_ITEMS_PER_DAY = 8;

/** Una riga del giorno: un'icona e la sua nota facoltativa. */
export type Item = { icon: string; note: string | null };
export type Entry = { date: string; items: Item[] };

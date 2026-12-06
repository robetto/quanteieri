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

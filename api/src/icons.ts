/**
 * Elenco delle icone disponibili per i giorni del calendario.
 * Il database salva solo la chiave (`key`). Sito e app hanno ciascuno
 * la propria copia di questo elenco: le chiavi devono restare identiche.
 * Disegni: Phosphor Icons (licenza MIT), nome indicato in `phosphor`.
 */
export const ICONS = [
  { key: "ball", label: "Palla", phosphor: "SoccerBall" },
  { key: "ufo", label: "Disco volante", phosphor: "FlyingSaucer" },
  { key: "rocket", label: "Razzo", phosphor: "Rocket" },
  { key: "heart", label: "Cuore", phosphor: "Heart" },
  { key: "star", label: "Stella", phosphor: "Star" },
  { key: "sun", label: "Sole", phosphor: "Sun" },
  { key: "rain", label: "Pioggia", phosphor: "CloudRain" },
  { key: "pizza", label: "Pizza", phosphor: "Pizza" },
  { key: "music", label: "Musica", phosphor: "MusicNote" },
  { key: "ghost", label: "Fantasma", phosphor: "Ghost" },
] as const;

export type IconKey = (typeof ICONS)[number]["key"];

export const ICON_KEYS = ICONS.map((i) => i.key) as [IconKey, ...IconKey[]];

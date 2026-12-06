// Premi: traguardi che l'utente raggiunge usando il calendario.
// Ogni premio guarda un numero (`metric`) e si ottiene quando arriva a `target`.
// Una volta ottenuto resta, anche se poi il numero scende (per esempio cancellando dei giorni).

export type Metric =
  /** Giorni di fila in cui l'utente ha aperto il sito o l'app. */
  | "visitStreak"
  /** Giorni segnati in tutto. */
  | "days"
  /** Giorni segnati di fila. */
  | "dayStreak"
  /** Icone diverse usate almeno una volta. */
  | "distinctIcons"
  /** Il maggior numero di righe messe in un solo giorno. */
  | "maxItemsInDay"
  /** Righe con una nota. */
  | "notes"
  /** 1 se l'utente ha un account, 0 se è ospite. */
  | "registered";

export type Award = { key: string; metric: Metric; target: number; title: string; description: string };

export const AWARDS: Award[] = [
  { key: "aperture-3", metric: "visitStreak", target: 3, title: "Si comincia", description: "Hai aperto Quanteieri 3 giorni di fila." },
  { key: "aperture-7", metric: "visitStreak", target: 7, title: "Una settimana", description: "Hai aperto Quanteieri 7 giorni di fila." },
  { key: "aperture-30", metric: "visitStreak", target: 30, title: "Un mese intero", description: "Hai aperto Quanteieri 30 giorni di fila." },
  { key: "aperture-100", metric: "visitStreak", target: 100, title: "Cento giorni", description: "Hai aperto Quanteieri 100 giorni di fila." },
  { key: "aperture-365", metric: "visitStreak", target: 365, title: "Un anno insieme", description: "Hai aperto Quanteieri 365 giorni di fila." },

  { key: "giorni-1", metric: "days", target: 1, title: "Primo giorno", description: "Hai segnato il tuo primo giorno." },
  { key: "giorni-5", metric: "days", target: 5, title: "Cinque giorni", description: "Hai segnato 5 giorni." },
  { key: "giorni-25", metric: "days", target: 25, title: "Ci hai preso gusto", description: "Hai segnato 25 giorni." },
  { key: "giorni-100", metric: "days", target: 100, title: "Cento ricordi", description: "Hai segnato 100 giorni." },
  { key: "giorni-365", metric: "days", target: 365, title: "Un anno di ieri", description: "Hai segnato 365 giorni." },

  { key: "serie-3", metric: "dayStreak", target: 3, title: "Tre di fila", description: "Hai segnato 3 giorni di fila." },
  { key: "serie-7", metric: "dayStreak", target: 7, title: "Settimana piena", description: "Hai segnato 7 giorni di fila." },
  { key: "serie-30", metric: "dayStreak", target: 30, title: "Mese senza buchi", description: "Hai segnato 30 giorni di fila." },
  { key: "serie-100", metric: "dayStreak", target: 100, title: "Inarrestabile", description: "Hai segnato 100 giorni di fila." },

  { key: "icone-tutte", metric: "distinctIcons", target: 10, title: "Collezionista", description: "Hai usato 10 icone diverse." },
  { key: "giorno-pieno", metric: "maxItemsInDay", target: 10, title: "Giornata piena", description: "Hai messo 10 righe in un solo giorno." },
  { key: "note-10", metric: "notes", target: 10, title: "Diario", description: "Hai scritto 10 note." },
  { key: "note-100", metric: "notes", target: 100, title: "Romanziere", description: "Hai scritto 100 note." },
  { key: "account", metric: "registered", target: 1, title: "Di casa", description: "Hai creato un account." },
];

/** Dal testo del premio ottenuto ("Hai segnato 5 giorni.") a quello del traguardo ("Segna 5 giorni."). */
const VERBS: [string, string][] = [
  ["Hai aperto", "Apri"],
  ["Hai segnato", "Segna"],
  ["Hai usato", "Usa"],
  ["Hai messo", "Metti"],
  ["Hai scritto", "Scrivi"],
  ["Hai creato", "Crea"],
];

export function goalOf(award: Award): string {
  const verb = VERBS.find(([done]) => award.description.startsWith(done));
  return verb ? verb[1] + award.description.slice(verb[0].length) : award.description;
}

const DAY = 864e5;

/**
 * Serie di giorni consecutivi, da date ordinate e uniche:
 * `longest` è la più lunga di sempre, `current` quella che arriva fino all'ultima data,
 * ma solo se è abbastanza recente (`since` o dopo), altrimenti la serie si è interrotta.
 */
export function streaks(dates: string[], since: string): { longest: number; current: number } {
  let longest = 0;
  let run = 0;
  for (let i = 0; i < dates.length; i++) {
    run = i > 0 && Date.parse(dates[i]!) - Date.parse(dates[i - 1]!) === DAY ? run + 1 : 1;
    if (run > longest) longest = run;
  }
  return { longest, current: dates.length > 0 && dates.at(-1)! >= since ? run : 0 };
}

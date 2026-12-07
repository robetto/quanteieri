// Premi dell'utente: l'elenco con l'avanzamento e quelli appena ottenuti, da annunciare.
// Stessa logica di web/src/lib/awards.ts.
import { useSyncExternalStore } from 'react';
import { api } from './api';
import { today } from './dates';

export type Award = {
  key: string;
  /** Che cosa conta il premio: decide l'icona e il gruppo in cui compare. */
  group: string;
  title: string;
  /** Che cosa è stato fatto ("Hai segnato 5 giorni.") e che cosa c'è da fare ("Segna 5 giorni."). */
  description: string;
  goal: string;
  target: number;
  progress: number;
  earnedAt: string | null;
};

type State = {
  /** null finché l'elenco non è arrivato dal server. */
  awards: Award[] | null;
  /** Premi ottenuti da poco e non ancora annunciati. */
  fresh: Award[];
};

let state: State = { awards: null, fresh: [] };
const listeners = new Set<() => void>();
/** Ultimo giorno segnalato al server come "aperto". */
let visited: string | null = null;
/** Cambia a ogni utente: le risposte arrivate per quello di prima si buttano. */
let generation = 0;

function set(next: State) {
  state = next;
  listeners.forEach((fn) => fn());
}

/** Rilegge i premi dal server; quelli ottenuti con questa chiamata finiscono in `fresh`. */
export async function refreshAwards(): Promise<void> {
  const mine = generation;
  try {
    const res = await api<{ awards: Award[]; fresh: string[] }>('/awards');
    if (mine !== generation) return;
    const fresh = res.awards.filter((a) => res.fresh.includes(a.key));
    set({ awards: res.awards, fresh: [...state.fresh, ...fresh] });
  } catch {
    // I premi non sono essenziali: se il server non risponde si riprova alla prossima occasione.
  }
}

/** Segnala che oggi l'app è stata aperta (una volta al giorno) e aggiorna i premi. */
export async function recordVisit(): Promise<void> {
  const date = today();
  if (visited !== date) {
    visited = date;
    const mine = generation;
    try {
      await api('/visits', { method: 'POST', body: { date } });
    } catch {
      if (mine === generation) visited = null;
    }
  }
  await refreshAwards();
}

/** Cambio di utente o uscita: si riparte da zero. */
export function resetAwards(): void {
  generation++;
  visited = null;
  set({ awards: null, fresh: [] });
}

/** L'annuncio è stato visto o chiuso. */
export function dismissFresh(): void {
  if (state.fresh.length > 0) set({ ...state, fresh: [] });
}

function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const snapshot = () => state;

export function useAwards(): State {
  return useSyncExternalStore(subscribe, snapshot);
}

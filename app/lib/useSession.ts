import { useSyncExternalStore } from 'react';
import { getUser, subscribe, type User } from './api';

/** Utente attuale (anonimo o registrato); null finché la sessione non è pronta. */
export function useSession(): User | null {
  return useSyncExternalStore(subscribe, getUser);
}

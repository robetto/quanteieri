import { createRef, useEffect, useSyncExternalStore, type ComponentRef, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

/**
 * Le schermate, viste da chi deve sfocarle: su Android un vetro sfocato funziona solo
 * sopra contenuti della stessa finestra, e ha bisogno di sapere quali sono.
 */
export const blurTarget = createRef<ComponentRef<typeof View>>();

let current: ReactNode = null;
const listeners = new Set<() => void>();

function set(node: ReactNode) {
  current = node;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Disegna i figli sopra tutta l'app (barra delle schede compresa), nello strato di
 * `OverlayHost`. Ce n'è uno solo alla volta.
 */
export function Overlay({ children }: { children: ReactNode }) {
  useEffect(() => {
    set(children);
  });
  useEffect(() => () => set(null), []);
  return null;
}

/** Lo strato sopra le schermate: va messo una volta sola, dopo di loro. */
export function OverlayHost() {
  const node = useSyncExternalStore(subscribe, () => current, () => current);
  if (!node) return null;
  return <View style={StyleSheet.absoluteFill}>{node}</View>;
}

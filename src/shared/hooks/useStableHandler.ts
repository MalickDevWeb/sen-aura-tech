import { useCallback, useLayoutEffect, useRef } from "react";

/**
 * Renvoie une fonction d'identité stable qui appelle toujours la dernière
 * version de `handler`. À passer en `onClose` à Dialog/Drawer : leur effet
 * d'ouverture dépend de `onClose`, une fonction recréée à chaque rendu
 * le relancerait (focus déplacé pendant la saisie).
 */
export function useStableHandler<A extends unknown[], R>(handler: (...args: A) => R): (...args: A) => R {
  const ref = useRef(handler);
  useLayoutEffect(() => {
    ref.current = handler;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}

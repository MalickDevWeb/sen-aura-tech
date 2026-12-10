/**
 * SEN AURA TECH - Lightweight network revalidation helper
 * No application data cache: each mount/revalidation reads from the API.
 */

import { useState, useEffect, useRef, useCallback } from "react";

// Deduplicate only requests currently in flight; no response data is retained.
const inFlightRequests = new Map<string, Promise<unknown>>();

function requestOnce<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const existing = inFlightRequests.get(key);
  if (existing) return existing as Promise<T>;

  const request = Promise.resolve()
    .then(fetcher)
    .finally(() => {
      if (inFlightRequests.get(key) === request) {
        inFlightRequests.delete(key);
      }
    });

  inFlightRequests.set(key, request);
  return request;
}

// Simple lightweight deterministic hash to avoid re-rendering if data is identical
function quickHash(obj: any): string {
  try {
    const str = typeof obj === "string" ? obj : JSON.stringify(obj);
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash |= 0;
    }
    return String(hash);
  } catch {
    return String(Date.now());
  }
}

export interface SWROptions<T> {
  revalidateOnMount?: boolean;
  revalidateOnFocus?: boolean;
  revalidateInterval?: number;
  dedupingInterval?: number;
  onSuccess?: (data: T) => void;
}

/**
 * React Hook for Instant SWR Data Access
 * Returns immediate data synchronously on frame 0, then validates in background.
 */
export function useSWRInstant<T>(
  key: string,
  fetcher: () => Promise<T>,
  fallbackData: T,
  options: SWROptions<T> = {},
): {
  data: T;
  isRevalidating: boolean;
  /** Message du dernier chargement échoué (null après un succès) : l'écran distingue « erreur » de « vide ». */
  error: string | null;
  /** Relance le chargement tout de suite (bouton « Réessayer »). */
  retry: () => void;
  /** Faux tant que le premier chargement n'est pas terminé (l'écran montre alors « chargement », jamais « vide »). */
  settled: boolean;
  mutate: (newData: T | ((curr: T) => T), shouldRevalidate?: boolean) => void;
} {
  const {
    revalidateOnMount = true,
    revalidateOnFocus = true,
    revalidateInterval = 0,
    dedupingInterval = 5000,
    onSuccess,
  } = options;

  const [data, setData] = useState<T>(fallbackData);
  const [isRevalidating, setIsRevalidating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [settled, setSettled] = useState<boolean>(!revalidateOnMount);
  const lastFetchTime = useRef<number>(0);
  const currentHashRef = useRef<string>(quickHash(fallbackData));
  const fetcherRef = useRef(fetcher);
  const onSuccessRef = useRef(onSuccess);
  const mountedRef = useRef(true);

  // Keep inline callbacks from restarting the revalidation effect on every render.
  fetcherRef.current = fetcher;
  onSuccessRef.current = onSuccess;

  // 2. Perform silent background revalidation
  const revalidate = useCallback(
    async (force = false) => {
      const now = Date.now();
      if (!force && now - lastFetchTime.current < dedupingInterval) {
        return;
      }
      lastFetchTime.current = now;

      setIsRevalidating(true);
      try {
        const freshData = await requestOnce(key, () => fetcherRef.current());
        if (!mountedRef.current) return;
        setError(null);
        if (freshData !== undefined && freshData !== null) {
          const newHash = quickHash(freshData);
          // Only trigger React state change if data actually differed
          if (newHash !== currentHashRef.current) {
            currentHashRef.current = newHash;
            setData(freshData);
            onSuccessRef.current?.(freshData);
          }
        }
      } catch (err) {
        // Données déjà affichées conservées ; l'erreur est exposée pour que l'écran ne la confonde pas avec « vide »
        if (mountedRef.current) setError(err instanceof Error && err.message ? err.message : "Connexion lente.");
      } finally {
        if (mountedRef.current) {
          setIsRevalidating(false);
          setSettled(true);
        }
      }
    },
    [key, dedupingInterval],
  );

  // 3. Start background sync without persisting data on the device
  useEffect(() => {
    let isMounted = true;
    mountedRef.current = true;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (revalidateOnMount) {
      // Use requestIdleCallback or microtask so initial frame render is completely unblocked
      if ("requestIdleCallback" in window) {
        // timeout : sans lui, la boucle d'animation (Lenis) peut empêcher le navigateur
        // d'être « au repos » et la requête ne part jamais
        idleId = window.requestIdleCallback(
          () => {
            if (isMounted) void revalidate();
          },
          { timeout: 300 },
        );
      } else {
        timeoutId = setTimeout(() => {
          if (isMounted) void revalidate();
        }, 50);
      }
    }

    let intervalId: any;
    if (revalidateInterval > 0) {
      intervalId = setInterval(() => revalidate(), revalidateInterval);
    }

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void revalidate();
      }
    };
    if (revalidateOnFocus) {
      window.addEventListener("focus", onFocusOrVisible);
      document.addEventListener("visibilitychange", onFocusOrVisible);
    }

    return () => {
      isMounted = false;
      mountedRef.current = false;
      if (idleId !== undefined && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
      if (revalidateOnFocus) {
        window.removeEventListener("focus", onFocusOrVisible);
        document.removeEventListener("visibilitychange", onFocusOrVisible);
      }
    };
  }, [key, revalidate, revalidateOnMount, revalidateOnFocus, revalidateInterval]);

  // 4. Mutate helper
  const mutate = useCallback(
    (newData: T | ((curr: T) => T), shouldRevalidate = true) => {
      const value = typeof newData === "function" ? (newData as any)(data) : newData;
      setData(value);
      currentHashRef.current = quickHash(value);
      if (shouldRevalidate) {
        revalidate(true);
      }
    },
    [data, key, revalidate],
  );

  const retry = useCallback(() => void revalidate(true), [revalidate]);

  return { data, isRevalidating, error, retry, settled, mutate };
}

/**
 * Favoris de la boutique : gardés dans ce navigateur seulement (aucune API de favoris, aucun appel réseau).
 * Toutes les cartes partagent la même liste (un cœur coché dans « Meilleures ventes » l'est aussi dans la grille),
 * y compris entre onglets ouverts.
 */
import { useCallback, useSyncExternalStore } from "react";
import { appStorage } from "@/shared/storage";

const KEY = "sat_shop_favorites";
const EMPTY: readonly string[] = [];
const listeners = new Set<() => void>();
let cache: readonly string[] | null = null;

function read(): readonly string[] {
  if (cache) return cache;
  const raw = appStorage.local.getJSON<unknown>(KEY, []);
  cache = Array.isArray(raw) ? raw.filter((id): id is string => typeof id === "string") : [];
  return cache;
}

function write(ids: readonly string[]) {
  cache = ids;
  appStorage.local.setJSON(KEY, ids);
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useFavorites() {
  const ids = useSyncExternalStore(subscribe, read, () => EMPTY);
  const isFavorite = useCallback((id: string) => ids.includes(id), [ids]);
  const toggleFavorite = useCallback((id: string) => {
    const current = read();
    write(current.includes(id) ? current.filter((x) => x !== id) : [...current, id]);
  }, []);
  return { favoriteIds: ids, isFavorite, toggleFavorite };
}

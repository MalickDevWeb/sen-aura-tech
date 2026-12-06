/**
 * Port de stockage navigateur : le seul accès autorisé à localStorage / sessionStorage hors couches techniques
 * (règle R7). Sans danger côté serveur (SSR) et en navigation privée : toute erreur renvoie la valeur par défaut, et
 * un stockage interdit ou plein est remplacé par la mémoire de la page.
 *
 *   appStorage.local.getJSON<Prefs>("sat_prefs", DEFAULT_PREFS)
 *   appStorage.session.set("sat_open_section", id)
 *
 * Demain (comptes synchronisés, application mobile…), on remplace l'adaptateur avec `setStorageAdapter`.
 */

export interface KeyValueStore {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export interface AppStore extends KeyValueStore {
  getJSON<T>(key: string, fallback: T): T;
  setJSON(key: string, value: unknown): void;
  /** Lit puis efface (valeur transmise d'un écran à l'autre) */
  take(key: string): string | null;
}

type Area = "local" | "session";

/**
 * Stockage du navigateur, avec repli en mémoire quand il est interdit ou plein (cookies bloqués, WebView sans
 * stockage, quota) : la valeur tient alors jusqu'au rechargement de la page au lieu d'être perdue tout de suite.
 * Jamais de repli côté serveur (SSR) : la mémoire y serait partagée entre visiteurs.
 */
function browserStore(area: Area): KeyValueStore {
  const memory = new Map<string, string>();
  const target = (): Storage | null => {
    if (typeof window === "undefined") return null;
    try {
      return area === "local" ? window.localStorage : window.sessionStorage;
    } catch {
      return null;
    }
  };
  return {
    get(key) {
      try {
        const value = target()?.getItem(key);
        if (value != null) return value;
      } catch {
        /* stockage illisible : la mémoire répond */
      }
      return memory.get(key) ?? null;
    },
    set(key, value) {
      if (typeof window === "undefined") return;
      try {
        const store = target();
        if (store) {
          store.setItem(key, value);
          memory.delete(key);
          return;
        }
      } catch {
        /* quota atteint ou stockage interdit : repli en mémoire */
      }
      memory.set(key, value);
    },
    remove(key) {
      memory.delete(key);
      try {
        target()?.removeItem(key);
      } catch {
        /* stockage indisponible */
      }
    },
  };
}

const adapters: Record<Area, KeyValueStore> = { local: browserStore("local"), session: browserStore("session") };

function withHelpers(area: Area): AppStore {
  const s = (): KeyValueStore => adapters[area];
  return {
    get: (key) => s().get(key),
    set: (key, value) => s().set(key, value),
    remove: (key) => s().remove(key),
    getJSON<T>(key: string, fallback: T): T {
      const raw = s().get(key);
      if (raw == null) return fallback;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return fallback;
      }
    },
    setJSON(key, value) {
      s().set(key, JSON.stringify(value));
    },
    take(key) {
      const value = s().get(key);
      if (value != null) s().remove(key);
      return value;
    },
  };
}

export const appStorage = { local: withHelpers("local"), session: withHelpers("session") } as const;

/** Remplace l'adaptateur d'une zone (tests : stockage en mémoire ; mobile : stockage natif). */
export function setStorageAdapter(area: Area, adapter: KeyValueStore): void {
  adapters[area] = adapter;
}

/** Stockage en mémoire, pratique pour les tests. */
export function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    get: (key) => map.get(key) ?? null,
    set: (key, value) => void map.set(key, value),
    remove: (key) => void map.delete(key),
  };
}

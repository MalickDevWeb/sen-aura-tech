/**
 * Morceau de code périmé : un onglet ouvert avant une mise en ligne demande un fichier de l'ancienne version, que le
 * site ne sert plus. Recharger la page récupère la nouvelle version ; on ne le fait qu'une fois par minute pour ne
 * jamais boucler si l'erreur a une autre cause.
 */
const KEY = "sat:rechargement-version";
const DELAI_MS = 60_000;

const STALE_CHUNK =
  /ChunkLoadError|Loading (CSS )?chunk [\w-]+ failed|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i;

export function isStaleChunkError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return STALE_CHUNK.test(`${error.name} ${error.message}`);
}

/** Recharge la page si aucun rechargement de ce type n'a eu lieu dans la dernière minute. Vrai si elle recharge. */
export function reloadOnceForNewVersion(): boolean {
  try {
    const last = Number(window.sessionStorage.getItem(KEY) || 0);
    if (Date.now() - last < DELAI_MS) return false;
    window.sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    return false; // stockage indisponible : pas de rechargement automatique, le bouton « Recharger » reste là
  }
  window.location.reload();
  return true;
}

/**
 * Pour le `catch` d'un `await import()` lancé par un clic (PDF, export…) : morceau périmé → rechargement une fois.
 * Vrai si la page recharge (ne rien afficher de plus) ; sinon l'appelant garde son message d'erreur.
 */
export function reloadIfStaleChunk(error: unknown): boolean {
  return isStaleChunkError(error) && reloadOnceForNewVersion();
}

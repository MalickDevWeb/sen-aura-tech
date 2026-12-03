/** Résultat d'une action d'administration (forme de `ApiResult`) : les fenêtres affichent `error` et `fieldErrors`. */
export interface AdminActionResult {
  ok: boolean;
  error: string | null;
  data: { fieldErrors?: Record<string, string>; conflict?: boolean } | null;
}

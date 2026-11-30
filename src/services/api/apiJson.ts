import { request } from "./transport";
import type { HttpMethod } from "./transport/types";

export interface Result<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

/**
 * Appel JSON authentifié → { ok, data, error } (message d'erreur serveur conservé).
 * @deprecated Préférer les fonctions typées de `@/services/api/endpoints/*`.
 */
export async function apiJson<T = any>(url: string, method: string = "GET", body?: unknown): Promise<Result<T>> {
  const res = await request<T>(method.toUpperCase() as HttpMethod, url, { body });
  return res.ok ? { ok: true, data: res.data as T } : { ok: false, error: res.error || undefined };
}

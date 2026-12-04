/**
 * Couche API — seul point de contact avec le backend (futur serveur Rust).
 * Les features importent d'ici (ou de `@/services/api/endpoints/<domaine>`), jamais `fetch` directement.
 */
import { IS_MOCK_API } from "./config";

export { API_MODE, IS_MOCK_API, type ApiMode } from "./config";
export { request } from "./transport";
export type { ApiResult, ApiRequestOptions, HttpMethod } from "./transport/types";
// Session « httpOnly pur » : aucun jeton n'est exposé au JavaScript (cookies du serveur uniquement).

export { authApi } from "./endpoints/auth";
export { profilesApi, toUserProfile } from "./endpoints/profiles";
export { configApi, healthApi } from "./endpoints/config";
export { catalogApi } from "./endpoints/catalog";
export { uploadsApi } from "./endpoints/uploads";

export * from "./contract/types";

/** Mode démo : remet les données simulées à zéro et ferme la session (sans effet en mode http). */
export async function resetDemoData(): Promise<boolean> {
  if (!IS_MOCK_API) return false;
  const mock = await import("./transport/mock");
  mock.resetDemo();
  return true;
}

export type DemoAccount = {
  label: string;
  fullName: string;
  phone: string;
  pin: string;
  role: string;
  group: "principal" | "attente";
  notes: string;
};

/** Mode démo : comptes TEST (chargés à la demande, jamais inclus en mode http). */
export async function getDemoAccounts(): Promise<DemoAccount[]> {
  if (!IS_MOCK_API) return [];
  const { TEST_ACCOUNTS } = await import("./transport/mock/test-accounts");
  return TEST_ACCOUNTS.map(({ label, fullName, phone, pin, role, group, notes }) => ({
    label,
    fullName,
    phone,
    pin,
    role,
    group,
    notes,
  }));
}

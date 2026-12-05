/**
 * Couche API — seul point de contact avec le backend Rust.
 * Les features importent d'ici (ou de `@/services/api/endpoints/<domaine>`), jamais `fetch` directement.
 */
export { request } from "./transport";
export type { ApiResult, ApiRequestOptions, HttpMethod } from "./transport/types";
// Session « httpOnly pur » : aucun jeton n'est exposé au JavaScript (cookies du serveur uniquement).

export { authApi } from "./endpoints/auth";
export { profilesApi, toUserProfile } from "./endpoints/profiles";
export { configApi, healthApi } from "./endpoints/config";
export { catalogApi } from "./endpoints/catalog";
export { uploadsApi } from "./endpoints/uploads";

export * from "./contract/types";

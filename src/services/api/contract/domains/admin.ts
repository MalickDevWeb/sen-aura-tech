/**
 * Contrat API — domaine f. Administration (comptes, profils, sécurité, Voir comme, visite des espaces, erreurs du
 * site lues chez Sentry).
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types et schémas du domaine : déclarés ici.
 *
 * Règles communes :
 * - Toutes les routes `/api/admin/*` et `GET /api/db/users` : rôle ADMIN (session dont `role` = ADMIN). Une session
 *   « Voir comme » porte le rôle de l'utilisateur consulté : elle n'a donc jamais accès à ces routes.
 * - Un admin ne peut ni changer son propre rôle, ni suspendre / supprimer son propre compte, ni retirer le dernier admin.
 * - Chaque écriture est journalisée (journal d'audit : acteur, action, cible, détail — jamais de PIN en clair).
 * - Corps revalidés côté serveur avec LES MÊMES schémas que les formulaires (ci-dessous) :
 *   400 `{ success:false, error, fieldErrors }` si invalide. Le backend utilise des requêtes SQL paramétrées.
 *
 * « Voir comme » (consultation d'un espace par l'admin) :
 * - `POST /api/admin/view-as/:userId` pose le cookie httpOnly `sat_consultation` (LECTURE SEULE, 15 min :
 *   `{ sub: cible, role: rôle de la cible, readOnly: true, impersonatedBy: id admin }`). Le cookie `sat_session` de
 *   l'admin n'est PAS modifié ; tant que `sat_consultation` est valable, il est prioritaire. Aucun jeton n'est renvoyé :
 *   le navigateur relit ensuite l'état par `GET /api/auth/session`.
 * - Pendant la consultation, toute méthode autre que GET → 403 « Mode consultation » (sauf logout et view-as/stop).
 * - `POST /api/admin/view-as/stop` journalise la fin et efface `sat_consultation` : `sat_session` (admin) reprend.
 */
// Point d'entrée : DTO, schémas et routes rangés dans ./admin/
export type {
  AdminAccountStatus,
  AdminTrashEntityType,
  AdminTrashItemDTO,
  AdminUserDTO,
  AdminProfileDTO,
  SecuritySettingsDTO,
  BlockedIpDTO,
  AuditEntryDTO,
  ViewAsSessionDTO,
  ViewAsStopDTO,
  SpaceType,
  SpaceCandidateDTO,
  SpaceEntryDTO,
  AdminEnrollmentDTO,
  AdminTrainerPayoutDTO,
} from "./admin/dtos";
export { ADMIN_ROLES, AUDIT_ACTION_LABELS } from "./admin/dtos";
export type { SiteErrorPeriod, SiteIssueDTO, SiteIssueLevel, SiteErrorsDTO } from "./admin/site-errors";
export { SITE_ERROR_PERIODS, SITE_ISSUE_LEVELS } from "./admin/site-errors";
export type { AdminUserCreateInput, AdminUserUpdateInput, AdminResetPinInput } from "./admin/schemas";
export {
  PRO_ROLES,
  pathIdSchema,
  adminUserCreateSchema,
  adminUserUpdateSchema,
  adminUserStatusSchema,
  adminResetPinSchema,
  adminProfileStatusSchema,
  PROFILE_ARCHIVED,
  securitySettingsSchema,
  unblockIpSchema,
  providerVerifySchema,
  enrollmentDecisionSchema,
  trainerPayoutProcessSchema,
  academyListQuerySchema,
  auditQuerySchema,
  siteConfigSchema,
} from "./admin/schemas";
export { ADMIN_ENDPOINTS } from "./admin/endpoints";

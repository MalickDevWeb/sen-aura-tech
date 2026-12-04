/**
 * Contrat API — domaine f. Administration (comptes, profils, sécurité, Voir comme, visite des espaces).
 * Fichier propre à ce domaine : chaque route spécifiée ici remplace automatiquement l'entrée « todo »
 * correspondante (même méthode + chemin) dans contract/endpoints.ts. Types et schémas du domaine : déclarés ici.
 *
 * Règles communes :
 * - Toutes les routes `/api/admin/*` et `GET /api/db/users` : rôle ADMIN (jeton dont `role` = ADMIN). Un jeton
 *   « Voir comme » porte le rôle de l'utilisateur consulté : il n'a donc jamais accès à ces routes.
 * - Un admin ne peut ni changer son propre rôle, ni suspendre / supprimer son propre compte, ni retirer le dernier admin.
 * - Chaque écriture est journalisée (journal d'audit : acteur, action, cible, détail — jamais de PIN en clair).
 * - Corps revalidés côté serveur avec LES MÊMES schémas que les formulaires (ci-dessous) :
 *   400 `{ success:false, error, fieldErrors }` si invalide. Le backend utilise des requêtes SQL paramétrées.
 *
 * « Voir comme » (consultation d'un espace par l'admin) :
 * - `POST /api/admin/view-as/:userId` émet un jeton LECTURE SEULE de 15 min `{ sub: cible, role: rôle de la cible,
 *   readOnly: true, impersonatedBy: id admin }`. Le cookie de session de l'admin n'est PAS modifié : le navigateur
 *   garde le jeton admin de côté et envoie le jeton de consultation en `Authorization: Bearer` (prioritaire sur le cookie).
 * - Avec ce jeton, toute méthode autre que GET → 403 « Mode consultation » (sauf logout et view-as/stop).
 * - `POST /api/admin/view-as/stop` (avec le jeton de consultation) journalise la fin et rend un jeton admin neuf.
 */
// Point d'entrée : DTO, schémas et routes rangés dans ./admin/
export type {
  AdminAccountStatus,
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

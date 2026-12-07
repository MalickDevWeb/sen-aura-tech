/** Contrat API, administration : routes des comptes et des profils métier. */
import type { EndpointSpec } from "../../endpoints";
import { F } from "./schemas";
import { ADMIN, E400V, E401, E403, E404 } from "./endpoint-errors";

export const ADMIN_ACCOUNT_ENDPOINTS: EndpointSpec[] = [
  {
    id: "admin.users.list",
    method: "GET",
    path: "/api/db/users",
    auth: ADMIN,
    request: "?role=<UserRole>&q=<texte ≤ 60> (facultatifs)",
    response: "{ users: AdminUserDTO[] } — du plus récent au plus ancien, sans empreinte de PIN",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.create",
    method: "POST",
    path: "/api/admin/users",
    auth: ADMIN,
    request:
      "adminUserCreateSchema { fullName: lettres/espaces/'/- 2–80, phone: n° sénégalais 9 chiffres (70/71/75/76/77/78/33), " +
      "email?: e-mail ≤ 160, role: CLIENT|PROFESSIONAL|FORMATEUR|VENDEUR|AMBASSADOR|ADMIN, region?: texte 2–60 sans HTML/SQL }",
    response:
      "201 { user: AdminUserDTO, initialPin: string } — PIN initial (4 chiffres non triviaux) généré par le serveur, affiché une seule fois",
    errors: [E400V, E401, E403, { status: 409, when: "Téléphone ou e-mail déjà utilisé" }],
    notes:
      "Un rôle pro créé par l'admin est validé d'office (proApproved, profil ACTIVE « Attribué par l'administration »).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.update",
    method: "PUT",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    request:
      "adminUserUpdateSchema { role?, fullName?, email?, region? } (au moins un champ ; mêmes formats qu'à la création)",
    response: "{ user: AdminUserDTO }",
    errors: [
      E400V,
      E401,
      E403,
      { status: 403, when: "Changement de rôle de son propre compte, ou retrait du dernier admin" },
      E404,
      { status: 409, when: "E-mail déjà utilisé" },
    ],
    notes:
      "Passage à un rôle pro (PROFESSIONAL/VENDEUR/FORMATEUR) : compte validé (proApproved, proStatus ACTIF_ABONNE) et profil du rôle " +
      "créé/activé. Passage à CLIENT : statut pro effacé (les profils restent). Journalisé USER_ROLE_CHANGED / USER_UPDATED_BY_ADMIN. " +
      "Un changement de rôle incrémente la sessionVersion du compte : ses sessions ouvertes sont fermées (401).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.delete",
    method: "DELETE",
    path: "/api/admin/users/:id",
    auth: ADMIN,
    request: "{ confirmationPin: 4–6 chiffres }",
    response: "{ success:true } — compte et profils placés dans la corbeille ; restaurables par l'admin",
    errors: [E401, E403, { status: 403, when: "Son propre compte, ou dernier admin" }, E404],
    notes:
      "Déplace le compte et ses profils métier dans la corbeille après vérification du PIN admin. Le compte n'est plus connectable. " +
      "La suppression définitive et la restauration se font depuis la corbeille.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.status",
    method: "PUT",
    path: "/api/admin/users/:phone/status",
    auth: ADMIN,
    request: ":phone = 9 chiffres ; adminUserStatusSchema { status: ACTIVE|PENDING|SUSPENDED }",
    response: "{ user: AdminUserDTO }",
    errors: [E400V, E401, E403, { status: 403, when: "Son propre compte" }, E404],
    notes:
      "ACTIVE : réactive le compte et, pour un rôle pro, le valide (proApproved, ACTIF_ABONNE, profil + abonnement ACTIVE). " +
      "PENDING : remet un compte pro en attente. SUSPENDED : plus aucune connexion ni session valide (sessionVersion " +
      "incrémentée : une réactivation ne rouvre pas les anciennes sessions).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.users.resetPin",
    method: "POST",
    path: "/api/admin/users/reset-pin",
    auth: ADMIN,
    request: "adminResetPinSchema { phone: n° sénégalais, newPin?: 4 chiffres non triviaux (sinon généré) }",
    response: "{ account: AccountDTO, newPin: string }",
    errors: [E400V, E401, E403, { status: 404, when: "Aucun compte pour ce numéro" }],
    notes:
      "Débloque aussi le compte (compteur d'échecs remis à zéro). Journalisé PIN_RESET_BY_ADMIN sans le PIN. " +
      "Révoque les sessions ouvertes du compte (sessionVersion incrémentée).",
    status: "done",
    owner: F,
  },
  {
    id: "nouveau.identite.admin.comptes.rattachements",
    method: "POST",
    path: "/api/v1/identite/admin/comptes/:id/rattachements",
    auth: ADMIN,
    response:
      "{ user: AdminUserDTO, message: string } — compte inchangé ; message « Dossiers en cours de rattachement … »",
    errors: [
      E401,
      E403,
      { status: 403, when: "Membre de l'équipe (non ADMIN) visant un compte ADMIN" },
      { status: 404, when: "Compte introuvable ou anonymisé" },
    ],
    notes:
      "Bouton « Relier ses dossiers » (Comptes & rôles) : candidature et ambassadeur, fiche partenaire et devis déposés sans " +
      "compte avec ce téléphone ou cet e-mail sont reliés au compte en quelques secondes. Jamais automatique à l'inscription " +
      "(le numéro n'y est pas vérifié) : l'admin le fait après avoir vérifié l'identité.",
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.list",
    method: "GET",
    path: "/api/admin/profiles",
    auth: ADMIN,
    response: "{ profiles: AdminProfileDTO[] } — en attente d'abord, puis du plus récent au plus ancien",
    errors: [E401, E403],
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.status",
    method: "PUT",
    path: "/api/admin/profiles/:id/status",
    auth: ADMIN,
    request: "adminProfileStatusSchema { status: ACTIVE|PENDING|SUSPENDED }",
    response: "{ profile: AdminProfileDTO, user: AdminUserDTO }",
    errors: [
      E400V,
      E401,
      E403,
      E404,
      { status: 409, when: "Profil archivé (supprimé par l'admin ou compte anonymisé)" },
    ],
    notes:
      "ACTIVE : profil ACTIVE + dernier abonnement PENDING_PAYMENT/SUSPENDED → ACTIVE (échéance +30 j) ; si c'est le rôle principal " +
      "du compte : proApproved=true, proStatus=ACTIF_ABONNE (l'espace est utilisable dès la connexion suivante) ; un prestataire " +
      "activé reçoit une fiche marketplace (non certifiée) s'il n'en a pas. SUSPENDED : abonnement SUSPENDED, rôle principal → SUSPENDU. " +
      "PENDING : retour en attente (PENDING_PAYMENT, EN_ATTENTE).",
    status: "done",
    owner: F,
  },
  {
    id: "admin.profiles.delete",
    method: "DELETE",
    path: "/api/admin/profiles/:id",
    auth: ADMIN,
    request: "{ confirmationPin: 4–6 chiffres }",
    response: "{} — profil et abonnements déplacés dans la corbeille",
    errors: [E401, E403, E404],
    notes: "Déplace le profil et ses abonnements dans la corbeille après confirmation PIN ; le compte est conservé.",
    status: "done",
    owner: F,
  },
];

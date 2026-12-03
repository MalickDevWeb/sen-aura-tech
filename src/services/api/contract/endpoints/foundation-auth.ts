/** Socle du contrat (figé et simulé) : authentification et profils. */
import type { EndpointSpec } from "../endpoints";
import { E401 } from "./foundation-errors";

export const FOUNDATION_AUTH: EndpointSpec[] = [
  {
    id: "auth.verifyPin",
    method: "POST",
    path: "/api/auth/verify-pin",
    auth: "public",
    request: "{ phone: string (9 chiffres ou +221…), pin: string (4–6 chiffres) }",
    response: "{ account: AccountDTO, token: string } + cookie de session",
    errors: [
      { status: 400, when: "Téléphone ou PIN manquant" },
      { status: 401, when: "PIN incorrect" },
      { status: 403, when: "Compte suspendu, ou bloqué 15 min après 5 échecs" },
      { status: 404, when: "Numéro sans compte (« Ce numéro n'a pas encore de compte configuré. »)" },
    ],
    notes: "Le jeton porte { sub, role, activeProfile, exp }. Le frontend le garde en mémoire uniquement.",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.session",
    method: "GET",
    path: "/api/auth/session",
    auth: "public",
    request: "Cookie de session uniquement",
    response: "SessionDTO { account, token, activeProfile, readOnly?, impersonatedBy?, expiresAt? }",
    errors: [{ status: 401, when: "Pas de cookie ou cookie invalide/expiré (le cookie est alors effacé)" }],
    notes: "Restauration après rechargement : le serveur relit le cookie httpOnly et rend le jeton.",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.logout",
    method: "POST",
    path: "/api/auth/logout",
    auth: "public",
    response: "{}",
    notes: "Efface le cookie de session. Autorisé même en lecture seule.",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.updatePin",
    method: "POST",
    path: "/api/auth/update-pin",
    auth: "user",
    request:
      "pinUpdateSchema : { currentPin: 4 chiffres, newPin: 4 chiffres, pas de suite triviale (1111, 1234…), différent de l'actuel } → 400 + fieldErrors",
    response: "{ message }",
    errors: [
      { status: 400, when: "Champs manquants, format, ou nouveau = ancien" },
      { status: 401, when: "PIN actuel incorrect" },
      E401,
    ],
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.checkUniqueness",
    method: "POST",
    path: "/api/auth/check-uniqueness",
    auth: "public",
    request: "{ phone: string, email?: string }",
    response: "{ available: boolean, isPhoneTaken: boolean, isEmailTaken: boolean }",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.register",
    method: "POST",
    path: "/api/db/users/sync",
    auth: "public",
    request:
      "{ user: { fullName, phone, email?, role, region }, pin } — visiteur ; { user: { id, …champs } } — connecté",
    response:
      "Visiteur : 201 { user: AccountDTO, account: AccountDTO, token } + cookie. Connecté : { user: AccountDTO }",
    errors: [
      { status: 400, when: "Données manquantes / nom absent" },
      { status: 401, when: "Visiteur sans numéro valide ou PIN" },
      { status: 403, when: "Utilisateur non admin modifiant un autre compte" },
      { status: 404, when: "Compte à modifier introuvable" },
      { status: 409, when: "Numéro ou email déjà utilisé (inscription)" },
    ],
    notes:
      "Inscription : rôle demandé accepté parmi CLIENT / PROFESSIONAL / VENDEUR / FORMATEUR (jamais ADMIN ni AMBASSADOR) ; " +
      "un rôle pro démarre EN_ATTENTE (proApproved=false) avec un profil PENDING. Un utilisateur ne modifie que nom / email / région ; " +
      "l'admin peut tout modifier (rôle, statut pro, PIN). Email jamais inventé : vide si non fourni. " +
      "Écart avec l'ancien backend Express : 409 (au lieu de 401) pour un numéro déjà inscrit ; rôle pro conservé (au lieu de forcé CLIENT). " +
      "Nom de route hérité : un futur `POST /api/auth/register` + `PATCH /api/users/:id` serait plus clair.",
    status: "done",
    owner: "socle",
  },
  {
    id: "profiles.list",
    method: "GET",
    path: "/api/profiles",
    auth: "user",
    response: "{ profiles: ProfileRowDTO[] } (profils de l'utilisateur, abonnements du plus récent au plus ancien)",
    errors: [E401],
    status: "done",
    owner: "socle",
  },
  {
    id: "profiles.requestActivation",
    method: "POST",
    path: "/api/profiles",
    auth: "user",
    request:
      "ProfileActivationRequestDTO { profile: { profileType: VENDEUR|PROFESSIONAL|FORMATEUR|AMBASSADOR, … }, subscription: { planId, planName, … } }",
    response: "201 { profile: ProfileRowDTO, subscription: ProfileSubscriptionRowDTO }",
    errors: [{ status: 400, when: "CLIENT/ADMIN, type inconnu, formule invalide" }, E401],
    notes:
      "Le profil reste PENDING et l'abonnement PENDING_PAYMENT jusqu'à validation par l'admin (jamais de faux « payé »).",
    status: "done",
    owner: "socle",
  },
  {
    id: "profiles.switch",
    method: "POST",
    path: "/api/profiles/:id/switch",
    auth: "user",
    request: ":id = id d'un profil de l'utilisateur, ou \"CLIENT\", ou le rôle principal du compte",
    response: "{ activeProfile: ProfileType, profile: ProfileRowDTO | null, token } + cookie mis à jour",
    errors: [{ status: 403, when: "Profil d'un autre utilisateur, non ACTIVE ou sans abonnement ACTIVE/TRIAL" }, E401],
    notes: "Le nouveau jeton porte role = activeProfile = profil choisi ; la session rechargée garde ce profil.",
    status: "done",
    owner: "socle",
  },
];

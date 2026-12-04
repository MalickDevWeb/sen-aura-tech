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
    response: "{ account: AccountDTO } + cookie httpOnly sat_session (7 jours)",
    errors: [
      { status: 400, when: "Téléphone ou PIN manquant" },
      { status: 401, when: "PIN incorrect" },
      { status: 403, when: "Compte suspendu, ou bloqué 15 min après 5 échecs" },
      { status: 404, when: "Numéro sans compte (« Ce numéro n'a pas encore de compte configuré. »)" },
    ],
    notes:
      "Aucun jeton dans la réponse : la session { sub, role, activeProfile, sessionVersion, exp } est portée par le cookie " +
      "httpOnly sat_session, invisible du JavaScript. Mode http : en-tête Origin autorisé requis (sinon 403 « Origine de la " +
      "requête non autorisée. », protection CSRF).",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.session",
    method: "GET",
    path: "/api/auth/session",
    auth: "public",
    request: "Cookies httpOnly uniquement : sat_consultation s'il existe (et est valable), sinon sat_session",
    response: "SessionDTO { account, activeProfile, readOnly, impersonatedBy, expiresAt }",
    errors: [
      {
        status: 401,
        when: "« Aucune session active. » : pas de cookie, cookie expiré ou session révoquée (le cookie est alors effacé)",
      },
    ],
    notes:
      "Source de l'état de session du navigateur (rechargement, après « Voir comme » démarrer / terminer). Aucun jeton " +
      "rendu. Révocation : la sessionVersion du compte (PIN changé ou réinitialisé, suspension, suppression, changement " +
      "de rôle) invalide les sessions existantes.",
    status: "done",
    owner: "socle",
  },
  {
    id: "auth.logout",
    method: "POST",
    path: "/api/auth/logout",
    auth: "public",
    response: "{}",
    notes: "Efface les cookies sat_session ET sat_consultation. Autorisé même en lecture seule.",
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
    response: "{ message } + cookie sat_session réémis (nouvelle sessionVersion)",
    errors: [
      { status: 400, when: "Champs manquants, format, ou nouveau = ancien" },
      { status: 401, when: "PIN actuel incorrect" },
      E401,
    ],
    notes:
      "Incrémente la sessionVersion du compte : ses sessions sur les autres appareils sont fermées (401) ; celle de cet " +
      "appareil est réémise (le cookie sat_session est reposé), l'utilisateur reste connecté.",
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
      "{ user: { fullName, phone, email?, role, region }, pin, referrerCode? } — visiteur ; { user: { id, …champs } } — connecté",
    response:
      "Visiteur : 201 { user: AccountDTO, account: AccountDTO, referrerAccepted? } + cookie httpOnly sat_session. Connecté : { user: AccountDTO }",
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
      "l'admin peut tout modifier (rôle, statut pro, PIN ; un changement de rôle ou de PIN révoque les sessions du compte). " +
      "Email jamais inventé : vide si non fourni. " +
      "Écart avec l'ancien backend Express : 409 (au lieu de 401) pour un numéro déjà inscrit ; rôle pro conservé (au lieu de forcé CLIENT). " +
      "Nom de route hérité : un futur `POST /api/auth/register` + `PATCH /api/users/:id` serait plus clair. " +
      "Parrainage (M12) : referrerCode = matricule mémorisé depuis un lien ?amb= (rogné, majuscules, 5–30 A-Z 0-9 -, mal formé = ignoré " +
      "sans erreur), jamais enregistré sur le compte ; ambassadeur actif → prospect « Parrainage inscription » (aucune commission). " +
      "Écart signalé : `referrerAccepted` n'est pas dans la sortie du contrat v1 (le faux serveur le renvoie si un code est envoyé).",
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
    errors: [
      { status: 400, when: "CLIENT/ADMIN, type inconnu, formule invalide" },
      E401,
      { status: 409, when: "Une demande d'abonnement est déjà en attente de paiement pour ce profil." },
      {
        status: 422,
        when: "Essai demandé sans jours d'essai ou déjà utilisé pour ce type de profil (L'essai gratuit n'est pas disponible pour cette formule.)",
      },
    ],
    notes:
      "Le profil reste PENDING et l'abonnement PENDING_PAYMENT jusqu'au paiement confirmé (objet SUBSCRIPTION) ou à la validation par l'admin (jamais de faux « payé »). Essai (paymentMethod FREE) : prix 0, aucun paiement ; l'essai démarre (TRIAL) quand l'admin valide le profil.",
    status: "done",
    owner: "socle",
  },
  {
    id: "profiles.switch",
    method: "POST",
    path: "/api/profiles/:id/switch",
    auth: "user",
    request: ":id = id d'un profil de l'utilisateur, ou \"CLIENT\", ou le rôle principal du compte",
    response: "{ activeProfile: ProfileType, profile: ProfileRowDTO | null } + cookie sat_session remplacé",
    errors: [{ status: 403, when: "Profil d'un autre utilisateur, non ACTIVE ou sans abonnement ACTIVE/TRIAL" }, E401],
    notes:
      "La nouvelle session (cookie) porte role = activeProfile = profil choisi ; la session rechargée garde ce profil.",
    status: "done",
    owner: "socle",
  },
];

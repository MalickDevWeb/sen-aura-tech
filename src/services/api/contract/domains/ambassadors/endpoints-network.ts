/** Contrat API, domaine e : candidatures, fiche ambassadeur, annuaire et vérification du matricule. */
import type { EndpointSpec } from "../../endpoints";
import { E401, E403_ADMIN, OWNER } from "./endpoint-common";

export const AMBASSADORS_NETWORK_ENDPOINTS: EndpointSpec[] = [
  {
    id: "ambassadors.apply",
    method: "POST",
    path: "/api/ambassadors/apply",
    auth: "public",
    request:
      "ambassadorApplySchema : { fullName (lettres/espaces/'/-, 2–80), email (≤160), phone (8–15 chiffres, + facultatif), country (2–60), city (2–80), profession (2–120), experience (10–3000), skills?: ≤15 × 1–40 car., contactDomains: 1–12 × ≤60, socialNetworks?: Record<≤20, ≤300>, motivation (20–3000), cvUrl? / linkedinUrl? / portfolioUrl? / githubUrl? / avatarUrl? (https://, ≤500) } — textes sans HTML/script ni séquence SQL, caractères de contrôle retirés",
    response: "{ application: AmbassadorApplicationDTO (status EN_ATTENTE, sans matricule), message }",
    errors: [
      { status: 400, when: "Champ invalide : corps { error, fieldErrors: { champ: message } }" },
      {
        status: 409,
        when: "Une candidature EN_ATTENTE / VALIDE / SUSPENDU existe déjà pour ce téléphone ou cet email",
      },
    ],
    notes:
      "Route ouverte. Si une session est présente, la candidature est rattachée au compte (userId). status, ambassadorCode et userId du corps sont ignorés.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.applications.list",
    method: "GET",
    path: "/api/ambassadors/applications",
    auth: ["ADMIN"],
    response:
      "{ applications: AmbassadorApplicationDTO[] } (plus récentes d'abord ; inclut validatedAt et le matricule des validées)",
    errors: [E401, E403_ADMIN],
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.applications.status",
    method: "POST",
    path: "/api/ambassadors/applications/:id/status",
    auth: ["ADMIN"],
    request:
      "applicationDecisionSchema : { status: 'VALIDE' | 'REFUSE' | 'COMPLEMENT_DEMANDE' | 'SUSPENDU', ambassadorCode? (A-Z 0-9 -, 4–24, majuscules), tier?: BRONZE|SILVER|GOLD|ELITE, commissionRatePercent? (entier 1–100), feedbackNotes? (≤1000 ; ≥5 obligatoire pour REFUSE / SUSPENDU) }",
    response: "{ application: AmbassadorApplicationDTO, message }",
    errors: [
      {
        status: 400,
        when: "Statut inconnu, matricule mal formé (lettres, chiffres, tirets ; 4–24), taux hors 1–100, motif de refus/suspension manquant",
      },
      E401,
      E403_ADMIN,
      { status: 404, when: "Candidature introuvable" },
      {
        status: 409,
        when: "Matricule déjà attribué à un autre ambassadeur, ou transition interdite (ex. refuser un ambassadeur validé : utiliser SUSPENDU)",
      },
      {
        status: 409,
        when: "AmbassadeurArchive — VALIDE sur un ambassadeur archivé (compte supprimé) : « Cet ambassadeur a supprimé son compte : il ne peut plus être réactivé. »",
      },
    ],
    notes:
      "VALIDE : attribue le matricule (fourni, sinon le suivant SAT-AMB-NNNN), le palier et le taux ; rattache le compte par téléphone puis email ; une réactivation (SUSPENDU → VALIDE) conserve le matricule. " +
      "SUSPENDU (depuis VALIDE) : la carte et le QR code s'affichent « inactif » à la vérification et l'espace est fermé. Journalisé (auditLog).",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.applications.trash",
    method: "DELETE",
    path: "/api/ambassadors/applications/:id",
    auth: ["ADMIN"],
    request: "{ confirmationPin: 4 chiffres }",
    response: "{ message } — candidature déplacée dans la corbeille, restauration possible",
    errors: [E401, E403_ADMIN, { status: 404, when: "Candidature introuvable" }],
    status: "done",
    owner: OWNER,
  },
  {
    id: "nouveau.ambassadeurs.completerCandidature",
    method: "POST",
    path: "/api/v1/ambassadeurs/moi/candidature/complement",
    auth: "user",
    request:
      "ambassadorComplementSchema : { complementMessage (5–2000), experience? (10–3000), motivation? (20–3000), skills?: ≤15 × 1–40 car., cvUrl? / linkedinUrl? / portfolioUrl? / githubUrl? / avatarUrl? (https://, ≤500) } — les champs facultatifs remplacent ceux du dépôt",
    response:
      "{ application: AmbassadorApplicationDTO (status EN_ATTENTE), message: « Complément envoyé : votre candidature est de nouveau en cours d'étude. » }",
    errors: [
      { status: 400, when: "Champ invalide : corps { error, fieldErrors: { champ: message } }" },
      E401,
      { status: 403, when: "Jeton « Voir comme » (écriture)" },
      { status: 404, when: "Aucune candidature d'ambassadeur n'est associée à votre compte." },
      {
        status: 409,
        when: "Aucun complément n'est demandé sur votre candidature. (candidature qui n'est pas COMPLEMENT_DEMANDE)",
      },
    ],
    notes:
      "CompleterCandidature : COMPLEMENT_DEMANDE → EN_ATTENTE, la candidature retourne dans la file de l'admin. Candidature du compte (userId, sinon même téléphone). Journalisé (ambassador.application.complement).",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.me",
    method: "GET",
    path: "/api/ambassadors/me",
    auth: "user",
    response: "{ ambassador: AmbassadorMeDTO }",
    errors: [
      E401,
      {
        status: 404,
        when: "Pas (encore) ambassadeur validé : corps { error, applicationStatus: statut de la candidature | null }",
      },
    ],
    notes: "Lu par l'espace ambassadeur pour obtenir SON matricule (et construire son lien / QR code).",
    status: "done",
    owner: OWNER,
  },
  {
    id: "nouveau.ambassadeurs.moi.photo",
    method: "PUT",
    path: "/api/v1/ambassadeurs/moi/photo",
    auth: "user",
    request:
      "{ photoUrl: string | null } — adresse commençant par https://res.cloudinary.com/ (photo recadrée, déposée dans sen_aura_avatars) ; null ou vide retire la photo",
    response: "{ ambassador: AmbassadorMeDTO } — même forme que GET /api/ambassadors/me (photoUrl à jour)",
    errors: [
      {
        status: 400,
        when: "fieldErrors.photoUrl = « La photo doit être envoyée depuis le site (adresse Cloudinary). »",
      },
      E401,
      { status: 403, when: "Jeton « Voir comme » (écriture), ou compte qui n'est pas ambassadeur (NonAmbassadeur)" },
      { status: 404, when: "Matricule suspendu" },
    ],
    notes:
      "Bouton « Ajouter / Changer ma photo » de la carte (espace ambassadeur → Mon profil) : la photo recadrée est d'abord envoyée sur Cloudinary, puis son adresse est enregistrée ici. Elle s'affiche au recto, sur la fiche (GET /api/ambassadors/me) et sur la carte publique vérifiée.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.directory",
    method: "GET",
    path: "/api/ambassadors/directory",
    auth: "public",
    response: "{ ambassadors: AmbassadorPublicCardDTO[] } — ambassadeurs actifs (48 au plus), les plus anciens d'abord",
    notes:
      "Page « Partenaires & écosystème » (section Nos ambassadeurs). Mêmes champs publics que la carte vérifiée : jamais téléphone ni e-mail.",
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.verify",
    method: "GET",
    path: "/api/ambassadors/verify/:code",
    auth: "public",
    request: "matricule (matriculeSchema : A-Z 0-9 -, 4–24, insensible à la casse ; formulaire ambassadorVerifySchema)",
    response:
      "{ ambassador: AmbassadorPublicCardDTO } — nom, initiales/photo, ville, matricule, actif ; jamais téléphone ni email",
    errors: [{ status: 404, when: "Aucun ambassadeur pour ce matricule (« Ambassadeur introuvable »)" }],
    notes:
      "Anti-fraude : ouvert par le QR code / lien `/ambassadeurs?amb=<MATRICULE>` (ancien format /?tab=ambassadeur&amb= accepté). Matricule insensible à la casse. " +
      "Un ambassadeur suspendu renvoie 200 avec active=false (carte « inactif »). Le frontend appelle aussi cette route quand un visiteur arrive sur n'importe quelle page avec `?amb=` : il ne mémorise le parrain (stockage « sat_referrer », 30 jours) que si active=true.",
    status: "done",
    owner: OWNER,
  },
];

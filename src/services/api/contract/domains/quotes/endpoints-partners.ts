/** Contrat API, domaine a : routes de la communauté et des partenaires. */
import type { EndpointSpec } from "../../endpoints";
import { E400, E401, E403_ROLE, spec } from "./endpoint-common";

export const COMMUNITY_PARTNERS_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Partenaires (dépôt de CV : ../recrutement/endpoints.ts) ---------------- */
  spec({
    id: "partners.apply",
    method: "POST",
    path: "/api/partners/apply",
    auth: "public",
    request:
      "PartnerApplyInput { name lettres 2–80, email, phone sénégalais, company? ≤ 120, city ≤ 60, domain ≤ 60, motivation? ≤ 2000 }",
    response: "201 { partnerId } — fiche partenaire EN_ATTENTE (validée par l'admin)",
    errors: [
      E400,
      {
        status: 409,
        when: "Une candidature EN_ATTENTE ou un partenariat VALIDE existe déjà pour ce téléphone ou cet e-mail",
      },
    ],
    notes:
      "Pas de rôle PARTENAIRE : un partenaire est un compte (CLIENT en général) relié à une fiche partenaire (userId) — rattachée à la session si présente.",
  }),
  spec({
    id: "partners.me",
    method: "GET",
    path: "/api/partners/me",
    auth: "user",
    response: "{ partner: PartnerDTO }",
    errors: [E401, { status: 404, when: "Aucune fiche partenaire liée à ce compte" }],
  }),
  spec({
    id: "partners.projects",
    method: "GET",
    path: "/api/partners/projects",
    auth: "user",
    request: "Admin uniquement : ?partnerId= pour filtrer",
    response: "{ projects: PartnerProjectDTO[] }",
    errors: [E401, { status: 404, when: "Aucune fiche partenaire liée à ce compte" }],
    notes: "Cloisonnement : le partenaire ne voit QUE les projets de sa fiche ; admin : tous (ou ceux de partnerId).",
  }),
  spec({
    id: "partners.stats",
    method: "GET",
    path: "/api/partners/stats",
    auth: "user",
    request: "Admin : ?partnerId= obligatoire",
    response: "{ stats: PartnerStatsDTO }",
    errors: [E401, { status: 400, when: "Admin sans partnerId" }, { status: 404, when: "Aucune fiche partenaire" }],
    notes:
      "Commission acquise quand le projet est PAYE (client a payé) ; LIVRE = en attente ; EN_COURS = prévisionnel. availableFCFA = acquis − (versé + demandé).",
  }),
  spec({
    id: "partners.payouts",
    method: "GET",
    path: "/api/partners/payouts",
    auth: "user",
    response: "{ payouts: PartnerPayoutDTO[] }",
    errors: [E401, { status: 404, when: "Aucune fiche partenaire" }],
    notes: "Partenaire : ses retraits ; admin : tous.",
  }),
  spec({
    id: "partners.requestPayout",
    method: "POST",
    path: "/api/partners/payouts/request",
    auth: "user",
    request:
      "PartnerPayoutRequestInput { amountFCFA entier 5 000–50 000 000, method ∈ WAVE | ORANGE_MONEY | VIREMENT, phone sénégalais }",
    response:
      "201 { payout: PartnerPayoutDTO } — EN_ATTENTE (versement effectué par l'admin, jamais « payé » d'office)",
    errors: [
      E400,
      E401,
      { status: 403, when: "Fiche partenaire non validée ; lecture seule" },
      { status: 404, when: "Aucune fiche partenaire" },
      { status: 409, when: "Montant supérieur au disponible, ou une demande est déjà EN_ATTENTE" },
    ],
  }),
  spec({
    id: "partners.verify",
    method: "GET",
    path: "/api/partners/verify/:partnerId",
    auth: "public",
    request: "partnerVerifySchema : partnerId = PART-[A-Z0-9-]{3,20} (majuscules)",
    response:
      "{ partner: PartnerPublicCardDTO } — fiche publique (jamais de téléphone ni d'e-mail) ; active = statut VALIDE",
    errors: [{ status: 404, when: "Numéro inconnu, invalide, partenaire en attente ou refusé" }],
    notes:
      "Ouverte par le QR code du badge partenaire (/ecosysteme?partenaire=<ID>, ancien format /?tab=ecosystem&partenaire=<ID> accepté). SUSPENDU → active=false (carte non valable).",
  }),
  spec({
    id: "partners.directory",
    method: "GET",
    path: "/api/partners/directory",
    auth: "public",
    request: "",
    response: "{ partners: PartnerPublicCardDTO[] } — partenaires actifs (48 au plus), les plus anciens d'abord",
    errors: [],
    notes:
      "Annuaire public des partenaires validés sur « Partenaires & écosystème » (jamais de téléphone ni d'e-mail).",
  }),
  spec({
    id: "partners.list",
    method: "GET",
    path: "/api/partners",
    auth: ["ADMIN"],
    response: "{ partners: PartnerDTO[] }",
    errors: [E401, E403_ROLE],
  }),
  spec({
    id: "partners.status",
    method: "PUT",
    path: "/api/partners/:id/status",
    auth: ["ADMIN"],
    request: "{ status: EN_ATTENTE | VALIDE | REFUSE | SUSPENDU } (VALIDE enregistre validatedAt la première fois)",
    response: "{ partner: PartnerDTO }",
    errors: [
      E400,
      E401,
      E403_ROLE,
      { status: 404, when: "Fiche introuvable" },
      {
        status: 409,
        when: "Fiche anonymisée (compte supprimé) : « Cette fiche a été anonymisée (compte supprimé) et ne peut plus changer. »",
      },
    ],
    notes:
      "Fiche anonymisée : anonymizedAt renseigné, contact effacé, statut SUSPENDU définitif (affichée « Compte supprimé »).",
  }),
];

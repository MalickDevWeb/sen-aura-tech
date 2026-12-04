/**
 * Contrat API — barèmes datés de l'administration (routes v1, accès ADMIN seulement).
 * Six barèmes, même mécanique : GET = historique (plus récentes d'abord), POST = nouvelle version (201).
 * Données et schémas : ./baremes.schemas.ts. Écran : Administration → Paramètres → Barèmes.
 */
import type { EndpointSpec } from "../endpoints";
import { SCALE_MESSAGES } from "./baremes.schemas";

export * from "./baremes.schemas";

const OWNER = "f-admin" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = { status: 403, when: "Rôle autre qu'ADMIN, ou jeton « Voir comme » : Accès réservé à ce type de compte." };

const VERSIONS_NOTE =
  "Ajout seul : la version précédente est fermée (validTo = validFrom de la nouvelle) ; jamais rétroactif " +
  "(validFrom absent = maintenant) ; une version qui commence avant la dernière publiée est refusée (409). " +
  "Les éléments déjà créés gardent la valeur figée de leur version.";

interface ScaleRoutes {
  /** Identifiants du contrat backend (lecture, publication). */
  ids: [string, string];
  path: string;
  dto: string;
  /** Champ de la réponse : liste (GET) et version publiée (POST). */
  many: string;
  one: string;
  request: string;
  messages: { invalid: string; conflict: string; past: string };
  listQuery?: string;
  extraErrors?: { status: number; when: string }[];
}

function scaleRoutes(s: ScaleRoutes): EndpointSpec[] {
  const base = { auth: ["ADMIN"] as EndpointSpec["auth"], status: "done" as const, owner: OWNER, path: s.path };
  return [
    {
      ...base,
      id: s.ids[0],
      method: "GET",
      request: s.listQuery,
      response: `{ ${s.many}: ${s.dto}[] } — versions en vigueur, futures et passées, plus récentes d'abord`,
      errors: [E401, E403],
    },
    {
      ...base,
      id: s.ids[1],
      method: "POST",
      request: s.request,
      response: `201 { ${s.one}: ${s.dto} }`,
      errors: [
        { status: 400, when: `${s.messages.invalid} (+ fieldErrors)` },
        E401,
        E403,
        ...(s.extraErrors ?? []),
        { status: 409, when: s.messages.conflict },
        { status: 422, when: `validFrom dans le passé : ${s.messages.past}` },
      ],
      notes: VERSIONS_NOTE,
    },
  ];
}

export const BAREMES_ENDPOINTS: EndpointSpec[] = [
  ...scaleRoutes({
    ids: ["nouveau.paiements.listerBaremesReversement", "nouveau.paiements.publierBaremeReversement"],
    path: "/api/v1/paiements/admin/baremes-reversement",
    dto: "BaremeReversementDTO",
    many: "baremes",
    one: "bareme",
    listQuery: "?origin= ACADEMY | PRESTATIONS | AMBASSADEURS | PARTENAIRES (absent = toutes)",
    request:
      "baremeReversementSchema { origin, minimumFCFA ≥ 1, maximumFCFA ≥ minimum, singlePending? (faux par défaut), validFrom? }",
    messages: SCALE_MESSAGES.reversement,
  }),
  ...scaleRoutes({
    ids: ["nouveau.academy.listerBaremeAcademys", "nouveau.academy.publierBaremeAcademy"],
    path: "/api/v1/academy/admin/baremes-academy",
    dto: "BaremeAcademyDTO",
    many: "baremes",
    one: "bareme",
    request: "baremeAcademySchema { trainerPercent 0–100 (part formateur des inscriptions payées), validFrom? }",
    messages: SCALE_MESSAGES.standard,
  }),
  ...scaleRoutes({
    ids: ["nouveau.ambassadeurs.listerBaremeCommissions", "nouveau.ambassadeurs.publierBaremeCommission"],
    path: "/api/v1/ambassadeurs/admin/baremes-commission",
    dto: "BaremeCommissionDTO",
    many: "baremes",
    one: "bareme",
    request:
      "baremeCommissionSchema { tiers: 1–10 × { minFCFA, ratePercent 1–100 } (premier seuil 0, seuils croissants), defaultAmbassadorRate 1–100, validFrom? }",
    messages: SCALE_MESSAGES.standard,
  }),
  ...scaleRoutes({
    ids: ["nouveau.partenaires.listerBaremePartenaires", "nouveau.partenaires.publierBaremePartenaire"],
    path: "/api/v1/partenaires/admin/baremes-partenaire",
    dto: "BaremePartenaireDTO",
    many: "baremes",
    one: "bareme",
    request: "baremePartenaireSchema { tiers: 1–10 × { minFCFA, ratePercent 1–100 } (premier seuil 0), validFrom? }",
    messages: SCALE_MESSAGES.standard,
  }),
  ...scaleRoutes({
    ids: ["nouveau.documents.listerBaremesFiscaux", "nouveau.documents.publierBaremeFiscal"],
    path: "/api/v1/documents/admin/baremes-fiscaux",
    dto: "BaremeFiscalDTO",
    many: "baremes",
    one: "bareme",
    request:
      "baremeFiscalSchema { validFrom (obligatoire), vatRate 0–100, eurRateFCFA > 0, usdRateFCFA > 0 (6 décimales au plus) }",
    messages: SCALE_MESSAGES.fiscal,
  }),
  ...scaleRoutes({
    ids: ["nouveau.abonnements.listerTarifsFormules", "nouveau.abonnements.publierTarifFormule"],
    path: "/api/v1/abonnements/admin/tarifs-formules",
    dto: "TarifFormuleDTO",
    many: "tariffs",
    one: "tariff",
    listQuery: "?planId= (absent = toutes les formules)",
    request:
      "tarifFormuleSchema { planId (formule du catalogue), priceMonthlyFCFA ≥ 0, priceYearlyFCFA ≥ 0, trialDays 0–365, validFrom? }",
    messages: SCALE_MESSAGES.tarif,
    extraErrors: [{ status: 404, when: SCALE_MESSAGES.tarif.unknownPlan }],
  }),
];

/**
 * Contrat API — Partenaires, routes nouvelles du backend Rust (`/api/v1/partenaires/...`).
 * Référence : api/contracts/v1/partenaires.yaml (ids `nouveau.partenaires.projets.creer` et `.statut`).
 *
 * L'administration enregistre les projets apportés par un partenaire VALIDE puis les fait avancer
 * EN_COURS → LIVRE → PAYE, ou EN_COURS → ANNULE (règle du domaine : @/domains/partenaires). Un projet PAYE rend la commission acquise :
 * elle entre dans le solde disponible du partenaire (GET /api/partners/stats). Le partenaire voit ses projets dans
 * son espace (GET /api/partners/projects).
 *
 * Les schémas zod ci-dessous sont LA règle de validation : formulaire de l'admin ET serveur.
 */
import type { EndpointSpec } from "../endpoints";
import { amountFCFA, oneOf, shortText, z } from "@/shared/validation";

const OWNER = "a-devis-contact-communaute-partenaires-documents-ia" as const;
const E401 = { status: 401, when: "Pas de session valide" };
const E403 = { status: 403, when: "Rôle autre qu'ADMIN, ou jeton « Voir comme »" };

export const PARTNER_PROJECT_LIMITS = { maxAmountFCFA: 5_000_000_000 } as const;

const optional = <T extends z.ZodTypeAny>(schema: T) =>
  z.union([z.literal("").transform(() => undefined), schema]).optional();

/** POST /api/v1/partenaires/admin/projets — commission absente = barème partenaire. */
export const partnerProjectCreateSchema = z
  .object({
    partnerId: z
      .string({ message: "Le partenaire est obligatoire." })
      .trim()
      .regex(/^[A-Za-z0-9-]{3,40}$/, "Le partenaire n'est pas valide."),
    title: shortText("L'intitulé du projet", { min: 2, max: 120 }),
    clientName: shortText("Le client", { min: 2, max: 120 }),
    amountFCFA: amountFCFA("Le montant du projet", { min: 1, max: PARTNER_PROJECT_LIMITS.maxAmountFCFA }),
    commissionFCFA: optional(amountFCFA("La commission", { min: 0, max: PARTNER_PROJECT_LIMITS.maxAmountFCFA })),
  })
  .refine((v) => v.commissionFCFA === undefined || v.commissionFCFA <= v.amountFCFA, {
    path: ["commissionFCFA"],
    message: "La commission ne peut pas dépasser le montant du projet.",
  });
export type PartnerProjectCreateInput = z.input<typeof partnerProjectCreateSchema>;

/** PUT /api/v1/partenaires/admin/projets/:id/statut */
export const partnerProjectStatusSchema = z.object({
  status: oneOf(["LIVRE", "PAYE", "ANNULE"] as const, "Le statut"),
});
export type PartnerProjectStatusInput = z.input<typeof partnerProjectStatusSchema>;

const spec = (e: Omit<EndpointSpec, "status" | "owner">): EndpointSpec => ({ ...e, status: "done", owner: OWNER });

export const PARTENAIRES_V1_ENDPOINTS: EndpointSpec[] = [
  spec({
    id: "nouveau.partenaires.projets.creer",
    method: "POST",
    path: "/api/v1/partenaires/admin/projets",
    auth: ["ADMIN"],
    request:
      "partnerProjectCreateSchema { partnerId, title 2–120, clientName 2–120, amountFCFA 1–5 000 000 000, commissionFCFA? ≤ amountFCFA (absent = barème partenaire) }",
    response: "201 { project: PartnerProjectDTO } — statut EN_COURS, référence PPRJ-AAAA-NNNN",
    errors: [
      { status: 400, when: "Champ invalide : `{ error, fieldErrors }` (un message par champ)" },
      E401,
      E403,
      { status: 404, when: "Fiche partenaire introuvable." },
      { status: 409, when: "Ce partenaire n'est pas validé : impossible de lui rattacher un projet." },
    ],
    notes:
      "Journalisé (PARTNER_PROJECT_CREATED). Barème : 10 % < 100 000, 12 % < 500 000, 15 % < 1 000 000, 20 % à partir de 1 000 000 (arrondi inférieur).",
  }),
  spec({
    id: "nouveau.partenaires.projets.statut",
    method: "PUT",
    path: "/api/v1/partenaires/admin/projets/:id/statut",
    auth: ["ADMIN"],
    request: "partnerProjectStatusSchema { status: LIVRE | PAYE | ANNULE }",
    response: "{ project: PartnerProjectDTO }",
    errors: [
      { status: 400, when: "Le statut n'est pas valide." },
      E401,
      E403,
      { status: 404, when: "Projet introuvable." },
      {
        status: 409,
        when: "Ce changement de statut n'est pas permis pour ce projet. (EN_COURS → LIVRE → PAYE ; EN_COURS → ANNULE)",
      },
    ],
    notes:
      "PAYE rend la commission acquise (solde disponible du partenaire) ; ANNULE abandonne la commission prévisionnelle. " +
      "Projets d'origine devis : créés à l'acceptation du devis (code partenaire retenu), annulés avec le devis. " +
      "Journalisé (PARTNER_PROJECT_STATUS).",
  }),
];

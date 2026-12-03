/**
 * Contrat API — Prestations, routes nouvelles du backend Rust (`/api/v1/prestations/...`).
 * Référence : api/contracts/v1/prestations.yaml (id `nouveau.prestations.admin.missions.publier`).
 *
 * L'administration publie une mission pour les prestataires : ouverte à toute une spécialité, ou adressée à une
 * fiche précise (demande directe). Elle peut partir d'un devis accepté (devisId) : les champs absents sont alors
 * repris du devis (client, intitulé, description, région, adresse). La mission apparaît ensuite dans la liste
 * « Demandes disponibles » des prestataires concernés (GET /api/pro/missions), au statut DISPONIBLE.
 *
 * Le schéma zod ci-dessous est LA règle de validation : formulaire de l'admin ET serveur.
 */
import type { EndpointSpec } from "../endpoints";
import { amountFCFA, futureDate, longText, oneOf, personName, phoneSN, shortText, z } from "@/shared/validation";
import { PRO_CATEGORIES } from "./workspace/dtos";

const OWNER = "d-client-prestataire" as const;

/** Référence technique facultative (devis, compte, fiche) : lettres, chiffres, « . _ - ». */
const optRef = (label: string) =>
  z
    .union([
      z.literal("").transform(() => undefined),
      z
        .string()
        .trim()
        .regex(/^[A-Za-z0-9._-]{1,80}$/, `${label} n'est pas valide.`),
    ])
    .optional();

export const MISSION_PUBLISH_LIMITS = { maxRewardFCFA: 100_000_000 } as const;

/** POST /api/v1/prestations/admin/missions */
export const missionPublishSchema = z.object({
  devisId: optRef("Le devis"),
  category: oneOf(PRO_CATEGORIES, "La spécialité"),
  title: shortText("L'intitulé", { min: 2, max: 150 }),
  description: longText("La description", { min: 10, max: 3000 }),
  clientId: optRef("Le compte client"),
  clientName: personName("Le nom du client"),
  clientPhone: phoneSN("Le téléphone du client"),
  region: shortText("La région", { min: 2, max: 60 }),
  address: shortText("L'adresse", { min: 5, max: 200 }),
  rewardFCFA: amountFCFA("La rémunération", { min: 0, max: MISSION_PUBLISH_LIMITS.maxRewardFCFA }),
  scheduledDate: futureDate("La date d'intervention"),
  proId: optRef("Le prestataire"),
});
export type MissionPublishInput = z.input<typeof missionPublishSchema>;
export type MissionPublishData = z.output<typeof missionPublishSchema>;

export const PRESTATIONS_V1_ENDPOINTS: EndpointSpec[] = [
  {
    id: "nouveau.prestations.admin.missions.publier",
    method: "POST",
    path: "/api/v1/prestations/admin/missions",
    auth: ["ADMIN"],
    request:
      "missionPublishSchema { devisId?, category, title 2–150, description 10–3000, clientId?, clientName, clientPhone, region 2–60, address 5–200, rewardFCFA 0–100 000 000, scheduledDate (aujourd'hui ou plus tard), proId? }",
    response: "201 { mission: ProMissionDTO } — statut DISPONIBLE (ouverte, ou directe si proId)",
    errors: [
      { status: 400, when: "Champ invalide : `{ error, fieldErrors }` (un message par champ)" },
      { status: 401, when: "Pas de session valide" },
      { status: 403, when: "Rôle autre qu'ADMIN, ou jeton « Voir comme »" },
      { status: 404, when: "Devis introuvable (devisId inconnu ou non accepté) / Ce professionnel est introuvable." },
      { status: 422, when: "Mission hors de la spécialité de ce prestataire." },
    ],
    notes:
      "Avec devisId, les champs absents sont repris du devis accepté. Mission directe : visible du seul prestataire destinataire ; ouverte : de tous les prestataires de la spécialité. Audit ADMIN_MISSION_PUBLISHED.",
    status: "done",
    owner: OWNER,
  },
];

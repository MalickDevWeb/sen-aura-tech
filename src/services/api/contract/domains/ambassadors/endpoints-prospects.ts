/** Contrat API, domaine e : prospects des ambassadeurs. */
import type { EndpointSpec } from "../../endpoints";
import { E401, E403_ADMIN, E403_AMB, OWNER, SCOPE } from "./endpoint-common";

export const AMBASSADORS_PROSPECTS_ENDPOINTS: EndpointSpec[] = [
  {
    id: "ambassadors.prospects.mine",
    method: "GET",
    path: "/api/ambassadors/prospects/:ambassadorCode",
    auth: "user",
    response: "{ prospects: AmbassadorProspectDTO[] }",
    errors: [E401, E403_AMB, { status: 403, when: "Matricule de l'URL différent de celui de la session (non admin)" }],
    notes: `${SCOPE} Admin : filtre par matricule.`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.list",
    method: "GET",
    path: "/api/ambassadors/prospects",
    auth: ["ADMIN"],
    request: "query ?ambassadorCode= (facultatif)",
    response: "{ prospects: AmbassadorProspectDTO[] }",
    errors: [E401, E403_ADMIN],
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.create",
    method: "POST",
    path: "/api/ambassadors/prospects",
    auth: "user",
    request:
      "prospectCreateSchema : { companyName (2–120), contactName (nom, 2–80), phone (sénégalais 70/71/75/76/77/78/33 + 7 chiffres), email?, sector (2–60), city (2–80), clientNeed (5–2000), estimatedBudgetFCFA? (entier 0–5 Md), source? (2–60), notes? (≤2000) } ; admin : adminProspectCreateSchema = + ambassadorCode (matricule d'un ambassadeur VALIDE)",
    response: "{ prospect: AmbassadorProspectDTO (status NOUVEAU, id SAT-P-…), message }",
    errors: [
      { status: 400, when: "Champs invalides ; admin sans ambassadorCode valide" },
      E401,
      E403_AMB,
      {
        status: 409,
        when: "Prospect déjà enregistré (même téléphone ou même entreprise) : corps AmbassadorProspectConflictDTO",
      },
    ],
    notes: `${SCOPE} Le prospect est horodaté et attribué au matricule de la session (identifiants du corps ignorés pour un ambassadeur).`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.update",
    method: "PUT",
    path: "/api/ambassadors/prospects/:id",
    auth: "user",
    request:
      "prospectUpdateSchema (prospectCreateSchema partiel). Modifiables : contactName, phone, email, sector, city, clientNeed, estimatedBudgetFCFA, notes (companyName : admin uniquement)",
    response: "{ prospect: AmbassadorProspectDTO, message }",
    errors: [
      E401,
      E403_AMB,
      { status: 403, when: "Prospect d'un autre ambassadeur" },
      { status: 404, when: "Prospect introuvable" },
      { status: 400, when: "Valeur invalide" },
    ],
    notes: `${SCOPE} Statut, matricule et montants signés ne sont jamais modifiables par cette route.`,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.delete",
    method: "DELETE",
    path: "/api/ambassadors/prospects/:id",
    auth: "user",
    response: "{ message }",
    errors: [
      E401,
      E403_AMB,
      { status: 403, when: "Prospect d'un autre ambassadeur" },
      { status: 404, when: "Prospect introuvable" },
      { status: 409, when: "Projet signé ou payé (commission liée) : suppression refusée" },
    ],
    notes: SCOPE,
    status: "done",
    owner: OWNER,
  },
  {
    id: "ambassadors.prospects.status",
    method: "PUT",
    path: "/api/ambassadors/prospects/:id/status",
    auth: "user",
    request:
      "prospectStatusSchema : { status: NOUVEAU|CONTACTE|PROPOSITION_ENVOYEE|NEGOCIATION|PROJET_SIGNE|PAYE|PERDU, signedAmountFCFA? (entier ≥1), commissionRatePercent? (entier 1–100) } (montant/taux : admin, formulaire signDealSchema)",
    response: "{ prospect: AmbassadorProspectDTO, commission?: AmbassadorCommissionDTO, message }",
    errors: [
      { status: 400, when: "Statut inconnu, montant/taux invalide" },
      E401,
      E403_AMB,
      {
        status: 403,
        when: "Prospect d'un autre ambassadeur ; PROJET_SIGNE / PAYE demandé par un non-admin ; prospect déjà signé/payé modifié par un non-admin",
      },
      { status: 404, when: "Prospect introuvable" },
      {
        status: 409,
        when: "CommissionAcquise — montant signé ou taux envoyé alors que la commission du prospect est déjà acquise (COMMISSION_VALIDEE) : « Cette commission est déjà acquise : son montant ne peut plus être modifié (passez par une correction du journal des gains). »",
      },
    ],
    notes:
      "Ambassadeur : ses prospects, étapes commerciales uniquement. Admin : PROJET_SIGNE crée (ou met à jour) la commission du prospect en EN_ATTENTE_PAIEMENT_CLIENT " +
      "(montant = signedAmountFCFA sinon budget estimé ; taux = commissionRatePercent sinon celui de l'ambassadeur) ; PAYE la passe en COMMISSION_VALIDEE ; PERDU l'annule (ANNULEE).",
    status: "done",
    owner: OWNER,
  },
];

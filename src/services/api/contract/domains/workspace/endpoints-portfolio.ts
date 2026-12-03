/** Contrat API, espace prestataire : portfolio. */
import type { EndpointSpec } from "../../endpoints";
import { D } from "./schemas";
import { E401, E403_PRO, E403_RO } from "./endpoint-common";

export const PRO_PORTFOLIO_ENDPOINTS: EndpointSpec[] = [
  /* ---------------- Espace prestataire : portfolio ---------------- */
  {
    id: "pro.portfolio.list",
    method: "GET",
    path: "/api/pro/portfolio",
    auth: "user",
    request: "?proId= (facultatif : id de compte ou id de fiche prestataire)",
    response: "{ portfolio: PortfolioItemDTO[] }",
    errors: [
      E401,
      { status: 403, when: "Sans proId : rôle autre que PROFESSIONAL ou profil en attente" },
      { status: 404, when: "proId inconnu" },
    ],
    notes:
      "Sans proId (ou proId = soi) : toutes SES réalisations, masquées comprises. Avec le proId d'un autre prestataire : ses réalisations " +
      "visibles uniquement (l'admin voit aussi les masquées).",
    status: "done",
    owner: D,
  },
  {
    id: "pro.portfolio.create",
    method: "POST",
    path: "/api/pro/portfolio",
    auth: ["PROFESSIONAL"],
    request:
      "portfolioSchema : title texte 3–120 ; location texte 2–120 ; description texte ≤ 2000 ; specialty ≤ 80 ; " +
      "estimatedCostFCFA entier 0–100 000 000 (vide = sur devis) ; executionTime, guaranteePeriod ≤ 60 ; mainMediaUrl requis et " +
      "galleryImages (≤ 3) : URL de médias téléversés via POST /api/upload (dossiers sen_aura_pro_portfolio / sen_aura_pro_gallery) ; " +
      "mainMediaType image | video ; isActive booléen. HTML/scripts et séquences d'injection SQL refusés.",
    response: "201 { portfolio: PortfolioItemDTO }",
    errors: [
      { status: 400, when: "Corps invalide selon le schéma : { error, fieldErrors }" },
      E401,
      E403_PRO,
      E403_RO,
      { status: 409, when: "Limite de 30 réalisations atteinte" },
    ],
    notes: "proId / proName éventuellement envoyés sont ignorés : la réalisation appartient au compte du jeton.",
    status: "done",
    owner: D,
  },
  {
    id: "pro.portfolio.update",
    method: "PUT",
    path: "/api/pro/portfolio/:id",
    auth: ["PROFESSIONAL"],
    request: "portfolioUpdateSchema (mêmes règles, champs facultatifs) — ex. { isActive: false } pour masquer",
    response: "{ portfolio: PortfolioItemDTO }",
    errors: [
      { status: 400, when: "Corps invalide : { error, fieldErrors }" },
      E401,
      E403_PRO,
      { status: 403, when: "Réalisation d'un autre prestataire" },
      E403_RO,
      { status: 404, when: "Réalisation introuvable" },
    ],
    status: "done",
    owner: D,
  },
  {
    id: "pro.portfolio.delete",
    method: "DELETE",
    path: "/api/pro/portfolio/:id",
    auth: ["PROFESSIONAL"],
    response: "{ deletedId }",
    errors: [
      E401,
      E403_PRO,
      { status: 403, when: "Réalisation d'un autre prestataire" },
      E403_RO,
      { status: 404, when: "Réalisation introuvable" },
    ],
    status: "done",
    owner: D,
  },
];

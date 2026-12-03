/** Contexte documentaire : en-têtes et libellés des documents de prestation (infrastructures, conseil, solutions numériques). */
import type { DocumentContextConfig } from "./types";

export function infrastructuresContext(): DocumentContextConfig {
  return {
    type: "INFRASTRUCTURES_TECHNIQUES",
    headerTitle: "FACTURE D'INSTALLATION",
    headerSubtitle: "Infrastructures Électriques, Solaires & Réseaux Télécoms",
    badgeLabel: "TRAVAUX & INSTALLATION TECHNIQUE",
    sellerRoleLabel: "INSTALLATEUR AGRÉÉ",
    clientRoleLabel: "CLIENT / SITE D'INSTALLATION",
    sellerDivision: "Pôle Infrastructures Techniques & Énergies Renouvelables",
    defaultObjet: "Fourniture, pose, raccordement et mise en service d'équipements d'infrastructures techniques.",
    section1Title: "1. Équipements & Travaux d'installation",
    col1Header: "Équipement / Poste d'installation",
    col2Header: "Qté",
    col3Header: "Prix Unitaire",
    colTotalHeader: "Montant",
    totalSection1Label: "Total équipements & Travaux",
    section2Title: "2. Services techniques & Garanties incluses",
    section2Items: [
      { label: "Étude technique préalable, calepinage & Dimensionnement", value: "Inclus" },
      { label: "Pose certifiée, câblage aux normes & Raccordement sécurisé", value: "Inclus" },
      { label: "Tests de charge, mise en service & Mesures de performance", value: "Inclus" },
      { label: "Garantie pièces & main d'œuvre (12 à 24 mois)", value: "Incluse" },
      { label: "Formation à l'exploitation & Maintenance préventive", value: "Inclus" },
    ],
    recapRow1Label: "Fournitures matérielles & Pose",
    recapRow2Label: "Dimensionnement & Mise en service",
    recapRow2Value: "Inclus",
    recapTotalLabel: "TOTAL À PAYER / RÉGLÉ",
    footerLegalText: "Document valant facture officielle et certificat de garantie d'installation.",
  };
}

export function conseilContext(): DocumentContextConfig {
  return {
    type: "CONSEIL",
    headerTitle: "FACTURE D'HONORAIRES",
    headerSubtitle: "Pôle Conseil, Audit & Ingénierie Stratégique",
    badgeLabel: "MISSION DE CONSEIL & AUDIT",
    sellerRoleLabel: "CABINET CONSEIL",
    clientRoleLabel: "ENTREPRISE / CLIENT",
    sellerDivision: "Pôle Conseil en Transformation Numérique & Stratégie",
    defaultObjet: "Prestations d'audit technique, conseil stratégique et accompagnement à la transformation digitale.",
    section1Title: "1. Missions d'expertise & Livrables",
    col1Header: "Mission / Livrable de Conseil",
    col2Header: "Phase",
    col3Header: "Honoraires",
    colTotalHeader: "Montant",
    totalSection1Label: "Total honoraires de mission",
    section2Title: "2. Engagements & Méthodologie",
    section2Items: [
      { label: "Restitution des livrables & Rapport d'audit stratégique", value: "Inclus" },
      { label: "Ateliers de cadrage & Interviews des parties prenantes", value: "Inclus" },
      { label: "Feuille de route opérationnelle & Recommandations", value: "Inclus" },
      { label: "Support & Accompagnement post-restitution (3 mois)", value: "Inclus" },
    ],
    recapRow1Label: "Honoraires de mission & Livrables",
    recapRow2Label: "Ateliers & Cadrage stratégique",
    recapRow2Value: "Inclus",
    recapTotalLabel: "TOTAL À PAYER / RÉGLÉ",
    footerLegalText: "Facture officielle d'honoraires de conseil et prestations intellectuelles.",
  };
}

export function solutionsContext(): DocumentContextConfig {
  return {
    type: "SOLUTIONS_NUMERIQUES",
    headerTitle: "FACTURE",
    headerSubtitle: "Solutions numériques & ingénierie logicielle",
    badgeLabel: "INGÉNIERIE LOGICIELLE & DÉVELOPPEMENT",
    sellerRoleLabel: "PRESTATAIRE",
    clientRoleLabel: "CLIENT",
    sellerDivision: "Pôle Solutions Numériques & Ingénierie Logicielle",
    defaultObjet:
      "Conception, développement, équipement, déploiement et mise en production des solutions logicielles commandées.",
    section1Title: "1. Main-d’œuvre de développement",
    col1Header: "Prestation / Module développé",
    col2Header: "Type",
    col3Header: "Tarif",
    colTotalHeader: "Montant",
    totalSection1Label: "Total main-d’œuvre",
    section2Title: "2. Infrastructure & Services inclus",
    section2Items: [
      { label: "Nom de domaine & SSL / HTTPS — 1 an", value: "Inclus" },
      { label: "Hébergement & environnement sécurisé production — 1 an", value: "Inclus" },
      { label: "Base PostgreSQL & Sauvegardes de données automatiques", value: "Inclus" },
      { label: "Garantie & Support technique SEN AURA TECH — 12 mois", value: "Inclus" },
    ],
    recapRow1Label: "Développement / main-d’œuvre",
    recapRow2Label: "Infrastructure / mise en production",
    recapRow2Value: "Inclus",
    recapTotalLabel: "TOTAL À PAYER",
    footerLegalText: "Document numérique valant facture officielle et preuve de paiement légale.",
  };
}

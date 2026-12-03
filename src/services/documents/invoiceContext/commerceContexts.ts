/** Contexte documentaire : en-têtes et libellés des documents de vente (boutique, academy, marketplace). */
import type { DocumentContextConfig } from "./types";

export function boutiqueContext(): DocumentContextConfig {
  return {
    type: "BOUTIQUE",
    headerTitle: "REÇU DE COMMANDE",
    headerSubtitle: "Matériel technologique & équipements • Vente directe",
    badgeLabel: "COMMANDE BOUTIQUE PAYÉE",
    sellerRoleLabel: "VENDEUR / BOUTIQUE",
    clientRoleLabel: "ACHETEUR / DESTINATAIRE",
    sellerDivision: "Pôle Boutique E-Commerce & Matériels Informatiques",
    defaultObjet: "Achat d'équipements technologiques et matériels garantis.",
    section1Title: "1. Articles & Équipements commandés",
    col1Header: "Désignation de l'article / Matériel",
    col2Header: "Qté",
    col3Header: "Prix Unitaire",
    colTotalHeader: "Total",
    totalSection1Label: "Total articles & matériels",
    section2Title: "2. Services logistiques & Garanties incluses",
    section2Items: [
      { label: "Garantie constructeur & conformité matérielle (12 mois)", value: "Incluse" },
      { label: "Préparation colis & Contrôle qualité avant expédition", value: "Inclus" },
      { label: "Emballage antichoc sécurisé & Suivi d'acheminement", value: "Inclus" },
      { label: "Assistance technique d'installation & Service après-vente (SAV)", value: "Inclus" },
    ],
    recapRow1Label: "Articles & Équipements",
    recapRow2Label: "Livraison sécurisée & Expédition",
    recapRow2Value: "Inclus (Offert)",
    recapTotalLabel: "TOTAL RÉGLÉ (PAYÉ)",
    footerLegalText: "Document numérique valant reçu officiel d'achat et bon de garantie matériel.",
  };
}

export function academyContext(): DocumentContextConfig {
  return {
    type: "ACADEMY",
    headerTitle: "REÇU D'INSCRIPTION",
    headerSubtitle: "SEN AURA ACADEMY • Formations Professionnelles & Certifications",
    badgeLabel: "INSCRIPTION FORMATION VALIDÉE",
    sellerRoleLabel: "ORGANISME DE FORMATION",
    clientRoleLabel: "APPRENANT(E) / ÉTUDIANT(E)",
    sellerDivision: "SEN AURA ACADEMY - Pôle Compétences Numériques",
    defaultObjet:
      "Inscription aux cursus de formation professionnelle certifiante et accès aux plateformes d'apprentissage.",
    section1Title: "1. Programme & Sessions de formation",
    col1Header: "Module / Programme de Formation",
    col2Header: "Format",
    col3Header: "Droits d'inscription",
    colTotalHeader: "Montant",
    totalSection1Label: "Total formation & Pédagogie",
    section2Title: "2. Prestations pédagogiques & Avantages inclus",
    section2Items: [
      { label: "Accès illimité aux cours, TP et ressources pédagogiques numériques", value: "Inclus" },
      { label: "Encadrement & Mentoring par des formateurs seniors certifiés", value: "Inclus" },
      { label: "Évaluation continue & Examen final de certification", value: "Inclus" },
      { label: "Délivrance du Certificat Officiel d'Aptitude SEN AURA ACADEMY", value: "Inclus" },
      { label: "Accès au réseau des Alumni & Opportunités professionnelles", value: "Inclus" },
    ],
    recapRow1Label: "Droits d'inscription & Pédagogie",
    recapRow2Label: "Supports numériques & Mentorat",
    recapRow2Value: "Inclus",
    recapTotalLabel: "TOTAL RÉGLÉ (PAYÉ)",
    footerLegalText:
      "Reçu officiel d'inscription ouvrant droit aux sessions de formation et à l'examen de certification.",
  };
}

export function marketplaceContext(): DocumentContextConfig {
  return {
    type: "MARKETPLACE",
    headerTitle: "REÇU D'INTERVENTION",
    headerSubtitle: "Marketplace des Professionnels & Techniciens Agréés",
    badgeLabel: "INTERVENTION TECHNIQUE CONFIRMÉE",
    sellerRoleLabel: "PRESTATAIRE AGRÉÉ / RÉSEAU SEN AURA",
    clientRoleLabel: "CLIENT BÉNÉFICIAIRE",
    sellerDivision: "Réseau des Experts & Artisans Qualifiés SEN AURA TECH",
    defaultObjet: "Prestation technique sur site, installation, dépannage ou main d'œuvre spécialisée.",
    section1Title: "1. Prestations & Main-d’œuvre d'intervention",
    col1Header: "Désignation de l'intervention / Travaux",
    col2Header: "Type",
    col3Header: "Tarif",
    colTotalHeader: "Montant",
    totalSection1Label: "Total prestation & Main d'œuvre",
    section2Title: "2. Garanties d'intervention & Suivi de service",
    section2Items: [
      { label: "Déplacement & Diagnostic technique sur site", value: "Inclus" },
      { label: "Main d'œuvre qualifiée par un technicien agréé et vérifié", value: "Incluse" },
      { label: "Contrôle de conformité & Essais de bon fonctionnement", value: "Inclus" },
      { label: "Garantie de service après intervention & Support client", value: "Inclus" },
    ],
    recapRow1Label: "Intervention & Main d'œuvre",
    recapRow2Label: "Déplacement & Diagnostic technique",
    recapRow2Value: "Inclus",
    recapTotalLabel: "TOTAL RÉGLÉ (PAYÉ)",
    footerLegalText: "Reçu officiel attestant de la prestation de service réalisée et du règlement perçu.",
  };
}

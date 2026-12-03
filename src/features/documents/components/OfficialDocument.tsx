/**
 * Modèle officiel des documents SEN AURA TECH (factures, reçus, devis) — mise en page de référence :
 *   logo à gauche, type de document (FACTURE / DEVIS…) à droite, filet or ;
 *   tableau Prestataire / Client, ligne Objet ;
 *   sections numérotées (« 1. PRESTATIONS… ») avec tableaux à en-tête marine (ou or) et lignes alternées ;
 *   récapitulatif, bandeau « TOTAL NET À PAYER » marine ; conditions sur deux colonnes ;
 *   « Arrêtée à la somme de… » et remerciement centrés ; pied de page en bas de la feuille.
 * Une page A4 = 794 × 1123 px. Le PDF est la copie exacte de ce rendu (services/documents/domToPdf).
 * Toujours clair (data-theme="light"), quel que soit le thème de l'utilisateur.
 */
export { A4_WIDTH, docFcfa, docNumber, docDate } from "./OfficialDocument/format";
export { DocSheet, DocHeader, DocParties, DocObjet } from "./OfficialDocument/DocLayout";
export type { DocParty } from "./OfficialDocument/DocLayout";
export { DocSection, DocTable, DocNote } from "./OfficialDocument/DocTable";
export type { DocColumn } from "./OfficialDocument/DocTable";
export { DocSummary, DocTotal, DocConditions, DocClosing, DocFooter } from "./OfficialDocument/DocClosing";
export { useDocumentCompany } from "./OfficialDocument/useDocumentCompany";

/**
 * Génération des documents PDF / PNG (factures, devis, brochures, captures d'écran).
 * Point d'entrée historique : le code est découpé par sujet dans ./pdf/ (un fichier = un document ou un outil).
 */
export { numberToFrenchWords } from "./numberToFrenchWords";
export { loadDocumentLogo, getSenAuraLogoBase64 } from "./pdf/logo";
export { archivePdfInBackground } from "./pdf/archive";
export { oklchToRgbString, convertOklchToRgb, sanitizeClonedDocForCanvas } from "./pdf/colors";
export { getElementAsPngFile, downloadElementAsPNG, downloadElementAsPDF } from "./pdf/capture";
export { generateGenericPDF } from "./pdf/generic";
export { createProspectAnalysisPDF, exportProspectAnalysisPDF } from "./pdf/intelligence-analysis";
export { createProspectDossierPDF, exportProspectDossierPDF } from "./pdf/intelligence-dossier";
export { exportProspectDossierJSON } from "./pdf/intelligence-dossier-utils";
export type { ProspectDossierPdfInput } from "./pdf/intelligence-dossier-utils";
export type { PDFInvoiceItem, PDFInvoiceData } from "./pdf/invoice";
export { exportInvoicePDF } from "./pdf/invoice";
export type { PDFQuoteData } from "./pdf/quote";
export { exportQuotePDF } from "./pdf/quote";
export { generateOfficialPresentationPDF } from "./pdf/brochure-presentation";
export { generateSolarSecurityBrochurePDF } from "./pdf/brochure-solar";
export { generateDigitalERPAffichePDF } from "./pdf/affiche-erp";

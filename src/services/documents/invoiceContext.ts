/**
 * Dynamic Document Context Engine for SEN AURA TECH
 * Adapts Receipts, Invoices, Devis, and PDFs according to the functional context:
 * - BOUTIQUE (Matériel, Équipements, E-Commerce)
 * - ACADEMY (Formations, Bootcamps, Certifications)
 * - MARKETPLACE (Intervention Technicien, Artisan, Prestation Pro)
 * - INFRASTRUCTURES_TECHNIQUES (Solaire, Vidéosurveillance, Réseau)
 * - CONSEIL (Audit, Conseil, Ingénierie)
 * - SOLUTIONS_NUMERIQUES (Développement Web/Mobile, Logiciel, ERP)
 */

// Point d'entrée : types, détection et définitions rangés dans ./invoiceContext/
export type { DocumentContextType, DocumentContextConfig } from "./invoiceContext/types";
export { detectDocumentContext } from "./invoiceContext/detect";

/** Contexte documentaire : types du moteur de contexte. */
export type DocumentContextType =
  "BOUTIQUE" | "ACADEMY" | "MARKETPLACE" | "INFRASTRUCTURES_TECHNIQUES" | "CONSEIL" | "SOLUTIONS_NUMERIQUES";

export interface DocumentContextConfig {
  type: DocumentContextType;
  headerTitle: string;
  headerSubtitle: string;
  badgeLabel: string;
  sellerRoleLabel: string;
  clientRoleLabel: string;
  sellerDivision: string;
  defaultObjet: string;
  section1Title: string;
  col1Header: string;
  col2Header?: string;
  col3Header?: string;
  colTotalHeader: string;
  totalSection1Label: string;
  section2Title: string;
  section2Items: { label: string; value: string }[];
  recapRow1Label: string;
  recapRow2Label: string;
  recapRow2Value: string;
  recapTotalLabel: string;
  footerLegalText: string;
}

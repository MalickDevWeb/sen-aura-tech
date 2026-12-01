/** Ordre d'affichage des sections de la Configuration Super Admin. */
import type { SectionDef } from "../types";
import { brandingSection, contactsSection, leadershipSection, legalSection, socialsSection } from "./identity";
import { showcaseSection, weeklySolutionsSection } from "./showcase";
import { commissionsSection, financeSection, logisticsSection, paymentsSection, promosSection } from "./business";
import { academySection, notificationsSection, securitySection } from "./platform";

export interface SectionGroup {
  label: string;
  sections: SectionDef[];
}

export const SETTINGS_GROUPS: SectionGroup[] = [
  { label: "Identité", sections: [brandingSection, contactsSection, legalSection, socialsSection] },
  { label: "Site public", sections: [showcaseSection, weeklySolutionsSection, leadershipSection] },
  { label: "Commerce", sections: [commissionsSection, financeSection, paymentsSection, promosSection, logisticsSection] },
  { label: "Plateforme", sections: [academySection, notificationsSection, securitySection] },
];

export const SETTINGS_SECTIONS: SectionDef[] = SETTINGS_GROUPS.flatMap((g) => g.sections);

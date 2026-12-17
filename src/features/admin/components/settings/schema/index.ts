/** Ordre d'affichage des sections de la Configuration Super Admin. */
import type { SectionDef } from "../types";
import { brandingSection, contactsSection, leadershipSection, legalSection, socialsSection } from "./identity";
import { showcaseSection, weeklySolutionsSection } from "./showcase";
import { commissionsSection, financeSection, logisticsSection, promosSection } from "./business";
import { academySection, donationsSection, notificationsSection, securitySection } from "./platform";
import { ecosystemSection, homeSectionsSection, modulesSection } from "./pilotage";
import { recruitmentAdsSection } from "./recruitment-ads";
import { modulePagesSection } from "./module-pages";
import { categoriesSection } from "./categories";

export interface SectionGroup {
  label: string;
  sections: SectionDef[];
}

export const SETTINGS_GROUPS: SectionGroup[] = [
  {
    label: "Pilotage",
    sections: [securitySection, modulesSection, modulePagesSection, homeSectionsSection, categoriesSection],
  },
  { label: "Identité", sections: [brandingSection, contactsSection, legalSection, socialsSection] },
  {
    label: "Site public",
    sections: [
      showcaseSection,
      ecosystemSection,
      weeklySolutionsSection,
      donationsSection,
      leadershipSection,
      recruitmentAdsSection,
    ],
  },
  {
    label: "Commerce",
    sections: [commissionsSection, financeSection, promosSection, logisticsSection],
  },
  { label: "Plateforme", sections: [academySection, notificationsSection] },
];

export const SETTINGS_SECTIONS: SectionDef[] = SETTINGS_GROUPS.flatMap((g) => g.sections);

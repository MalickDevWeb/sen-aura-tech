/**
 * Registre des modules de l'application : la SEULE liste des métiers branchés.
 * Ajouter un module = l'ajouter ici ; le sortir dans sa propre application = le retirer d'ici
 * (ses pages sont alors servies sous leur chemin par l'autre application, Next.js Multi-Zones).
 * Les fichiers `module.ts` sont légers : le code des pages n'est chargé qu'à l'affichage.
 */
import { createModuleRegistry } from "@/shared/shell";
import { homeModule } from "@/features/home/module";
import { servicesModule } from "@/features/services/module";
import { aboutModule } from "@/features/about/module";
import { contactModule } from "@/features/contact/module";
import { legalModule } from "@/features/legal/module";
import { academyModule } from "@/features/academy/module";
import { marketplaceModule } from "@/features/marketplace/module";
import { shopModule } from "@/features/shop/module";
import { partnersModule } from "@/features/partners/module";
import { ambassadorsModule } from "@/features/ambassadors/module";
import { weeklyAppsModule } from "@/features/weekly-apps/module";
import { projectsModule } from "@/features/projects/module";
import { donationsModule } from "@/features/donations/module";
import { paymentsModule } from "@/features/payments/module";
import { documentsModule } from "@/features/documents/module";
import { communityModule } from "@/features/community/module";

export const APP_MODULES = [
  homeModule,
  servicesModule,
  aboutModule,
  contactModule,
  legalModule,
  academyModule,
  marketplaceModule,
  shopModule,
  partnersModule,
  ambassadorsModule,
  weeklyAppsModule,
  projectsModule,
  donationsModule,
  paymentsModule,
  documentsModule,
  communityModule,
] as const;

export const moduleRegistry = createModuleRegistry(APP_MODULES);

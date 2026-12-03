import { lazy } from "react";

// Lazy load secondary views to keep initial bundle tiny and scrolling buttery smooth
export const SolutionsNumeriquesPage = lazy(() =>
  import("@/features/services").then((m) => ({
    default: m.SolutionsNumeriquesPage,
  })),
);
export const InfrastructuresTechniquesPage = lazy(() =>
  import("@/features/services").then((m) => ({
    default: m.InfrastructuresTechniquesPage,
  })),
);
export const ConseilPage = lazy(() => import("@/features/services").then((m) => ({ default: m.ConseilPage })));
export const AcademyView = lazy(() => import("@/features/academy").then((m) => ({ default: m.AcademyView })));
export const MarketplaceView = lazy(() =>
  import("@/features/marketplace").then((m) => ({ default: m.MarketplaceView })),
);
export const BoutiqueView = lazy(() => import("@/features/shop").then((m) => ({ default: m.BoutiqueView })));
export const DashboardView = lazy(() => import("@/features/account").then((m) => ({ default: m.DashboardView })));
export const PartnersEcosystemPage = lazy(() =>
  import("@/features/partners").then((m) => ({
    default: m.PartnersEcosystemPage,
  })),
);
export const CofounderProfilePage = lazy(() =>
  import("@/features/partners").then((m) => ({ default: m.CofounderProfilePage })),
);
export const AmbassadorDashboardView = lazy(() =>
  import("@/features/ambassadors").then((m) => ({ default: m.AmbassadorDashboardPage })),
);
export const AmbassadorPublicPage = lazy(() =>
  import("@/features/ambassadors").then((m) => ({
    default: m.AmbassadorPublicPage,
  })),
);
export const UneSemaineUneSolutionSection = lazy(() =>
  import("@/features/weekly-apps").then((m) => ({
    default: m.UneSemaineUneSolutionSection,
  })),
);

export const ServicesOverviewPage = lazy(() =>
  import("@/features/services").then((m) => ({ default: m.ServicesOverviewPage })),
);
export const AboutPage = lazy(() => import("@/features/about").then((m) => ({ default: m.AboutPage })));
export const LegalPage = lazy(() => import("@/features/legal").then((m) => ({ default: m.LegalPage })));
export const ContactPage = lazy(() => import("@/features/contact").then((m) => ({ default: m.ContactPage })));

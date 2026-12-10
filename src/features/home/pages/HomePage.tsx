import React, { Suspense, lazy } from "react";
import { isModuleOn, useSystemConfig } from "@/config/system-config";
import { useHomeSection } from "../useHomeSection";
import { HomeHero, HeroStat } from "../components/HomeHero";
import { HomeServices } from "../components/HomeServices";
import { HomeMobileApp } from "../components/HomeMobile/HomeMobileApp";
import { HomeHighlights } from "../components/HomeHighlights";
import { HomeCtaBand } from "../components/HomeCtaBand";
import { HomeAbout, HomeFaq, HomeSpaces, HomeSteps, HomeTestimonials, HomeWhy } from "../components/HomeSections";
import type { SpaceAction } from "../content";
import { useSiteNav } from "@/shared/state/SiteNavContext";

/** Équipe : module « Partenaires » chargé à la demande (il n'alourdit pas le premier affichage). */
const PartnersCofounders = lazy(() => import("@/features/partners").then((m) => ({ default: m.PartnersCofounders })));

interface HomePageProps {
  onNavigate: (tab: string) => void;
  onOpenQuoteModal: (pole?: any, title?: string) => void;
  onOpenAiDrawer: () => void;
  currency: "FCFA" | "EUR";
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenQuoteModal }) => {
  const config = useSystemConfig();
  const { openAuth } = useSiteNav();
  // Pilotage du site : sections affichées et services ouverts
  const team = useHomeSection("team");
  const cta = useHomeSection("cta");
  const quotesOpen = isModuleOn(config, "quotes");
  const partnersOpen = isModuleOn(config, "partenaires");
  const register = () => openAuth({ toDashboard: true });
  const quote = () => (quotesOpen ? onOpenQuoteModal() : onNavigate("contact"));
  const onSpace = (action: SpaceAction) => (action === "register" ? register() : onNavigate(action));
  // Le début du titre reste modifiable depuis l'admin (Paramètres > Vitrine)
  const titleLine = config.homeShowcase?.hero?.mainTitleLine1 || "Innovez, Connectez & Transformez votre avenir avec";
  // Chiffres clés : Paramètres > Vitrine (un chiffre laissé vide n'est pas affiché)
  const st = config.homeShowcase?.hero?.stats;
  const heroStats: HeroStat[] = (
    [
      { value: st?.projectsValue, label: st?.projectsLabel, icon: "rocket" },
      { value: st?.prosValue, label: st?.prosLabel, icon: "users" },
      { value: st?.studentsValue, label: st?.studentsLabel, icon: "handshake" },
      { value: st?.satisfactionValue, label: st?.satisfactionLabel, icon: "star" },
    ] as const
  )
    .filter((x) => x.value?.trim())
    .map((x) => ({ value: x.value!, label: x.label || "", icon: x.icon }));

  // Défile jusqu'aux pôles (le bandeau n'existe que sur ordinateur)
  const scrollToServices = () =>
    document.getElementById("services")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      {/* Mobile et tablette : accueil « mode application » (actions, revenus, produits, pros, confiance) */}
      <HomeMobileApp quotesOpen={quotesOpen} onQuote={quote} />

      {/* Ordinateur : accueil complet, inchangé. Sous lg ces sections longues sont masquées (pas supprimées). */}
      <div className="hidden lg:block">
        <HomeHero
          titleLine={titleLine}
          subtitle={
            config.homeShowcase?.hero?.subtitle?.trim() ||
            "Projets numériques, installations techniques, formations, professionnels vérifiés et boutique : la plateforme complète pour réussir votre transformation digitale au Sénégal."
          }
          imageUrl={config.homeShowcase?.hero?.imageUrl?.trim() || undefined}
          stats={heroStats}
          onDiscoverServices={scrollToServices}
          onContact={quote}
          contactLabel={quotesOpen ? "Demander un devis" : "Nous contacter"}
        />

        <HomeServices onNavigate={onNavigate} />

        <HomeAbout onLearnMore={() => onNavigate("a_propos")} />

        <HomeSteps onRegister={register} onQuote={quote} />

        <HomeSpaces onAction={onSpace} />

        <HomeWhy />

        <HomeTestimonials />

        {team.enabled && (
          <div className="mx-auto mt-16 max-w-[1240px] px-5 sm:px-8 lg:mt-20">
            <Suspense fallback={null}>
              <PartnersCofounders />
            </Suspense>
          </div>
        )}

        <HomeFaq />

        {cta.enabled && (
          <>
            <div className="mt-12" />
            <HomeCtaBand
              title={cta.title || undefined}
              actionLabel={partnersOpen ? "Rejoindre notre écosystème" : "Nous contacter"}
              onAction={() => onNavigate(partnersOpen ? "ecosystem" : "contact")}
            />
          </>
        )}
      </div>
      <HomeHighlights />
    </>
  );
};

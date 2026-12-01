import React from "react";
import { useSystemConfig } from "@/config/system-config";
import { HomeHero, HeroStat } from "../components/HomeHero";
import { HomeServices } from "../components/HomeServices";
import { HomeCtaBand } from "../components/HomeCtaBand";
import { HomeAbout, HomeFaq, HomeSpaces, HomeSteps, HomeWhy } from "../components/HomeSections";
import type { SpaceAction } from "../content";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { PartnersCofounders } from "@/features/partners";

interface HomePageProps {
  onNavigate: (tab: string) => void;
  onOpenQuoteModal: (pole?: any, title?: string) => void;
  onOpenAiDrawer: () => void;
  currency: "FCFA" | "EUR";
}

const HERO_STATS: HeroStat[] = [
  { value: "+250", label: "Projets livrés", icon: "rocket" },
  { value: "+10K", label: "Utilisateurs", icon: "users" },
  { value: "6", label: "Pôles d'expertise", icon: "handshake" },
  { value: "99%", label: "Satisfaction", icon: "star" },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenQuoteModal }) => {
  const config = useSystemConfig();
  const { openAuth } = useSiteNav();
  const register = () => openAuth({ toDashboard: true });
  const onSpace = (action: SpaceAction) => (action === "register" ? register() : onNavigate(action));
  // Le début du titre reste modifiable depuis l'admin (Paramètres > Vitrine)
  const titleLine = config.homeShowcase?.hero?.mainTitleLine1 || "Innovez, Connectez & Transformez votre avenir avec";

  const scrollToServices = () =>
    document.getElementById("services")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <HomeHero
        titleLine={titleLine}
        subtitle="Projets numériques, installations techniques, formations, professionnels vérifiés et boutique : la plateforme complète pour réussir votre transformation digitale au Sénégal."
        stats={HERO_STATS}
        onDiscoverServices={scrollToServices}
        onContact={() => onOpenQuoteModal()}
      />

      <HomeServices onNavigate={onNavigate} />

      <HomeAbout onLearnMore={() => onNavigate("a_propos")} />

      <HomeSteps onRegister={register} onQuote={() => onOpenQuoteModal()} />

      <HomeSpaces onAction={onSpace} />

      <HomeWhy />

      <div className="mx-auto mt-16 max-w-[1240px] px-5 sm:px-8 lg:mt-20">
        <PartnersCofounders />
      </div>

      <HomeFaq />

      <div className="mt-12" />
      <HomeCtaBand actionLabel="Rejoindre notre écosystème" onAction={() => onNavigate("ecosystem")} />
    </>
  );
};

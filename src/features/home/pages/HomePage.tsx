import React from "react";
import { useSystemConfig } from "@/config/system-config";
import { HomeHero, HeroStat } from "../components/HomeHero";
import { HomeServices, ServiceIcons } from "../components/HomeServices";
import { HomeCtaBand } from "../components/HomeCtaBand";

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
  // Le début du titre reste modifiable depuis l'admin (Paramètres > Vitrine)
  const titleLine = config.homeShowcase?.hero?.mainTitleLine1 || "Innovez, Connectez & Transformez votre avenir avec";

  const scrollToServices = () =>
    document.getElementById("services")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <HomeHero
        titleLine={titleLine}
        subtitle="Une plateforme numérique complète pour un Sénégal plus digital."
        stats={HERO_STATS}
        onDiscoverServices={scrollToServices}
        onContact={() => onOpenQuoteModal()}
      />

      <HomeServices
        items={[
          { label: <>Solutions<br />Numériques</>, icon: ServiceIcons.solutions, onSelect: () => onNavigate("solutions_numeriques") },
          { label: <>Infrastructures<br />Tech</>, icon: ServiceIcons.infrastructures, onSelect: () => onNavigate("infrastructures_techniques") },
          { label: <>Conseil &<br />Ingénierie</>, icon: ServiceIcons.conseil, onSelect: () => onNavigate("conseil") },
          { label: "Academy", icon: ServiceIcons.academy, onSelect: () => onNavigate("academy") },
          { label: <>Marketplace<br />des Pros</>, icon: ServiceIcons.marketplace, onSelect: () => onNavigate("marketplace") },
          { label: "Boutique", icon: ServiceIcons.boutique, onSelect: () => onNavigate("boutique") },
        ]}
      />

      <HomeCtaBand actionLabel="Rejoindre notre écosystème" onAction={() => onNavigate("ecosystem")} />
    </>
  );
};

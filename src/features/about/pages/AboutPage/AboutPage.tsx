import React from "react";
import { Container, PageHero } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { useSystemConfig } from "@/config/system-config";
import { AboutIntroSections } from "./AboutIntroSections";
import { AboutLocationBanner } from "./AboutLocationBanner";
import { AboutRolesSections } from "./AboutRolesSections";
import { AboutClosingSections } from "./AboutClosingSections";

/* ---------------- Page ---------------- */

export const AboutPage: React.FC = () => {
  const { navigate, openQuote } = useSiteNav();
  const { contacts } = useSystemConfig();
  const city = contacts?.city || "Thiès";

  return (
    <>
      <PageHero
        title={
          <>
            À propos de
            <br />
            SEN AURA TECH
          </>
        }
        subtitle="Plus qu'une entreprise tech : un écosystème où entreprises, professionnels et talents grandissent ensemble, depuis le Sénégal et pour l'Afrique."
        image="/images/hero-dakar.webp"
        imageAlt="Dakar"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "À propos" }]}
        onNavigate={navigate}
      />

      <Container className="space-y-16 py-12 lg:space-y-20 lg:py-16">
        <AboutIntroSections />
        <AboutRolesSections navigate={navigate} />
      </Container>

      {/* Depuis le Sénégal, pour l'Afrique */}
      <AboutLocationBanner city={city} />

      <Container className="space-y-16 py-12 lg:space-y-20 lg:py-16">
        <AboutClosingSections navigate={navigate} openQuote={() => openQuote()} />
      </Container>
    </>
  );
};

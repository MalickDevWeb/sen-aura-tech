/**
 * Gabarit unique des pages de pôle (Solutions Numériques, Infrastructures Tech, Conseil & Ingénierie).
 * Toutes les différences entre pôles viennent des données de poles.ts.
 */
import React, { useState } from "react";
import { ArrowRight, FileText, Headset, Phone } from "lucide-react";
import { Button, Chips, Container, CtaBand, PageHero, Reveal, RevealItem, SectionHeading } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { useSiteBanner } from "@/shared/shell";
import { PoleEstimator } from "../PoleEstimator";
import type { PoleData } from "../poles";
import { onNavyButton } from "./onNavyButton";
import { OfferCard } from "./OfferCard";
import { PoleWhySection } from "./PoleWhySection";
import { PoleExpertiseSection } from "./PoleExpertiseSection";

export const PolePage: React.FC<{ data: PoleData }> = ({ data }) => {
  const { navigate, openQuote, currency } = useSiteNav();
  const banner = useSiteBanner(`banniere.${data.tab}`, data.hero.banner);
  const [estimatorId, setEstimatorId] = useState(data.estimators[0]?.id ?? "");
  const estimator = data.estimators.find((e) => e.id === estimatorId) ?? data.estimators[0];
  const quote = (title?: string) => openQuote(data.pole, title);
  const scrollToEstimator = () =>
    document.getElementById("estimation")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <PageHero
        title={data.hero.title}
        subtitle={
          <>
            <span className="block font-bold text-on-strong">{data.hero.tagline}</span>
            <span className="mt-2 block">{data.hero.text}</span>
          </>
        }
        image={data.hero.image}
        banner={banner}
        breadcrumb={[
          { label: "Accueil", tab: "home" },
          { label: "Nos Services", tab: "services" },
          { label: data.name },
        ]}
        onNavigate={navigate}
      >
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" iconRight={<ArrowRight className="h-4 w-4" />} onClick={() => quote()}>
            Demander un devis
          </Button>
          {estimator && (
            <button type="button" onClick={scrollToEstimator} className={onNavyButton}>
              {data.estimatorSection.button}
            </button>
          )}
        </div>
      </PageHero>

      {/* Offres : un clic = demande de devis préremplie */}
      <Container className="py-12 lg:py-16">
        <Reveal>
          <SectionHeading title={data.offers.title} subtitle={data.offers.subtitle} />
        </Reveal>
        <ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
          {data.offers.items.map(({ icon: Icon, title, text }, i) => (
            <RevealItem key={title} index={i} style={{ perspective: 900 }}>
              <OfferCard icon={Icon} title={title} text={text} onClick={() => quote(title)} />
            </RevealItem>
          ))}
        </ul>

        {/* Pourquoi nous choisir */}
        <PoleWhySection why={data.why} onContact={() => navigate("contact")} />
      </Container>

      {/* Liste complète des prestations */}
      <PoleExpertiseSection data={data} onQuote={() => quote()} onNavigate={navigate} />

      {/* Simulateur(s) */}
      {estimator && (
        <section id="estimation" className="scroll-mt-24">
          <Container className="py-12 lg:py-16">
            <SectionHeading title={data.estimatorSection.title} subtitle={data.estimatorSection.subtitle} />
            {data.estimators.length > 1 && (
              <Chips
                className="mt-6 justify-center"
                items={data.estimators.map((e) => ({ id: e.id, label: e.label }))}
                value={estimator.id}
                onChange={setEstimatorId}
              />
            )}
            <div className="mt-8">
              <PoleEstimator key={estimator.id} estimator={estimator} currency={currency} onQuote={quote} />
            </div>
          </Container>
        </section>
      )}

      <Container className="pb-14 lg:pb-20">
        <CtaBand
          icon={<Headset className="h-6 w-6" />}
          title="Parlez à nos experts"
          text="Obtenez un devis personnalisé, gratuit et sans engagement."
          action={
            <div className="flex flex-wrap gap-3">
              <Button variant="secondary" icon={<FileText className="h-4 w-4" />} onClick={() => quote()}>
                Demander un devis
              </Button>
              <button type="button" onClick={() => navigate("contact")} className={onNavyButton}>
                <Phone className="h-4 w-4" /> Nous contacter
              </button>
            </div>
          }
        />
      </Container>
    </>
  );
};

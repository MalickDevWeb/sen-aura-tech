import React from "react";
import Image from "next/image";
import { ArrowRight, FileText, Rocket } from "lucide-react";
import { Container, IconTile, PageHero, SectionHeading, buttonClass, cardClass } from "@/shared/ui";
import { SECTION_ICONS } from "@/shared/layouts/public/site-nav";
import { useSiteNav } from "@/shared/state/SiteNavContext";

const SERVICES = [
  { tab: "solutions_numeriques", title: "Solutions Numériques", text: "Développement web et mobile, ERP, CRM, agents IA et cloud.", image: "/images/pages/solutions.webp" },
  { tab: "infrastructures_techniques", title: "Infrastructures Tech", text: "Vidéosurveillance, fibre, réseaux, contrôle d'accès et solaire.", image: "/images/pages/infrastructures.webp" },
  { tab: "conseil", title: "Conseil & Ingénierie", text: "Audit sécurité, transformation digitale et gestion de projet.", image: "/images/pages/conseil.webp" },
  { tab: "academy", title: "Academy", text: "Formations, e-learning, bootcamps et certifications.", image: "/images/pages/academy.webp" },
  { tab: "marketplace", title: "Marketplace des Pros", text: "Trouvez un professionnel vérifié près de chez vous.", image: "/images/pages/marketplace.webp" },
  { tab: "boutique", title: "Boutique", text: "Matériel informatique, caméras, solaire, paiement Wave / OM.", image: "/images/pages/boutique.webp" },
];

export const ServicesOverviewPage: React.FC = () => {
  const { navigate, openQuote } = useSiteNav();
  return (
    <>
      <PageHero
        title="Nos Services"
        subtitle="Une gamme complète de solutions pour réussir votre transformation digitale."
        image="/images/pages/banner-code.webp"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "Nos Services" }]}
        onNavigate={navigate}
      />

      <Container className="py-12 lg:py-16">
        <SectionHeading title="Nos 6 pôles d'expertise" subtitle="Choisissez un domaine pour découvrir nos offres." />
        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.tab}>
              <button type="button" onClick={() => navigate(s.tab)} className={`${cardClass} group block w-full overflow-hidden text-left transition-all hover:-translate-y-1 hover:shadow-raised`}>
                <span className="relative block aspect-[16/9] overflow-hidden">
                  <Image src={s.image} alt="" fill sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
                </span>
                <span className="block p-5">
                  <span className="flex items-center gap-3">
                    {SECTION_ICONS[s.tab] && <IconTile icon={SECTION_ICONS[s.tab]} size="sm" />}
                    <span className="block text-[17px] font-bold text-navy-900">{s.title}</span>
                  </span>
                  <span className="mt-1 block text-[14px] leading-relaxed text-ink-600">{s.text}</span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-navy-900 group-hover:text-gold-700">
                    En savoir plus <ArrowRight className="h-4 w-4" />
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-12 flex flex-col items-start gap-4 rounded-[20px] bg-navy-900 px-6 py-6 sm:flex-row sm:items-center lg:px-10">
          <Rocket className="h-10 w-10 shrink-0 text-gold-500" strokeWidth={1.6} aria-hidden="true" />
          <div className="flex-1">
            <p className="text-[19px] font-bold text-on-strong">Besoin d'un service sur mesure ?</p>
            <p className="text-[14px] text-on-strong/75">Demandez votre devis gratuitement, réponse rapide.</p>
          </div>
          <button type="button" onClick={() => openQuote()} className={buttonClass("secondary")}>
            <FileText className="h-4 w-4" /> Demander un devis
          </button>
        </div>
      </Container>
    </>
  );
};

import React from "react";
import Image from "next/image";
import { ArrowRight, ChevronRight, FileText, Rocket } from "lucide-react";
import { Container, IconTile, PageHero, SectionHeading, buttonClass, cardClass } from "@/shared/ui";
import { SECTION_ICONS } from "@/shared/layouts/public/site-nav";
import { useSiteNav } from "@/shared/state/SiteNavContext";

const SERVICES: { tab: string; title: string; text: string; image: string; animated?: boolean }[] = [
  {
    tab: "solutions_numeriques",
    title: "Solutions Numériques",
    text: "Développement web et mobile, ERP, CRM, agents IA et cloud.",
    /** Visuel animé de la marque (WebP animé) : servi tel quel, sans retraitement */
    image: "/images/cards/solutions-numeriques.webp",
    animated: true,
  },
  {
    tab: "infrastructures_techniques",
    title: "Infrastructures Tech",
    text: "Vidéosurveillance, fibre, réseaux, contrôle d'accès et solaire.",
    image: "/images/cards/infrastructures-techniques.webp",
    animated: true,
  },
  {
    tab: "conseil",
    title: "Conseil & Ingénierie",
    text: "Audit sécurité, transformation digitale et gestion de projet.",
    image: "/images/pages/conseil.webp",
  },
  {
    tab: "academy",
    title: "Academy",
    text: "Formations, e-learning, bootcamps et certifications.",
    image: "/images/cards/academy.webp",
    animated: true,
  },
  {
    tab: "marketplace",
    title: "Marketplace des Pros",
    text: "Trouvez un professionnel vérifié près de chez vous.",
    image: "/images/cards/marketplace.webp",
    animated: true,
  },
  {
    tab: "boutique",
    title: "Boutique",
    text: "Matériel informatique, caméras, solaire, paiement Wave / OM.",
    image: "/images/cards/boutique.webp",
    animated: true,
  },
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

      <Container className="py-8 sm:py-12 lg:py-16">
        <SectionHeading title="Nos 6 pôles d'expertise" subtitle="Choisissez un domaine pour découvrir nos offres." />
        <ul className="mt-6 grid gap-3 lg:mt-8 lg:grid-cols-3 lg:gap-5">
          {SERVICES.map((s) => (
            <li key={s.tab}>
              <button
                type="button"
                onClick={() => navigate(s.tab)}
                className={`${cardClass} group flex w-full items-center gap-3.5 overflow-hidden p-3 text-left transition-all max-lg:active:bg-ink-50 lg:block lg:p-0 lg:hover:-translate-y-1 lg:hover:shadow-raised`}
              >
                {/* Mobile : vignette carrée à gauche (maquettes) ; bureau : grande image en tête de carte */}
                <span className="relative block h-16 w-16 shrink-0 overflow-hidden rounded-xl lg:aspect-[16/9] lg:h-auto lg:w-full lg:rounded-none">
                  <Image
                    src={s.image}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 380px, 64px"
                    unoptimized={s.animated}
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </span>
                <span className="block min-w-0 flex-1 lg:p-5">
                  <span className="flex items-center gap-3">
                    {SECTION_ICONS[s.tab] && (
                      <span className="hidden lg:contents">
                        <IconTile icon={SECTION_ICONS[s.tab]} size="sm" />
                      </span>
                    )}
                    <span className="block text-[15.5px] font-bold leading-snug text-navy-900 lg:text-[17px]">
                      {s.title}
                    </span>
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-ink-600 line-clamp-2 lg:mt-1 lg:text-[14px] lg:leading-relaxed lg:line-clamp-none">
                    {s.text}
                  </span>
                  <span className="mt-3 hidden items-center gap-1.5 text-[13.5px] font-semibold text-navy-900 group-hover:text-gold-700 lg:inline-flex">
                    En savoir plus <ArrowRight className="h-4 w-4" />
                  </span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-ink-400 lg:hidden" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>

        <div className="mt-8 flex flex-col items-start gap-4 rounded-[20px] lg:mt-12 bg-navy-900 px-6 py-6 sm:flex-row sm:items-center lg:px-10">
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

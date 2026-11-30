import React from "react";
import {
  ArrowRight,
  Award,
  Briefcase,
  Code,
  Eye,
  Globe,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  LineChart,
  Megaphone,
  MessageCircle,
  Monitor,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import { Container, PageHero, SectionHeading, buttonClass, cardClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";

const VALUES = [
  { title: "Innovation", text: "Des solutions modernes, pensées pour le Sénégal.", Icon: Lightbulb },
  { title: "Excellence", text: "Des pros certifiés et un travail soigné.", Icon: Award },
  { title: "Solidarité", text: "Une communauté qui fait grandir chacun.", Icon: HeartHandshake },
  { title: "Impact", text: "Des résultats concrets pour les entreprises.", Icon: TrendingUp },
];

const SHARED = [
  { label: "Création de sites web", Icon: Globe },
  { label: "Développement de logiciels et applications", Icon: Code },
  { label: "Solutions informatiques", Icon: Monitor },
  { label: "Digitalisation des entreprises", Icon: LineChart },
  { label: "Formations et ressources numériques", Icon: GraduationCap },
  { label: "Conseils professionnels et technologiques", Icon: MessageCircle },
  { label: "Opportunités de stages et d'emploi", Icon: Briefcase },
  { label: "Appels à projets et candidatures", Icon: Megaphone },
];

const PROGRAMS = [
  { tab: "ecosystem", title: "Partenaires & Écosystème", text: "Rejoignez notre réseau d'entreprises et d'experts." },
  { tab: "ambassadeur", title: "Programme Ambassadeurs", text: "Recommandez nos solutions et touchez des commissions." },
  { tab: "une_semaine_une_solution", title: "1 Semaine = 1 Application", text: "Chaque semaine, une solution livrée et opérationnelle." },
];

export const AboutPage: React.FC = () => {
  const { navigate } = useSiteNav();
  return (
    <>
      <PageHero
        title={<>À propos de<br />SEN AURA TECH</>}
        subtitle="Une vision : une Afrique connectée par l'innovation."
        image="/images/hero-dakar.webp"
        imageAlt="Dakar"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "À propos" }]}
        onNavigate={navigate}
      />

      <Container className="py-12 lg:py-16 space-y-14">
        {/* Mission & vision */}
        <div className="grid gap-5 md:grid-cols-2">
          {[
            { title: "Notre mission", text: "Démocratiser le numérique au Sénégal et en Afrique, en connectant les compétences aux opportunités.", Icon: Target },
            { title: "Notre vision", text: "Bâtir un écosystème digital innovant et inclusif, au service des entreprises et des talents.", Icon: Eye },
          ].map(({ title, text, Icon }) => (
            <div key={title} className={`${cardClass} flex gap-4 p-6`}>
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-600">
                <Icon className="h-6 w-6" />
              </span>
              <span>
                <span className="block text-[17px] font-bold text-navy-900">{title}</span>
                <span className="mt-1 block text-[14.5px] leading-relaxed text-ink-600">{text}</span>
              </span>
            </div>
          ))}
        </div>

        {/* Valeurs */}
        <section>
          <SectionHeading title="Nos valeurs" />
          <ul className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {VALUES.map(({ title, text, Icon }) => (
              <li key={title} className={`${cardClass} p-5 text-center`}>
                <Icon className="mx-auto h-8 w-8 text-gold-500" />
                <p className="mt-3 text-[15.5px] font-bold text-navy-900">{title}</p>
                <p className="mt-1 text-[13px] text-ink-600">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Ce que nous partageons */}
        <section>
          <SectionHeading title="Ce que nous partageons" subtitle="Une communauté dédiée au numérique, à l'innovation et aux opportunités professionnelles." />
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SHARED.map(({ label, Icon }) => (
              <li key={label} className="flex items-center gap-3 rounded-2xl bg-ink-100 p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-navy-900 text-gold-500">
                  <Icon className="h-5 w-5" />
                </span>
                <span className="text-[14px] font-semibold text-navy-900">{label}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Programmes */}
        <section>
          <SectionHeading title="Nos programmes" />
          <ul className="mt-6 grid gap-4 md:grid-cols-3">
            {PROGRAMS.map((p) => (
              <li key={p.tab}>
                <button type="button" onClick={() => navigate(p.tab)} className={`${cardClass} group block h-full w-full p-6 text-left transition-all hover:-translate-y-0.5 hover:shadow-raised`}>
                  <span className="block text-[16px] font-bold text-navy-900">{p.title}</span>
                  <span className="mt-1 block text-[14px] text-ink-600">{p.text}</span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-navy-900 group-hover:text-gold-700">
                    Découvrir <ArrowRight className="h-4 w-4" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Communauté */}
        <div className="flex flex-col items-start gap-4 rounded-[20px] bg-navy-900 px-6 py-6 sm:flex-row sm:items-center lg:px-10">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-gold-500">
            <Users className="h-6 w-6" />
          </span>
          <div className="flex-1">
            <p className="text-[19px] font-bold text-on-strong">Rejoignez notre communauté</p>
            <p className="text-[14px] text-on-strong/75">Ensemble, construisons un avenir digital.</p>
          </div>
          <button type="button" onClick={() => navigate("ecosystem")} className={buttonClass("secondary")}>
            Découvrir <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </Container>
    </>
  );
};

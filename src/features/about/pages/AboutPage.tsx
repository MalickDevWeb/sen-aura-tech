import React from "react";
import Image from "next/image";
import {
  ArrowRight,
  Award,
  Briefcase,
  ClipboardList,
  Code,
  Ear,
  Eye,
  FileText,
  Globe,
  GraduationCap,
  HeartHandshake,
  Lightbulb,
  LineChart,
  MapPin,
  Megaphone,
  MessageCircle,
  Monitor,
  PenTool,
  Rocket,
  Search,
  Target,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import { Button, Container, IconTile, PageHero, Reveal, RevealItem, SectionHeading, cardClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { SECTION_ICONS } from "@/shared/layouts/public/site-nav";
import { useSystemConfig } from "@/config/system-config";
import { PartnersCofounders } from "@/features/partners";

/* ---------------- Contenu ---------------- */

const KEY_FACTS = [
  { value: "6", label: "pôles d'expertise" },
  { value: "3", label: "cofondateurs" },
  { value: "6", label: "espaces dédiés (client, pro, vendeur…)" },
];

/** Deux activités qui se renforcent l'une l'autre. */
const ACTIVITIES = [
  {
    n: "01",
    title: "Réaliser vos projets",
    text: "Solutions numériques, infrastructures techniques et conseil : nous concevons, installons et maintenons les outils dont votre organisation a besoin.",
    cta: "Voir nos services",
    tab: "services",
  },
  {
    n: "02",
    title: "Faire grandir l'écosystème numérique",
    text: "Academy, Marketplace des Pros, Boutique, ambassadeurs et partenaires : une plateforme qui forme les talents et connecte les professionnels à leurs clients.",
    cta: "Découvrir l'écosystème",
    tab: "ecosystem",
  },
];

/** Notre approche : du besoin à l'impact. */
const APPROACH = [
  { title: "Écouter", text: "Comprendre votre besoin réel et vos contraintes.", Icon: Ear },
  { title: "Analyser", text: "Étudier le terrain, l'existant et le budget.", Icon: Search },
  { title: "Concevoir", text: "Proposer une solution claire, chiffrée et adaptée.", Icon: PenTool },
  { title: "Réaliser", text: "Développer, installer et tester avec soin.", Icon: Wrench },
  { title: "Former", text: "Rendre vos équipes autonomes sur la solution.", Icon: GraduationCap },
  { title: "Mesurer l'impact", text: "Suivre, maintenir et améliorer dans la durée.", Icon: TrendingUp },
];

const VALUES = [
  { title: "Innovation", text: "Des solutions modernes, pensées pour le Sénégal.", Icon: Lightbulb },
  { title: "Excellence", text: "Des pros vérifiés et un travail soigné.", Icon: Award },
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

/** « Vous avez un projet ? » */
const PROJECT_STEPS = [
  { title: "Vous nous présentez votre besoin", Icon: ClipboardList },
  { title: "Nous étudions votre projet", Icon: Search },
  { title: "Nous vous proposons une offre chiffrée", Icon: FileText },
  { title: "Nous réalisons et vous accompagnons", Icon: Rocket },
];

/* ---------------- Page ---------------- */

export const AboutPage: React.FC = () => {
  const { navigate, openQuote } = useSiteNav();
  const { contacts } = useSystemConfig();
  const city = contacts?.city || "Thiès";

  return (
    <>
      <PageHero
        title={<>À propos de<br />SEN AURA TECH</>}
        subtitle="Une entreprise technologique sénégalaise qui conçoit des solutions numériques, installe des infrastructures, forme les talents et connecte les professionnels."
        image="/images/hero-dakar.webp"
        imageAlt="Dakar"
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: "À propos" }]}
        onNavigate={navigate}
      />

      <Container className="space-y-16 py-12 lg:space-y-20 lg:py-16">
        {/* Qui sommes-nous */}
        <section aria-labelledby="about-who" className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <Reveal>
            <p className="text-[12.5px] font-bold uppercase tracking-eyebrow text-gold-700">Qui sommes-nous ?</p>
            <h2 id="about-who" className="mt-2 font-display text-[26px] font-extrabold leading-tight text-navy-900 lg:text-[32px]">
              Une technologie pensée pour résoudre de vrais problèmes.
            </h2>
            <p className="mt-4 text-[15.5px] leading-relaxed text-ink-700">
              SEN AURA TECH accompagne les entreprises, les institutions et les particuliers dans leur transformation numérique. Nous réunissons sur une
              seule plateforme ce qui est habituellement dispersé : la réalisation de projets, l'équipement, la formation et la mise en relation avec
              des professionnels vérifiés.
            </p>
          </Reveal>
          <ul className="grid grid-cols-3 gap-3">
            {KEY_FACTS.map((f, i) => (
              <RevealItem key={f.label} index={i} className={`${cardClass} p-4 text-center sm:p-5`}>
                <p className="font-display text-[30px] font-extrabold leading-none text-navy-900 sm:text-[36px]">{f.value}</p>
                <p className="mt-2 text-[12.5px] leading-snug text-ink-600 sm:text-[13.5px]">{f.label}</p>
              </RevealItem>
            ))}
          </ul>
        </section>

        {/* Mission & vision */}
        <ul className="grid gap-5 md:grid-cols-2">
          {[
            { title: "Notre mission", text: "Rendre le numérique utile et accessible au Sénégal et en Afrique, en transformant des besoins concrets en solutions simples, fiables et durables.", Icon: Target },
            { title: "Notre vision", text: "Bâtir un écosystème digital africain de référence, où entreprises, professionnels et talents grandissent ensemble.", Icon: Eye },
          ].map(({ title, text, Icon }, i) => (
            <RevealItem key={title} index={i} className={`${cardClass} flex gap-4 p-6`}>
              <IconTile icon={Icon} tone="strong" />
              <span>
                <span className="block text-[18px] font-bold text-navy-900">{title}</span>
                <span className="mt-1 block text-[14.5px] leading-relaxed text-ink-600">{text}</span>
              </span>
            </RevealItem>
          ))}
        </ul>

        {/* Positionnement : deux activités */}
        <section aria-labelledby="about-activities">
          <Reveal>
            <SectionHeading
              title={<span id="about-activities">Plus qu'un prestataire : une plateforme</span>}
              subtitle="Deux activités qui se nourrissent l'une l'autre."
            />
          </Reveal>
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {ACTIVITIES.map((a, i) => (
              <RevealItem key={a.n} index={i}>
                <button
                  type="button"
                  onClick={() => navigate(a.tab)}
                  className={`${cardClass} group relative flex h-full w-full flex-col overflow-hidden p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised lg:p-8`}
                >
                  <span className="flex items-center gap-3">
                    <IconTile icon={SECTION_ICONS[a.tab] || Rocket} />
                    <span className="font-display text-[34px] font-extrabold leading-none text-navy-100">{a.n}</span>
                  </span>
                  <span className="mt-4 text-[19px] font-bold text-navy-900">{a.title}</span>
                  <span className="mt-2 text-[14.5px] leading-relaxed text-ink-600">{a.text}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[14px] font-semibold text-gold-700">
                    {a.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </button>
              </RevealItem>
            ))}
          </ul>
        </section>

        {/* Approche */}
        <section aria-labelledby="about-approach">
          <Reveal>
            <SectionHeading title={<span id="about-approach">Notre approche : du besoin à l'impact</span>} subtitle="Une méthode simple, appliquée à chaque projet." />
          </Reveal>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {APPROACH.map(({ title, text, Icon }, i) => (
              <RevealItem key={title} index={i} className={`${cardClass} relative flex gap-4 p-5`}>
                <IconTile icon={Icon} />
                <span>
                  <span className="block text-[12px] font-bold text-gold-700">Étape {String(i + 1).padStart(2, "0")}</span>
                  <span className="block text-[16px] font-bold text-navy-900">{title}</span>
                  <span className="mt-0.5 block text-[14px] leading-relaxed text-ink-600">{text}</span>
                </span>
              </RevealItem>
            ))}
          </ol>
        </section>
      </Container>

      {/* Depuis le Sénégal, pour l'Afrique */}
      <section aria-labelledby="about-location" className="relative overflow-hidden bg-navy-900">
        <Image src="/images/hero-dakar.webp" alt="" fill sizes="100vw" className="object-cover object-[70%_50%] opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-950 via-navy-950/80 to-navy-950/20" aria-hidden="true" />
        <Reveal className="relative mx-auto max-w-[1240px] px-5 py-14 sm:px-8 lg:py-20">
          <p className="inline-flex items-center gap-2 rounded-full bg-gold-500 px-3.5 py-1.5 text-[12.5px] font-bold text-navy-950">
            <MapPin className="h-4 w-4" aria-hidden="true" /> Basés à {city}, au Sénégal
          </p>
          <h2 id="about-location" className="mt-4 max-w-2xl font-display text-[28px] font-extrabold leading-tight text-on-strong lg:text-[40px]">
            Depuis le Sénégal, <span className="text-gold-500">pour l'Afrique.</span>
          </h2>
          <p className="mt-3 max-w-xl text-[15.5px] leading-relaxed text-on-strong/80">
            Des solutions pensées à partir des réalités du terrain : connexion, énergie, paiement mobile, langues et usages locaux.
          </p>
        </Reveal>
      </section>

      <Container className="space-y-16 py-12 lg:space-y-20 lg:py-16">
        {/* Valeurs */}
        <section aria-labelledby="about-values">
          <Reveal>
            <SectionHeading title={<span id="about-values">Nos valeurs</span>} subtitle="Ce qui guide notre travail au quotidien." />
          </Reveal>
          <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {VALUES.map(({ title, text, Icon }, i) => (
              <RevealItem key={title} index={i} className={`${cardClass} flex flex-col items-center p-5 text-center`}>
                <IconTile icon={Icon} />
                <p className="mt-3 text-[15.5px] font-bold text-navy-900">{title}</p>
                <p className="mt-1 text-[13px] text-ink-600">{text}</p>
              </RevealItem>
            ))}
          </ul>
        </section>

        {/* Équipe */}
        <PartnersCofounders />

        {/* Ce que nous partageons */}
        <section aria-labelledby="about-shared">
          <Reveal>
            <SectionHeading
              title={<span id="about-shared">Ce que nous partageons</span>}
              subtitle="Une communauté dédiée au numérique, à l'innovation et aux opportunités professionnelles."
            />
          </Reveal>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {SHARED.map(({ label, Icon }, i) => (
              <RevealItem key={label} index={i} stagger={0.05} distance={20} className="flex items-center gap-3 rounded-2xl bg-ink-100 p-4">
                <IconTile icon={Icon} size="sm" tone="strong" />
                <span className="text-[14px] font-semibold text-navy-900">{label}</span>
              </RevealItem>
            ))}
          </ul>
        </section>

        {/* Programmes */}
        <section aria-labelledby="about-programs">
          <Reveal>
            <SectionHeading title={<span id="about-programs">Nos programmes</span>} subtitle="Trois façons de rejoindre l'aventure SEN AURA TECH." />
          </Reveal>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {PROGRAMS.map((p, i) => (
              <RevealItem key={p.tab} index={i}>
                <button
                  type="button"
                  onClick={() => navigate(p.tab)}
                  className={`${cardClass} group block h-full w-full p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised`}
                >
                  {SECTION_ICONS[p.tab] && <IconTile icon={SECTION_ICONS[p.tab]} />}
                  <span className="mt-4 block text-[16px] font-bold text-navy-900">{p.title}</span>
                  <span className="mt-1 block text-[14px] text-ink-600">{p.text}</span>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-gold-700">
                    Découvrir <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </span>
                </button>
              </RevealItem>
            ))}
          </ul>
        </section>

        {/* Vous avez un projet ? */}
        <section aria-labelledby="about-project" className="rounded-[24px] bg-navy-900 px-6 py-10 sm:px-10 lg:px-14">
          <Reveal>
            <h2 id="about-project" className="text-center font-display text-[26px] font-extrabold text-on-strong lg:text-[32px]">
              Vous avez un <span className="text-gold-500">projet</span> ?
            </h2>
            <p className="mt-2 text-center text-[15px] text-on-strong/75">Quatre étapes, un seul interlocuteur.</p>
          </Reveal>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROJECT_STEPS.map(({ title, Icon }, i) => (
              <RevealItem key={title} index={i} className="flex items-center gap-3 rounded-2xl bg-white/5 p-4 ring-1 ring-white/10">
                <span className="font-display text-[26px] font-extrabold text-gold-500">{String(i + 1).padStart(2, "0")}</span>
                <Icon className="h-5 w-5 shrink-0 text-on-strong/70" strokeWidth={1.8} aria-hidden="true" />
                <span className="text-[14.5px] font-semibold text-on-strong">{title}</span>
              </RevealItem>
            ))}
          </ol>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button variant="secondary" size="lg" icon={<FileText className="h-5 w-5" />} onClick={() => openQuote()}>
              Demander un devis
            </Button>
            <button
              type="button"
              onClick={() => navigate("contact")}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-on-strong/40 px-6 text-[15px] font-semibold text-on-strong transition-colors hover:bg-on-strong/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500"
            >
              <Users className="h-5 w-5" aria-hidden="true" /> Nous contacter
            </button>
          </div>
        </section>
      </Container>
    </>
  );
};

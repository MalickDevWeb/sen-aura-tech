import React, { useEffect, useMemo, useRef, useState } from "react";
import { AppWindow, GraduationCap, MapPin, Rocket, Timer } from "lucide-react";
import { useModulePage, useSystemConfig, type ShowcaseProgramItem } from "@/config/system-config";
import type { PoleType } from "@/services/api/contracts";
import { Button, Chips, Container, CtaBand, EmptyState, PageHero, SectionHeading, cardClass } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { WeeklySolutionCard } from "../components/WeeklySolutionCard";
import { WeeklySolutionDialog } from "../components/WeeklySolutionDialog";

export interface WeeklyAppsPageProps {
  onNavigate?: (tab: string) => void;
  onOpenQuoteModal?: (pole?: PoleType, title?: string) => void;
}

const PRINCIPLES = [
  { title: "Un sprint de 7 jours", text: "De l'idée au produit déployé en ligne, en une semaine.", Icon: Timer },
  {
    title: "Un problème local",
    text: "Santé, commerce, agriculture, éducation : des besoins réels du terrain.",
    Icon: MapPin,
  },
  {
    title: "Formation par l'action",
    text: "Les apprenants de l'Academy livrent aux côtés de nos ingénieurs.",
    Icon: GraduationCap,
  },
];

const ALL = "__all";

/**
 * Page « 1 Semaine = 1 Application » (onglet `une_semaine_une_solution`).
 * Les solutions viennent de `homeShowcase.weeklySolutions` (configuration système, gérée par l'administration).
 */
export const WeeklyAppsPage: React.FC<WeeklyAppsPageProps> = ({ onNavigate, onOpenQuoteModal }) => {
  const config = useSystemConfig();
  const siteNav = useSiteNav();
  const navigate = onNavigate ?? siteNav.navigate;
  const openQuote = onOpenQuoteModal ?? siteNav.openQuote;

  const weekly = config.homeShowcase?.weeklySolutions;
  const solutions = useMemo(
    () =>
      weekly?.enabled === false
        ? []
        : (weekly?.items ?? [])
            .filter((s) => s.active !== false && s.isPublished !== false)
            .sort((a, b) => (b.weekNumber ?? 0) - (a.weekNumber ?? 0)),
    [weekly],
  );

  const [sector, setSector] = useState<string>(ALL);
  const [selected, setSelected] = useState<ShowcaseProgramItem | null>(null);
  const sharedHandled = useRef(false);
  useEffect(() => {
    if (sharedHandled.current || !solutions.length || typeof window === "undefined") return;
    const sharedId = new URLSearchParams(window.location.search).get("solution");
    if (!sharedId) return;
    const match = solutions.find((s) => s.id === sharedId);
    if (match) {
      sharedHandled.current = true;
      setSelected(match);
    }
  }, [solutions]);

  const sectors = useMemo(() => {
    const counts = new Map<string, number>();
    solutions.forEach((s) => s.category && counts.set(s.category, (counts.get(s.category) ?? 0) + 1));
    return [
      { id: ALL, label: `Tous les secteurs (${solutions.length})` },
      ...Array.from(counts, ([name, n]) => ({ id: name, label: `${name} (${n})` })),
    ];
  }, [solutions]);

  const visible = sector === ALL ? solutions : solutions.filter((s) => s.category === sector);
  const proposeProblem = () => openQuote("SOLUTIONS_NUMERIQUES", "Proposition pour « 1 Semaine = 1 Application »");

  const page = useModulePage("weeklyApps");
  return (
    <>
      <PageHero
        title={page.title || "1 Semaine = 1 Application"}
        subtitle={
          page.subtitle ||
          weekly?.subtitle ||
          "Chaque semaine, nos ingénieurs et les talents de l'Academy conçoivent, développent et livrent une solution opérationnelle."
        }
        image={page.image || "/images/pages/banner-code.webp"}
        breadcrumb={[
          { label: "Accueil", tab: "home" },
          { label: "À propos", tab: "a_propos" },
          { label: "1 Semaine = 1 Application" },
        ]}
        onNavigate={navigate}
      >
        <Button variant="secondary" size="lg" icon={<Rocket className="h-5 w-5" />} onClick={proposeProblem}>
          Proposer un problème à résoudre
        </Button>
      </PageHero>

      <Container className="space-y-14 py-12 lg:py-16">
        <ul className="grid gap-4 md:grid-cols-3">
          {PRINCIPLES.map(({ title, text, Icon }) => (
            <li key={title} className={`${cardClass} flex items-start gap-4 p-5`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold-50 text-gold-600">
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-[15px] font-bold text-navy-900">{title}</span>
                <span className="mt-0.5 block text-[13.5px] text-ink-600">{text}</span>
              </span>
            </li>
          ))}
        </ul>

        <section aria-labelledby="weekly-solutions">
          <SectionHeading
            align="left"
            title={<span id="weekly-solutions">Les solutions du programme</span>}
            subtitle="Une application par semaine, classées de la plus récente à la plus ancienne."
          />

          {solutions.length === 0 ? (
            <div className="mt-6">
              <EmptyState
                icon={<AppWindow className="h-6 w-6" />}
                title="Les premières solutions arrivent bientôt"
                text="Les applications livrées chaque semaine seront présentées ici. Vous avez un besoin ? Proposez-le pour un prochain sprint."
                action={<Button onClick={proposeProblem}>Proposer un problème</Button>}
              />
            </div>
          ) : (
            <>
              {sectors.length > 2 && <Chips items={sectors} value={sector} onChange={setSector} className="mt-6" />}
              <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visible.map((item) => (
                  <li key={item.id}>
                    <WeeklySolutionCard item={item} onOpen={() => setSelected(item)} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <CtaBand
          icon={<Rocket className="h-6 w-6" />}
          title="Besoin d'une application sur mesure ?"
          text="Décrivez votre projet : nous vous répondons avec un devis gratuit."
          action={
            <Button variant="secondary" onClick={() => openQuote("SOLUTIONS_NUMERIQUES", "Application sur mesure")}>
              Demander un devis
            </Button>
          }
        />
      </Container>

      <WeeklySolutionDialog
        item={selected}
        onClose={() => setSelected(null)}
        onRequestQuote={(item) => {
          setSelected(null);
          openQuote("SOLUTIONS_NUMERIQUES", `Solution inspirée de : ${item.title}`);
        }}
      />
    </>
  );
};

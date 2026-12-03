/**
 * Gabarit unique des catalogues publics (Marketplace des Pros, Boutique) :
 * bannière + recherche, filtres rapides, panneau de filtres (latéral sur desktop,
 * tiroir sur mobile), barre d'outils, grille de cartes, état vide et squelettes.
 */
import React, { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import {
  Button,
  Container,
  Drawer,
  EmptyState,
  FilterPanel,
  PageHero,
  SearchBar,
  type FilterGroup,
  type HeroBanner,
} from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CatalogSkeleton } from "./CatalogCard";

interface CatalogLayoutProps {
  hero: {
    title: React.ReactNode;
    subtitle: React.ReactNode;
    image: string;
    imageAlt: string;
    crumb: string;
    /** Visuel de marque 16:9 qui remplace le bandeau photo (voir PageHero) */
    banner?: HeroBanner;
  };
  search: { value: string; onChange: (v: string) => void; placeholder: string; extra?: React.ReactNode };
  /** Pastilles / tuiles de catégories sous la bannière */
  quickFilters?: React.ReactNode;
  /** Panneau de filtres (desktop : colonne de gauche, mobile : tiroir) */
  filterGroups: FilterGroup[];
  onResetFilters: () => void;
  heading: React.ReactNode;
  resultCount: number;
  resultNoun: [singular: string, plural: string];
  /** Éléments à droite de la barre d'outils (tri, panier…) */
  toolbar?: React.ReactNode;
  /** Bandeau de confirmation (réservation enregistrée…) */
  notice?: React.ReactNode;
  loading?: boolean;
  empty: { icon: React.ReactNode; title: string; text: string; action?: React.ReactNode };
  /** Classes de la grille de cartes */
  gridClassName?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export const CatalogLayout: React.FC<CatalogLayoutProps> = ({
  hero,
  search,
  quickFilters,
  filterGroups,
  onResetFilters,
  heading,
  resultCount,
  resultNoun,
  toolbar,
  notice,
  loading,
  empty,
  gridClassName = "grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-3",
  footer,
  children,
}) => {
  const { navigate } = useSiteNav();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const activeFilters = filterGroups.filter((g) => g.value !== "").length + (search.value.trim() ? 1 : 0);
  const resultsId = "catalog-results";

  const scrollToResults = () =>
    document.getElementById(resultsId)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="bg-ink-50 pb-16">
      <PageHero
        title={hero.title}
        subtitle={hero.subtitle}
        image={hero.image}
        imageAlt={hero.imageAlt}
        banner={hero.banner}
        breadcrumb={[{ label: "Accueil", tab: "home" }, { label: hero.crumb }]}
        onNavigate={navigate}
      >
        <SearchBar
          value={search.value}
          onChange={search.onChange}
          onSubmit={scrollToResults}
          placeholder={search.placeholder}
          buttonLabel="Rechercher"
          extra={search.extra}
          className="max-w-[560px]"
        />
      </PageHero>

      <Container className="pt-6 sm:pt-8">
        {quickFilters}
        {notice && <div className="mt-5">{notice}</div>}

        <div className="mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[260px_minmax(0,1fr)]">
          <div className="hidden lg:block">
            <FilterPanel
              groups={filterGroups}
              className="sticky top-24"
              footer={
                activeFilters > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    fullWidth
                    className="mt-3"
                    icon={<X className="h-4 w-4" />}
                    onClick={onResetFilters}
                  >
                    Effacer les filtres
                  </Button>
                )
              }
            />
          </div>

          <section id={resultsId} aria-labelledby="catalog-heading" className="min-w-0 scroll-mt-24">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="catalog-heading"
                  className="font-display text-[20px] font-extrabold text-navy-900 sm:text-[24px]"
                >
                  {heading}
                </h2>
                <p className="text-[13.5px] text-ink-600" aria-live="polite">
                  {loading ? "Chargement…" : `${resultCount} ${resultCount > 1 ? resultNoun[1] : resultNoun[0]}`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="lg:hidden"
                  icon={<SlidersHorizontal className="h-4 w-4" />}
                  onClick={() => setFiltersOpen(true)}
                >
                  Filtres
                  {activeFilters > 0 && (
                    <span className="ml-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-navy-950">
                      {activeFilters}
                    </span>
                  )}
                </Button>
                {toolbar}
              </div>
            </div>

            {loading ? (
              <div className={gridClassName}>
                {Array.from({ length: 6 }).map((_, i) => (
                  <CatalogSkeleton key={i} />
                ))}
              </div>
            ) : resultCount === 0 ? (
              <EmptyState
                icon={empty.icon}
                title={empty.title}
                text={empty.text}
                action={
                  activeFilters > 0 ? (
                    <Button variant="outline" size="sm" onClick={onResetFilters}>
                      Réinitialiser les filtres
                    </Button>
                  ) : (
                    empty.action
                  )
                }
              />
            ) : (
              <div className={gridClassName}>{children}</div>
            )}
          </section>
        </div>

        {footer && <div className="mt-12 lg:mt-16">{footer}</div>}
      </Container>

      <Drawer
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        side="left"
        title="Filtres"
        footer={
          <div className="flex gap-2">
            {activeFilters > 0 && (
              <Button variant="ghost" onClick={onResetFilters}>
                Effacer
              </Button>
            )}
            <Button fullWidth onClick={() => setFiltersOpen(false)}>
              Voir {resultCount} {resultCount > 1 ? resultNoun[1] : resultNoun[0]}
            </Button>
          </div>
        }
      >
        <FilterPanel groups={filterGroups} className="border-0 p-0 shadow-none" />
      </Drawer>
    </div>
  );
};

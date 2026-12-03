/**
 * Gabarit unique des catalogues publics (Marketplace des Pros, Boutique) :
 * bannière + recherche, filtres rapides, panneau de filtres (latéral sur desktop,
 * tiroir sur mobile), barre d'outils, grille de cartes, état vide et squelettes.
 */
import React, { useState } from "react";
import { CheckCircle2, SlidersHorizontal, X } from "lucide-react";
import {
  Button,
  Container,
  Drawer,
  EmptyState,
  FilterPanel,
  PageHero,
  SearchBar,
  cardClass,
  type FilterGroup,
} from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";

/* ---------------- Layout ---------------- */

interface CatalogLayoutProps {
  hero: { title: React.ReactNode; subtitle: React.ReactNode; image: string; imageAlt: string; crumb: string };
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

/* ---------------- Card frame ---------------- */

interface CatalogCardProps {
  media: React.ReactNode;
  footer?: React.ReactNode;
  /** "row" : vignette + texte + action en ligne sur mobile, empilé dès sm */
  orientation?: "stack" | "row";
  className?: string;
  children: React.ReactNode;
}

export const CatalogCard: React.FC<CatalogCardProps> = ({
  media,
  footer,
  orientation = "stack",
  className = "",
  children,
}) => {
  const row = orientation === "row";
  return (
    <article
      className={`${cardClass} group flex h-full overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:shadow-raised ${
        row ? "flex-row items-center gap-3 p-3 sm:flex-col sm:items-stretch sm:gap-0 sm:p-0" : "flex-col"
      } ${className}`}
    >
      {media}
      <div className={`flex min-w-0 flex-1 flex-col ${row ? "sm:px-5 sm:pt-4" : "px-3 pt-3 sm:px-4 sm:pt-4"}`}>
        {children}
      </div>
      {footer && <div className={row ? "shrink-0 sm:mt-auto sm:p-5 sm:pt-4" : "mt-auto p-3 pt-3 sm:p-4"}>{footer}</div>}
    </article>
  );
};

export const CatalogSkeleton: React.FC = () => (
  <div className={`${cardClass} animate-pulse overflow-hidden`} aria-hidden="true">
    <div className="aspect-[4/3] bg-ink-100" />
    <div className="space-y-2 p-4">
      <div className="h-3 w-1/3 rounded-full bg-ink-100" />
      <div className="h-4 w-3/4 rounded-full bg-ink-100" />
      <div className="h-9 w-full rounded-full bg-ink-100" />
    </div>
  </div>
);

/* ---------------- Confirmation ---------------- */

export const CatalogNotice: React.FC<{
  title: React.ReactNode;
  text?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
}> = ({ title, text, action, onDismiss }) => (
  <div
    role="status"
    className="flex flex-col gap-3 rounded-2xl border border-gold-200 bg-gold-50 p-4 sm:flex-row sm:items-center"
  >
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-500 text-navy-950">
      <CheckCircle2 className="h-5 w-5" />
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-[14.5px] font-bold text-navy-900">{title}</p>
      {text && <p className="text-[13px] text-ink-700">{text}</p>}
    </div>
    <div className="flex items-center gap-2">
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Fermer"
          className="flex h-9 w-9 items-center justify-center rounded-full text-ink-500 hover:bg-gold-100 hover:text-navy-900"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  </div>
);

/** Petit sélecteur sans libellé visible (tri, ville dans la barre de recherche). */
export const InlineSelect: React.FC<{
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  label: string;
  prefix?: string;
  className?: string;
}> = ({ value, onChange, options, label, prefix, className = "" }) => (
  <label
    className={`relative inline-flex h-9 items-center gap-1 rounded-full border border-ink-200 bg-white pl-4 pr-2 text-[13px] text-navy-900 ${className}`}
  >
    {prefix && <span className="hidden whitespace-nowrap text-ink-600 sm:inline">{prefix}</span>}
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={label}
      className="h-full min-w-0 cursor-pointer bg-transparent pr-1 font-semibold focus:outline-none"
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  </label>
);

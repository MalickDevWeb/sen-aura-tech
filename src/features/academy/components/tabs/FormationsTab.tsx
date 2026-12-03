import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Code2,
  GraduationCap,
  LayoutGrid,
  Network,
  Sparkles,
  Kanban,
} from "lucide-react";
import {
  Button,
  Card,
  Chips,
  EmptyState,
  FilterPanel,
  SearchBar,
  SectionHeading,
  cardClass,
  RevealItem,
} from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CourseCard } from "../CourseCard";
import { CertificateVerifier } from "../CertificateVerifier";
import { AcademyCourse, CATEGORIES, CategoryKey } from "../courseUtils";

const CATEGORY_ICONS: Record<CategoryKey, React.ReactNode> = {
  dev: <Code2 className="h-4 w-4" />,
  ia: <Sparkles className="h-4 w-4" />,
  reseaux: <Network className="h-4 w-4" />,
  gestion: <Kanban className="h-4 w-4" />,
  autres: <LayoutGrid className="h-4 w-4" />,
};

const PREVIEW_COUNT = 6;

interface FormationsTabProps {
  courses: AcademyCourse[];
  isLoading: boolean;
  enrolledIds: string[];
  onOpenCourse: (course: AcademyCourse) => void;
}

const SkeletonCard = () => (
  <div className={`${cardClass} flex animate-pulse overflow-hidden sm:flex-col`} aria-hidden="true">
    <div className="h-28 w-28 shrink-0 bg-ink-100 sm:aspect-[16/10] sm:h-auto sm:w-full" />
    <div className="flex-1 space-y-2.5 p-4">
      <div className="h-4 w-3/4 rounded bg-ink-100" />
      <div className="h-3 w-1/2 rounded bg-ink-100" />
      <div className="h-8 w-full rounded-full bg-ink-100" />
    </div>
  </div>
);

export const FormationsTab: React.FC<FormationsTabProps> = ({ courses, isLoading, enrolledIds, onOpenCourse }) => {
  const { openQuote } = useSiteNav();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"" | CategoryKey>("");
  const [showAll, setShowAll] = useState(false);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    courses.forEach((c) => (m[c.categoryKey] = (m[c.categoryKey] || 0) + 1));
    return m;
  }, [courses]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses
      .filter((c) => !category || c.categoryKey === category)
      .filter((c) => !q || [c.title, c.instructor, c.category].some((s) => s.toLowerCase().includes(q)))
      .sort((a, b) => b.studentsCount - a.studentsCount || b.rating - a.rating);
  }, [courses, query, category]);

  const filtering = !!query.trim() || !!category;
  const visible = showAll || filtering ? filtered : filtered.slice(0, PREVIEW_COUNT);
  const hasMore = !showAll && !filtering && filtered.length > PREVIEW_COUNT;
  const resetFilters = () => {
    setQuery("");
    setCategory("");
  };

  return (
    <div className="space-y-10">
      <div className="grid gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div className="hidden lg:block">
          <FilterPanel
            className="sticky top-24"
            groups={[
              {
                id: "categories",
                title: "Catégories",
                value: category,
                onChange: (v) => setCategory(v as "" | CategoryKey),
                options: CATEGORIES.map((c) => ({
                  value: c.key,
                  label: c.label,
                  icon: CATEGORY_ICONS[c.key],
                  count: counts[c.key] || 0,
                })),
              },
            ]}
          />
        </div>

        <div className="min-w-0 space-y-5">
          <SearchBar
            value={query}
            onChange={setQuery}
            placeholder="Rechercher une formation…"
            buttonLabel="Rechercher"
          />

          <Chips<"" | CategoryKey>
            className="lg:hidden"
            value={category}
            onChange={setCategory}
            items={[
              { id: "", label: "Toutes" },
              ...CATEGORIES.map((c) => ({ id: c.key, label: c.label, icon: CATEGORY_ICONS[c.key] })),
            ]}
          />

          <SectionHeading
            align="left"
            title={filtering ? "Résultats" : "Formations populaires"}
            subtitle={
              isLoading
                ? "Chargement du catalogue…"
                : `${filtered.length} formation${filtered.length > 1 ? "s" : ""}${filtering ? " trouvée" + (filtered.length > 1 ? "s" : "") : " disponible" + (filtered.length > 1 ? "s" : "")}`
            }
          />

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : visible.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {visible.map((c, i) => (
                <RevealItem key={c.id} index={i}>
                  <CourseCard course={c} enrolled={enrolledIds.includes(c.id)} onOpen={() => onOpenCourse(c)} />
                </RevealItem>
              ))}
            </ul>
          ) : courses.length ? (
            <EmptyState
              icon={<GraduationCap className="h-6 w-6" />}
              title="Aucune formation ne correspond"
              text="Essayez un autre mot-clé ou une autre catégorie."
              action={
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Réinitialiser les filtres
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={<GraduationCap className="h-6 w-6" />}
              title="Le catalogue arrive bientôt"
              text="Nos prochaines sessions sont en préparation. Dites-nous quelle formation vous intéresse, nous vous recontactons."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openQuote("ACADEMY", "Demande d'information formation")}
                >
                  Être informé des sessions
                </Button>
              }
            />
          )}

          {hasMore && (
            <div className="flex justify-center">
              <Button variant="outline" onClick={() => setShowAll(true)} iconRight={<ArrowRight className="h-4 w-4" />}>
                Voir toutes les formations
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card padding="lg" className="flex flex-col">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-50 text-navy-700">
              <BadgeCheck className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-[17px] font-bold text-navy-900">Vérifier un certificat</h3>
              <p className="mt-0.5 text-[13.5px] text-ink-600">
                Saisissez le numéro inscrit sur le certificat SEN AURA Academy.
              </p>
            </div>
          </div>
          <div className="mt-5">
            <CertificateVerifier inputId="academy-verify-formations" inline />
          </div>
        </Card>

        <Card padding="lg" className="flex flex-col">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold-100 text-gold-700">
              <Briefcase className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-[17px] font-bold text-navy-900">Formations pour les entreprises</h3>
              <p className="mt-0.5 text-[13.5px] text-ink-600">
                Programmes sur mesure pour vos équipes : dans vos locaux, en ligne ou en hybride.
              </p>
            </div>
          </div>
          <div className="mt-5">
            <Button
              variant="outline"
              onClick={() => openQuote("ACADEMY", "Formation intra-entreprise")}
              iconRight={<ArrowRight className="h-4 w-4" />}
            >
              Demander un programme
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};

import React, { useMemo, useState } from "react";
import { ArrowRight, Code2, GraduationCap, LayoutGrid, Network, Sparkles, Kanban } from "lucide-react";
import { Button, Chips, EmptyState, FilterPanel, SearchBar, SectionHeading, RevealItem } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CourseCard } from "../../CourseCard";
import { AcademyCourse, CATEGORIES, CategoryKey } from "../../courseUtils";
import { SkeletonCard } from "./SkeletonCard";
import { FormationsExtras } from "./FormationsExtras";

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

      <FormationsExtras />
    </div>
  );
};

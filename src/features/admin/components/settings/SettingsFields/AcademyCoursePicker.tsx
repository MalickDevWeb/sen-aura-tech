import React, { useEffect, useId, useMemo, useState } from "react";
import { Badge, Button, Input, inputClass } from "@/shared/ui";
import { adminCoursesApi, type TrainerCourseDTO } from "@/services/api/endpoints/academy";

export interface AcademyCourseSelection {
  id: string;
  title: string;
}

interface Props {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  onChange: (course: AcademyCourseSelection | null) => void;
}

type StatusFilter = "all" | "PUBLIE" | "BROUILLON";

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("fr");

export const AcademyCoursePicker: React.FC<Props> = ({ label, hint, error, value, onChange }) => {
  const categoryId = useId();
  const statusId = useId();
  const [courses, setCourses] = useState<TrainerCourseDTO[]>([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadCourses = async () => {
      try {
        const result = await adminCoursesApi.list();
        if (!active) return;
        if (!result.ok || !result.data) {
          setLoadError(result.error || "La liste des formations est indisponible.");
          return;
        }
        setCourses(result.data.courses);
      } catch (cause) {
        if (active) {
          setLoadError(cause instanceof Error ? cause.message : "La liste des formations n’a pas pu être chargée.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadCourses();
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () =>
      [...new Set(courses.map((course) => course.category.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [courses],
  );
  const normalizedQuery = normalize(query.trim());
  const matches = useMemo(
    () =>
      courses.filter((course) => {
        const matchesQuery =
          !normalizedQuery ||
          normalize(`${course.title} ${course.category} ${course.instructorName}`).includes(normalizedQuery);
        return (
          matchesQuery && (!category || course.category === category) && (status === "all" || course.status === status)
        );
      }),
    [category, courses, normalizedQuery, status],
  );
  const selected = courses.find((course) => course.id === value);
  const visible = matches.slice(0, 12);

  return (
    <div className="space-y-3">
      <Input
        name="courseSearch"
        type="search"
        label={label}
        hint={hint}
        error={error}
        placeholder="Rechercher par formation, catégorie ou formateur…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor={categoryId} className="mb-1 block text-[12.5px] font-semibold text-navy-900">
            Catégorie
          </label>
          <select
            id={categoryId}
            className={inputClass}
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="">Toutes les catégories</option>
            {categories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={statusId} className="mb-1 block text-[12.5px] font-semibold text-navy-900">
            Statut
          </label>
          <select
            id={statusId}
            className={inputClass}
            value={status}
            onChange={(event) => setStatus(event.target.value as StatusFilter)}
          >
            <option value="all">Tous les statuts</option>
            <option value="PUBLIE">Publiées</option>
            <option value="BROUILLON">Brouillons</option>
          </select>
        </div>
      </div>

      {selected && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <Badge tone="success">Sélectionnée</Badge>
            <span className="truncate text-[13px] font-semibold text-navy-900">{selected.title}</span>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            Retirer
          </Button>
        </div>
      )}

      <div
        className="max-h-56 overflow-y-auto rounded-xl border border-ink-200 bg-white p-1"
        role="listbox"
        aria-label="Formations correspondant aux filtres"
      >
        {loading ? (
          <p className="px-3 py-4 text-[13px] text-ink-600">Chargement des formations…</p>
        ) : loadError ? (
          <p role="alert" className="px-3 py-4 text-[13px] text-danger-600">
            {loadError}
          </p>
        ) : visible.length === 0 ? (
          <p className="px-3 py-4 text-[13px] text-ink-600">
            {courses.length ? "Aucune formation ne correspond à ces filtres." : "Aucune formation disponible."}
          </p>
        ) : (
          <>
            {visible.map((course) => (
              <button
                key={course.id}
                type="button"
                role="option"
                aria-selected={course.id === value}
                onClick={() => {
                  onChange({ id: course.id, title: course.title });
                  setQuery(course.title);
                }}
                className={`flex w-full items-start justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors hover:bg-navy-50 ${
                  course.id === value ? "bg-navy-50" : ""
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-navy-900">{course.title}</span>
                  <span className="block truncate text-[12px] text-ink-600">
                    {[course.category, course.instructorName].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <Badge tone={course.status === "PUBLIE" ? "success" : "neutral"}>
                  {course.status === "PUBLIE" ? "Publiée" : "Brouillon"}
                </Badge>
              </button>
            ))}
            {matches.length > visible.length && (
              <p className="px-3 py-2 text-[12px] text-ink-600">
                {matches.length} résultats. Affinez la recherche pour réduire la liste.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
};

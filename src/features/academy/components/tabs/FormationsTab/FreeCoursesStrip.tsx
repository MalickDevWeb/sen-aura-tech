/**
 * Bandeau « Commencer gratuitement » du catalogue Academy : jusqu'à 3 formations gratuites (0 FCFA), inscription
 * immédiate sans paiement, et un lien vers toutes les formations gratuites (filtre « Gratuites »).
 */
import React from "react";
import { ArrowRight, Gift } from "lucide-react";
import { Button, IconTile, RevealItem } from "@/shared/ui";
import { CourseCard } from "../../CourseCard";
import type { AcademyCourse } from "../../courseUtils";

const SHOWN = 3;

export const FreeCoursesStrip: React.FC<{
  courses: AcademyCourse[];
  enrolledIds: string[];
  onOpenCourse: (course: AcademyCourse) => void;
  onSeeAll: () => void;
}> = ({ courses, enrolledIds, onOpenCourse, onSeeAll }) => {
  if (!courses.length) return null;
  return (
    <section
      aria-labelledby="free-courses-title"
      className="rounded-3xl border border-gold-200 bg-gold-50/60 p-4 sm:p-5"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <IconTile icon={Gift} tone="strong" />
          <div>
            <h2 id="free-courses-title" className="text-[17px] font-extrabold text-navy-900">
              Commencer gratuitement
            </h2>
            <p className="text-[13px] text-ink-600">
              {courses.length} formation{courses.length > 1 ? "s" : ""} offerte{courses.length > 1 ? "s" : ""} :
              inscription immédiate, sans paiement.
            </p>
          </div>
        </div>
        {courses.length > SHOWN && (
          <Button variant="outline" size="sm" onClick={onSeeAll} iconRight={<ArrowRight className="h-4 w-4" />}>
            Toutes les formations gratuites
          </Button>
        )}
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {courses.slice(0, SHOWN).map((c, i) => (
          <RevealItem key={c.id} index={i}>
            <CourseCard course={c} enrolled={enrolledIds.includes(c.id)} onOpen={() => onOpenCourse(c)} />
          </RevealItem>
        ))}
      </ul>
    </section>
  );
};

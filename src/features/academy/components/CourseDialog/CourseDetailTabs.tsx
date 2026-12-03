/** Onglets « Description » (texte + programme) et « Avis » de la fiche formation. */
import React from "react";
import { EmptyState, Rating, Tabs } from "@/shared/ui";
import type { AcademyCourse } from "../courseUtils";

export type DetailTab = "description" | "avis";

export const CourseDetailTabs: React.FC<{
  course: AcademyCourse;
  tab: DetailTab;
  setTab: (tab: DetailTab) => void;
}> = ({ course, tab, setTab }) => {
  const description =
    course.description ||
    `Formation ${course.category} animée par ${course.instructor}${course.instructorRole ? `, ${course.instructorRole}` : ""}. ` +
      `Cours pratiques, supports téléchargeables et accompagnement par l'équipe pédagogique SEN AURA Academy${course.duration ? ` sur ${course.duration}` : ""}.`;

  return (
    <>
      <Tabs<DetailTab>
        className="mt-5"
        value={tab}
        onChange={setTab}
        items={[
          { id: "description", label: "Description" },
          { id: "avis", label: `Avis${course.reviews.length ? ` (${course.reviews.length})` : ""}` },
        ]}
      />

      <div className="min-h-[120px] pt-4">
        {tab === "description" ? (
          <div className="space-y-4">
            <p className="text-[14.5px] leading-relaxed text-ink-700">{description}</p>
            {course.curriculum.length > 0 && (
              <div>
                <h3 className="text-[14px] font-bold text-navy-900">Programme</h3>
                <ol className="mt-2 space-y-1.5">
                  {course.curriculum.map((m, i) => (
                    <li key={`${i}-${m}`} className="flex gap-2.5 text-[13.5px] text-ink-700">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-50 text-[11px] font-bold text-navy-700">
                        {i + 1}
                      </span>
                      {m}
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        ) : course.reviews.length ? (
          <ul className="divide-y divide-ink-100">
            {course.reviews.map((r, i) => (
              <li key={i} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-navy-900">{r.author}</span>
                  <Rating value={r.rating} />
                </div>
                <p className="mt-1 text-[13.5px] text-ink-700">{r.comment}</p>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            title="Aucun avis pour le moment"
            text="Les avis des apprenants apparaîtront ici après les premières sessions."
          />
        )}
      </div>
    </>
  );
};

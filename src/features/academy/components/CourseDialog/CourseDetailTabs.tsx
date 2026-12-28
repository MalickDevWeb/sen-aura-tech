/** Onglets « Description » (texte + programme) et « Avis » de la fiche formation. */
import React from "react";
import { EmptyState, Rating, Tabs } from "@/shared/ui";
import type { AcademyCourse } from "../courseUtils";

export type DetailTab = "description" | "avis";

/** Rendu sécurisé de texte enrichi léger (# Titre, ## Sous-titre, **gras**, listes `- ` / `• `). */
function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-bold text-navy-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedDescription({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: string) => {
    if (!listItems.length) return;
    blocks.push(
      <ul key={keyPrefix} className="space-y-1.5 pl-1">
        {listItems.map((item, idx) => (
          <li key={idx} className="flex items-start gap-2 text-[14.5px] leading-relaxed text-ink-700">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-500" aria-hidden="true" />
            <span>{renderInlineBold(item)}</span>
          </li>
        ))}
      </ul>,
    );
    listItems = [];
  };

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`list-${index}`);
      return;
    }
    if (line.startsWith("- ") || line.startsWith("• ")) {
      listItems.push(line.slice(2).trim());
      return;
    }
    flushList(`list-before-${index}`);
    if (line.startsWith("## ")) {
      blocks.push(
        <h4 key={`h4-${index}`} className="pt-2 text-[14.5px] font-bold text-navy-800">
          {renderInlineBold(line.slice(3).trim())}
        </h4>,
      );
    } else if (line.startsWith("# ")) {
      blocks.push(
        <h3 key={`h3-${index}`} className="pt-2 text-[15.5px] font-extrabold text-navy-900">
          {renderInlineBold(line.slice(2).trim())}
        </h3>,
      );
    } else {
      blocks.push(
        <p key={`p-${index}`} className="text-[14.5px] leading-relaxed text-ink-700">
          {renderInlineBold(line)}
        </p>,
      );
    }
  });
  flushList("list-end");

  return <div className="space-y-2.5">{blocks}</div>;
}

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
            <FormattedDescription text={description} />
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

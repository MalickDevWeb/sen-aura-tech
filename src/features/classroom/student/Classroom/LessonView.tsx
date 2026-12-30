/** Salle de classe : affichage d une leçon. */
import React from "react";
import { ExternalLink, FileText } from "lucide-react";
import { RichTextPreview } from "@/shared/components/RichTextEditor";
import { type ClassroomDTO, type LessonDTO } from "@/services/api/contract/domains/classroom";
import { isPdf, isVideoFile, youtubeEmbed } from "../../utils";

export type Assignment = ClassroomDTO["assignments"][number];

/** Lecteur d'une leçon */
export const LessonView: React.FC<{ lesson: LessonDTO }> = ({ lesson }) => {
  const yt = youtubeEmbed(lesson.url);
  return (
    <div className="space-y-4">
      {lesson.type === "VIDEO" && yt && (
        <div className="aspect-video overflow-hidden rounded-2xl bg-navy-950">
          <iframe
            src={yt}
            title={lesson.title}
            className="h-full w-full"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
          />
        </div>
      )}
      {lesson.type === "VIDEO" && !yt && lesson.url && isVideoFile(lesson.url) && (
        // Vidéo de cours fournie par le formateur (pas de sous-titres pour l'instant)
        <video src={lesson.url} controls className="aspect-video w-full rounded-2xl bg-navy-950" />
      )}
      {lesson.type === "PDF" && lesson.url && (
        <div className="space-y-2">
          {isPdf(lesson.url) && (
            <iframe
              src={lesson.url}
              title={lesson.title}
              className="h-[520px] w-full rounded-2xl border border-ink-200 bg-white"
            />
          )}
          <a
            href={lesson.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-navy-900 underline"
          >
            Ouvrir le document <ExternalLink className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      )}
      {(lesson.type === "LIEN" || (lesson.type === "VIDEO" && lesson.url && !yt && !isVideoFile(lesson.url))) &&
        lesson.url && (
          <a
            href={lesson.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 rounded-2xl border border-ink-200 bg-white p-4 hover:border-gold-400"
          >
            <ExternalLink className="h-5 w-5 text-gold-700" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold text-navy-900">Ouvrir la leçon</span>
              <span className="block truncate text-[12.5px] text-ink-600">{lesson.url}</span>
            </span>
          </a>
        )}
      {lesson.type === "TEXTE" && (
        <div className="whitespace-pre-line rounded-2xl bg-white p-5 text-[15px] leading-relaxed text-navy-900 ring-1 ring-ink-100">
          <RichTextPreview value={lesson.content || ""} />
        </div>
      )}
      {lesson.resources.length > 0 && (
        <div>
          <p className="mb-2 text-[13.5px] font-bold text-navy-900">Ressources</p>
          <ul className="space-y-1.5">
            {lesson.resources.map((r) => (
              <li key={r.id}>
                <a
                  href={r.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[14px] font-semibold text-navy-900 hover:text-gold-700"
                >
                  <FileText className="h-4 w-4 text-gold-700" aria-hidden="true" /> {r.title}{" "}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

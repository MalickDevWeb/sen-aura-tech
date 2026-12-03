/** Aperçu de la fiche Academy, mis à jour en direct pendant la saisie. */
import React from "react";
import { Clock } from "lucide-react";
import { formatCurrency } from "@/config/constants";
import { Card } from "@/shared/ui";
import { MediaThumb } from "@/shared/components/workspace/SpaceKit";
import type { CourseUploadFormState } from "./useCourseUploadForm";

export const CoursePreviewAside: React.FC<{ f: CourseUploadFormState; currency: "FCFA" | "EUR" }> = ({
  f,
  currency,
}) => {
  const { mainMediaUrl, mediaType, previewPrice } = f;
  return (
    <aside className="min-w-0 space-y-3 xl:sticky xl:top-24">
      <p className="text-[13px] font-semibold text-ink-600">Aperçu de la fiche Academy</p>
      <Card padding="none" className="overflow-hidden">
        <div className="flex aspect-video items-center justify-center bg-ink-50">
          {mainMediaUrl ? (
            mediaType === "video" ? (
              <video src={mainMediaUrl} className="h-full w-full object-cover" controls playsInline />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={mainMediaUrl} alt="" className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            )
          ) : (
            <MediaThumb alt="Aucun média" size={56} />
          )}
        </div>
        <div className="space-y-1.5 p-4">
          <p className="text-[12px] font-semibold text-gold-700">
            {f.category} · {f.level}
          </p>
          <p className="text-[15px] font-bold leading-snug text-navy-900">{f.title || "Titre de la formation"}</p>
          {f.description && <p className="line-clamp-2 text-[13px] text-ink-600">{f.description}</p>}
          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="inline-flex items-center gap-1 text-[12.5px] text-ink-600">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {f.duration || "—"}
            </span>
            <span className="text-[16px] font-extrabold text-navy-900">
              {f.price === "" ? "—" : previewPrice === 0 ? "Gratuit" : formatCurrency(previewPrice, currency)}
            </span>
          </div>
        </div>
      </Card>
    </aside>
  );
};

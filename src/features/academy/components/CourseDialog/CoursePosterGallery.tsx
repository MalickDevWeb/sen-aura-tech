import React, { useEffect, useState } from "react";
import { Maximize2 } from "lucide-react";
import { cloudinaryImage } from "@/shared/utils/media";
import { CourseThumb } from "../CourseCard";
import type { AcademyCourse } from "../courseUtils";
import { PosterZoomModal } from "./PosterZoomModal";

/** Galerie d'affiches et supports complémentaires d'une formation. */
export const CoursePosterGallery: React.FC<{ course: AcademyCourse }> = ({ course }) => {
  const images = [course.thumbnail, ...course.attachmentImages].filter(
    (url, idx, arr): url is string => !!url && arr.indexOf(url) === idx,
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setActiveIdx(0);
    setZoomed(false);
  }, [course.id]);

  const activeSrc = images[activeIdx] ?? course.thumbnail;

  return (
    <>
      <div className="relative overflow-hidden bg-navy-950">
        <CourseThumb src={activeSrc} alt={course.title} fit="contain" className="h-64 w-full sm:h-80" />
        {activeSrc && (
          <button
            type="button"
            onClick={() => setZoomed(true)}
            className="absolute bottom-3 right-3 z-[2] inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-[12px] font-semibold text-navy-900 shadow-card transition hover:bg-white"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            Voir l&apos;affiche en grand
          </button>
        )}
      </div>

      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-b border-ink-100 bg-ink-50/70 px-5 py-2.5 sm:px-7">
          {images.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Afficher le visuel ${idx + 1}`}
              aria-pressed={idx === activeIdx}
              className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition ${
                idx === activeIdx ? "border-gold-500 shadow-xs" : "border-transparent opacity-70 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cloudinaryImage(url, 240)} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      <PosterZoomModal open={zoomed} src={activeSrc} title={course.title} onClose={() => setZoomed(false)} />
    </>
  );
};

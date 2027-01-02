import React, { useEffect, useState } from "react";
import { GraduationCap, Maximize2 } from "lucide-react";
import { cloudinaryImage } from "@/shared/utils/media";
import type { AcademyCourse } from "../courseUtils";
import { PosterZoomModal } from "./PosterZoomModal";

/** Galerie d'affiches et supports complémentaires d'une formation (format colonne fidèle à l'affiche). */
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
    <div className="space-y-2.5">
      {activeSrc ? (
        <div
          onClick={() => setZoomed(true)}
          className="group relative cursor-zoom-in overflow-hidden rounded-2xl border border-ink-200 bg-ink-50 shadow-sm"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cloudinaryImage(activeSrc, 960)}
            alt={course.title}
            referrerPolicy="no-referrer"
            className="block h-auto max-h-[400px] w-full object-contain transition duration-200 group-hover:scale-[1.02]"
          />
          <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full border border-ink-200 bg-white/95 px-2.5 py-1 text-[11.5px] font-semibold text-navy-900 shadow-sm">
            <Maximize2 className="h-3 w-3" aria-hidden="true" /> Agrandir
          </span>
        </div>
      ) : (
        <div className="flex aspect-[4/5] items-center justify-center rounded-2xl bg-navy-50 text-navy-300">
          <GraduationCap className="h-12 w-12" strokeWidth={1.5} />
        </div>
      )}

      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {images.map((url, idx) => (
            <button
              key={url}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Afficher le visuel ${idx + 1}`}
              aria-pressed={idx === activeIdx}
              className={`h-14 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${
                idx === activeIdx ? "border-gold-500 shadow-xs" : "border-ink-100 opacity-70 hover:opacity-100"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cloudinaryImage(url, 240)}
                alt=""
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      <PosterZoomModal
        open={zoomed}
        images={images}
        activeIdx={activeIdx}
        title={course.title}
        onChangeIdx={setActiveIdx}
        onClose={() => setZoomed(false)}
      />
    </div>
  );
};

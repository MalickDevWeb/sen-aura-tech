import React, { useState } from "react";
import { ArrowRight, CalendarDays, Maximize2 } from "lucide-react";
import type { BootcampItem } from "@/config/system-config";
import { cloudinaryImage } from "@/shared/utils/media";
import { BootcampDetailModal } from "./BootcampDetailModal";

export const BootcampCard: React.FC<{ bootcamp: BootcampItem; onApply: (title: string) => void }> = ({
  bootcamp,
  onApply,
}) => {
  const [open, setOpen] = useState(false);
  const description = bootcamp.desc.trim();
  const summary = description.toLowerCase().startsWith(bootcamp.title.trim().toLowerCase())
    ? description
        .slice(bootcamp.title.length)
        .replace(/^[:\s-]+/, "")
        .trim()
    : description;
  return (
    <>
      <article className="flex h-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-gold-400 hover:shadow-md">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Voir le bootcamp ${bootcamp.title}`}
          className="relative h-44 w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-slate-100 bg-slate-50"
        >
          {bootcamp.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cloudinaryImage(bootcamp.imageUrl, 960)}
              alt={`Affiche ${bootcamp.title}`}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-contain p-1.5"
            />
          ) : (
            <span className="flex h-full items-center justify-center text-[13px] font-semibold text-ink-500">
              Visuel à venir
            </span>
          )}
          {bootcamp.imageUrl && (
            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2 py-0.5 text-[10.5px] font-semibold text-slate-800 shadow-xs">
              <Maximize2 className="h-2.5 w-2.5" /> Zoom
            </span>
          )}
        </button>
        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            <span className="inline-flex rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-bold text-navy-900">
              {bootcamp.tag}
            </span>
            <h3 className="mt-2 line-clamp-2 text-[17px] font-extrabold text-navy-900">{bootcamp.title}</h3>
            <p className="mt-1 flex items-center gap-1 text-[12px] text-ink-600">
              <CalendarDays className="h-3.5 w-3.5 text-gold-600" /> {bootcamp.duration}
            </p>
            <p className="mt-2 line-clamp-3 whitespace-pre-line text-[13px] leading-relaxed text-ink-600">{summary}</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            style={{ backgroundColor: "#0B1B3A", color: "#FFFFFF" }}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[12px] font-bold transition hover:opacity-90"
          >
            Voir le bootcamp <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </article>
      {open && <BootcampDetailModal bootcamp={bootcamp} onClose={() => setOpen(false)} onApply={onApply} />}
    </>
  );
};

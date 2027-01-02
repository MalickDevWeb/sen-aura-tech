import React, { useState } from "react";
import { CalendarDays, Maximize2, X } from "lucide-react";
import type { BootcampItem } from "@/config/system-config";
import { ShareButtons } from "@/shared/components/ShareButtons";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";
import { Badge, Button } from "@/shared/ui";
import { cloudinaryImage } from "@/shared/utils/media";
import { openExternal } from "@/services/notifications";
import { BootcampDescription } from "./BootcampDescription";

const bootcampUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("academy", { bootcamp: id })}`;

export const BootcampDetailModal: React.FC<{
  bootcamp: BootcampItem;
  onClose: () => void;
  onApply: (title: string) => void;
}> = ({ bootcamp, onClose, onApply }) => {
  const [zoomed, setZoomed] = useState(false);
  const openLink = (url?: string) => url?.trim() && openExternal(url.trim());
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={bootcamp.title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer le bootcamp"
          className="absolute right-4 top-4 rounded-full border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex flex-wrap gap-2 pr-10">
          <Badge tone="gold">{bootcamp.tag}</Badge>
          <Badge tone="navy">
            <CalendarDays className="h-3 w-3" /> {bootcamp.duration}
          </Badge>
        </div>
        <h3 className="mt-3 text-[20px] font-extrabold text-navy-900">{bootcamp.title}</h3>
        <div className={bootcamp.imageUrl ? "mt-4 grid gap-5 md:grid-cols-[260px_1fr]" : "mt-4"}>
          {bootcamp.imageUrl && (
            <button
              type="button"
              onClick={() => setZoomed(true)}
              className="group relative cursor-zoom-in overflow-hidden rounded-xl border border-slate-200 bg-slate-50"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cloudinaryImage(bootcamp.imageUrl, 960)}
                alt={bootcamp.title}
                className="block h-auto w-full object-contain transition duration-200 group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-900 shadow-sm">
                <Maximize2 className="h-3 w-3" /> Agrandir
              </span>
            </button>
          )}
          <BootcampDescription description={bootcamp.desc} />
        </div>
        {bootcamp.modules?.length ? (
          <section className="mt-5 rounded-xl bg-slate-50 p-4">
            <p className="text-[11.5px] font-bold uppercase tracking-wider text-gold-700">Programme</p>
            <ol className="mt-2 space-y-2">
              {bootcamp.modules.map((module, index) => (
                <li key={`${module}-${index}`} className="flex gap-2 text-[13.5px] text-ink-700">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-navy-900 text-[10px] font-bold text-white">
                    {index + 1}
                  </span>
                  <span>{module}</span>
                </li>
              ))}
            </ol>
          </section>
        ) : null}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {bootcamp.directRegistration === true && (
            <Button
              fullWidth
              onClick={() => {
                onClose();
                onApply(bootcamp.title);
              }}
            >
              Postuler sur SEN AURA TECH
            </Button>
          )}
          {bootcamp.externalUrl?.trim() && (
            <Button variant="outline" onClick={() => openLink(bootcamp.externalUrl)}>
              Lien d'inscription
            </Button>
          )}
          {bootcamp.whatsappUrl?.trim() && (
            <Button variant="outline" onClick={() => openLink(bootcamp.whatsappUrl)}>
              WhatsApp individuel
            </Button>
          )}
          {bootcamp.whatsappGroupUrl?.trim() && (
            <Button variant="outline" onClick={() => openLink(bootcamp.whatsappGroupUrl)}>
              Groupe WhatsApp
            </Button>
          )}
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-ink-600">Partager</span>
          <ShareButtons
            url={bootcampUrl(bootcamp.id)}
            subject={`le bootcamp « ${bootcamp.title} »`}
            text={`SEN AURA TECH — ${bootcamp.title}. Découvrez le bootcamp :`}
          />
        </div>
      </div>
      {zoomed && bootcamp.imageUrl && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cloudinaryImage(bootcamp.imageUrl, 1600)}
            alt={bootcamp.title}
            className="max-h-[92vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};

import React, { useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  GraduationCap,
  HandHeart,
  Laptop,
  MapPin,
  Maximize2,
} from "lucide-react";
import { OFFER_TYPE_LABELS, WORK_MODE_LABELS, type OfferType } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { SITE_ORIGIN, pathForTab } from "@/shared/routes";
import { formatDate } from "@/shared/utils/format";
import { offerVisual } from "./offer-visuals";
import { OfferDetailModal } from "./OfferDetailModal";

export const offerUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("rejoindre", { offre: id })}`;

const TYPE_ICONS: Record<OfferType, React.ReactNode> = {
  EMPLOI: <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />,
  STAGE: <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />,
  FREELANCE: <Laptop className="h-3.5 w-3.5" aria-hidden="true" />,
  BENEVOLAT: <HandHeart className="h-3.5 w-3.5" aria-hidden="true" />,
};

export const OfferCard: React.FC<{
  offer: PublicOfferDTO;
  onApply: (o: PublicOfferDTO) => void;
  highlighted?: boolean;
}> = ({ offer, onApply, highlighted }) => {
  const [open, setOpen] = useState(!!highlighted);

  return (
    <>
      <article
        className={`flex h-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-gold-400 hover:shadow-md ${
          highlighted ? "ring-2 ring-gold-500" : ""
        }`}
      >
        <div
          onClick={() => setOpen(true)}
          className="relative h-44 w-full shrink-0 cursor-pointer overflow-hidden rounded-xl border border-slate-100 bg-slate-50 sm:h-auto sm:min-h-[168px] sm:w-44"
        >
          <Image
            src={offerVisual(offer)}
            alt={offer.imageUrl ? `Affiche ${offer.title}` : offer.title}
            fill
            unoptimized={!!offer.imageUrl}
            sizes="(min-width: 640px) 176px, 100vw"
            className={offer.imageUrl ? "object-contain p-1.5" : "object-cover"}
          />
          {offer.imageUrl && (
            <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2 py-0.5 text-[10.5px] font-semibold text-slate-800 shadow-xs">
              <Maximize2 className="h-2.5 w-2.5" aria-hidden="true" /> Zoom
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between">
          <div>
            {offer.type && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-100 px-2.5 py-0.5 text-[11px] font-bold text-navy-900">
                {TYPE_ICONS[offer.type]}
                {OFFER_TYPE_LABELS[offer.type]}
              </span>
            )}

            <h3 className="mt-2 line-clamp-1 text-[17px] font-extrabold text-navy-900">{offer.title}</h3>

            {(offer.location || offer.workMode || offer.deadline) && (
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-600">
                {offer.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                    {offer.location}
                  </span>
                )}
                {offer.workMode && <span>{WORK_MODE_LABELS[offer.workMode]}</span>}
                {offer.deadline && (
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                    {formatDate(offer.deadline)}
                  </span>
                )}
              </p>
            )}

            <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-600">{offer.description}</p>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
            {offer.profile && (
              <span className="max-w-[58%] truncate rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11.5px] font-medium text-ink-700">
                {offer.profile.split("\n")[0]}
              </span>
            )}
            <button
              type="button"
              onClick={() => setOpen(true)}
              style={{ backgroundColor: "#0B1B3A", color: "#FFFFFF" }}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-1.5 text-[12px] font-bold transition hover:opacity-90"
            >
              Voir l&apos;offre <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </article>

      {open && <OfferDetailModal offer={offer} onClose={() => setOpen(false)} onApply={onApply} />}
    </>
  );
};

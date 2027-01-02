import React, { useState } from "react";
import Image from "next/image";
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  Check,
  GraduationCap,
  HandHeart,
  Laptop,
  MapPin,
  Share2,
} from "lucide-react";
import { OFFER_TYPE_LABELS, WORK_MODE_LABELS, type OfferType } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Badge, Button, cardClass } from "@/shared/ui";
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
  const [copied, setCopied] = useState(false);

  const share = async (event: React.MouseEvent) => {
    event.stopPropagation();
    const url = offerUrl(offer.id);
    const text = `${offer.type ? `${OFFER_TYPE_LABELS[offer.type]} chez ` : ""}SEN AURA TECH : ${offer.title}${offer.location ? ` (${offer.location})` : ""}. Postulez ici :`;
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: offer.title, text, url });
        return;
      } catch {
        // Repli sur la copie du lien
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setOpen(true);
    }
  };

  return (
    <>
      <article
        className={`${cardClass} group relative flex h-full overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-gold-300 hover:shadow-raised sm:flex-col ${
          highlighted ? "ring-2 ring-gold-500" : ""
        }`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-1 origin-left scale-x-0 bg-gold-500 transition-transform duration-500 ease-out group-hover:scale-x-100 motion-reduce:transition-none"
        />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Voir l'offre ${offer.title}`}
          className="relative block h-full min-h-[112px] w-28 shrink-0 overflow-hidden bg-navy-900/5 sm:aspect-[16/10] sm:h-auto sm:w-full"
        >
          <Image
            src={offerVisual(offer)}
            alt={offer.imageUrl ? `Affiche ${offer.title}` : offer.title}
            fill
            unoptimized={!!offer.imageUrl}
            sizes="(min-width: 640px) 33vw, 112px"
            className={offer.imageUrl ? "object-contain p-1.5" : "object-cover"}
          />
        </button>

        <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-4">
          {offer.type && (
            <Badge tone="gold">
              {TYPE_ICONS[offer.type]} {OFFER_TYPE_LABELS[offer.type]}
            </Badge>
          )}

          <button type="button" onClick={() => setOpen(true)} className="text-left sm:mt-2">
            <h3 className="line-clamp-2 text-[14.5px] font-bold leading-snug text-navy-900 group-hover:text-navy-700 sm:text-[15.5px]">
              {offer.title}
            </h3>
          </button>

          {(offer.location || offer.workMode || offer.deadline) && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px] font-medium text-navy-800">
              {offer.location && (
                <span className="inline-flex items-center gap-1 rounded-md bg-navy-50 px-2 py-0.5">
                  <MapPin className="h-3 w-3 text-navy-700" aria-hidden="true" />
                  {offer.location}
                </span>
              )}
              {offer.workMode && (
                <span className="inline-flex items-center gap-1 rounded-md bg-gold-50 px-2 py-0.5 text-navy-900">
                  {WORK_MODE_LABELS[offer.workMode]}
                </span>
              )}
              {offer.deadline && (
                <span className="inline-flex items-center gap-1 rounded-md bg-navy-50 px-2 py-0.5">
                  <CalendarClock className="h-3 w-3 text-navy-700" aria-hidden="true" />
                  {formatDate(offer.deadline)}
                </span>
              )}
            </div>
          )}

          <p className="mt-2 line-clamp-2 flex-1 text-[13px] leading-relaxed text-ink-600">{offer.description}</p>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
            {offer.profile && (
              <span className="max-w-[58%] truncate rounded-md border border-ink-100 bg-ink-50 px-2.5 py-1 text-[11.5px] font-medium text-ink-700">
                {offer.profile.split("\n")[0]}
              </span>
            )}
            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={(event) => void share(event)}
                title={copied ? "Lien copié" : "Partager cette offre"}
                aria-label={copied ? "Lien copié" : `Partager l'offre ${offer.title}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-ink-200 bg-white text-navy-900 transition hover:bg-ink-100 sm:h-9 sm:w-9"
              >
                {copied ? <Check className="h-4 w-4 text-success-500" /> : <Share2 className="h-4 w-4" />}
              </button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setOpen(true)}
                iconRight={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                Voir l&apos;offre
              </Button>
            </div>
          </div>
        </div>
      </article>

      {open && <OfferDetailModal offer={offer} onClose={() => setOpen(false)} onApply={onApply} />}
    </>
  );
};

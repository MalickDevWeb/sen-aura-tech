import React, { useState } from "react";
import { BadgeCheck, CalendarCheck, ChevronLeft, ChevronRight, MapPin, Maximize2, X } from "lucide-react";
import type { ProfessionalDTO, ServiceOfferDTO } from "@/services/api/contract/types";
import { Badge, Button, PriceDisplay, Rating, UserAvatar } from "@/shared/ui";

interface ProWorksModalProps {
  pro: ProfessionalDTO;
  offers: ServiceOfferDTO[];
  initialPhoto?: string | null;
  onClose: () => void;
  onBook: (id: string) => void;
}

export const ProWorksModal: React.FC<ProWorksModalProps> = ({
  pro,
  offers,
  initialPhoto = null,
  onClose,
  onBook,
}) => {
  const allPhotos = offers.flatMap((o) => o.photos);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(() => {
    if (!initialPhoto) return null;
    const idx = allPhotos.indexOf(initialPhoto);
    return idx >= 0 ? idx : null;
  });

  const openPhoto = (url: string) => {
    const idx = allPhotos.indexOf(url);
    setLightboxIdx(idx >= 0 ? idx : 0);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Réalisations de ${pro.fullName}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-4 top-4 rounded-full border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 pr-10 sm:flex-row sm:items-center">
          <div className="relative shrink-0 self-start">
            <UserAvatar name={pro.fullName} src={pro.avatar || null} size={72} className="ring-2 ring-gold-300" />
            {pro.verified && (
              <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow-xs">
                <BadgeCheck className="h-4 w-4 text-gold-600" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[19px] font-extrabold text-navy-900">{pro.fullName}</h3>
              <Badge tone="gold">{pro.category}</Badge>
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-3 text-[12.5px] text-ink-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-gold-600" /> {pro.region}
              </span>
              {pro.completedJobs > 0 && <span>· {pro.completedJobs} missions réalisées</span>}
            </p>
            <Rating value={pro.rating} count={pro.reviewsCount} className="mt-1 text-[12px]" />
          </div>
        </div>

        {pro.bio && <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">{pro.bio}</p>}

        {pro.skills.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {pro.skills.map((s) => (
              <Badge key={s} tone="neutral" className="text-[11.5px]">
                {s}
              </Badge>
            ))}
          </div>
        )}

        <div className="mt-5 space-y-5">
          {offers.map((offer) => (
            <div key={offer.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-[15px] font-bold text-navy-900">{offer.title}</h4>
                <Badge tone="navy">
                  {offer.pricingMode === "QUOTE"
                    ? "Sur devis"
                    : offer.amountFCFA !== undefined
                      ? offer.pricingMode === "FROM"
                        ? "À partir de "
                        : ""
                      : ""}
                  {offer.amountFCFA !== undefined && offer.pricingMode !== "QUOTE" && (
                    <PriceDisplay amountFcfa={offer.amountFCFA} className="text-[11.5px]" />
                  )}
                </Badge>
              </div>
              {offer.description && <p className="mt-1.5 text-[13px] text-ink-600">{offer.description}</p>}

              {offer.photos.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  {offer.photos.map((photo) => (
                    <button
                      key={photo}
                      type="button"
                      onClick={() => openPhoto(photo)}
                      className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                    >
                      <img
                        src={photo}
                        alt={offer.title}
                        className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
                      />
                      <span className="absolute bottom-1.5 right-1.5 rounded-full bg-white/90 p-1 text-slate-800 opacity-0 shadow-xs transition group-hover:opacity-100">
                        <Maximize2 className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {offer.videos.length > 0 && (
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {offer.videos.map((video) => (
                    <video key={video} controls preload="metadata" className="max-h-56 w-full rounded-xl bg-black">
                      <source src={video} />
                    </video>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Fermer
          </Button>
          <Button
            icon={<CalendarCheck className="h-4 w-4" />}
            onClick={() => {
              onClose();
              onBook(pro.id);
            }}
          >
            Réserver {pro.fullName}
          </Button>
        </div>
      </div>

      {lightboxIdx !== null && allPhotos[lightboxIdx] && (
        <div
          onClick={() => setLightboxIdx(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Fermer la photo"
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
          {allPhotos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Photo précédente"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + allPhotos.length) % allPhotos.length);
                }}
                className="absolute left-4 rounded-full bg-white/90 p-2.5 text-slate-900 shadow"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Photo suivante"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % allPhotos.length);
                }}
                className="absolute right-4 rounded-full bg-white/90 p-2.5 text-slate-900 shadow"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
          <img
            src={allPhotos[lightboxIdx]}
            alt={pro.fullName}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-full rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};

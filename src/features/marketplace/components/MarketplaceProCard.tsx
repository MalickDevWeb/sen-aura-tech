import React, { useState } from "react";
import Image from "next/image";
import { BadgeCheck, CalendarCheck, Images, MapPin, PlayCircle } from "lucide-react";
import type { ProfessionalDTO, ServiceOfferDTO } from "@/services/api/contract/types";
import { Badge, Button, PriceDisplay, Rating, UserAvatar } from "@/shared/ui";
import { CatalogCard } from "@/shared/components/catalog";
import { ProWorksModal } from "./ProWorksModal";

const PRICING_LABELS: Record<ServiceOfferDTO["pricingMode"], string> = {
  HOURLY: "/ h",
  FIXED: "Forfait",
  FROM: "À partir de",
  QUOTE: "Sur devis",
};

interface MarketplaceProCardProps {
  pro: ProfessionalDTO;
  onBook: (id: string) => void;
}

/** Carte « Pro vérifié » : en ligne sur mobile, empilée et centrée dès 640 px, avec galerie de réalisations cliquable. */
export const MarketplaceProCard: React.FC<MarketplaceProCardProps> = ({ pro, onBook }) => {
  const activeOffers = (pro.serviceOffers || []).filter((o) => o.isActive && !o.isArchived);
  const totalProofs = activeOffers.reduce((acc, o) => acc + o.photos.length + o.videos.length, 0);
  const [worksOpen, setWorksOpen] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<string | null>(null);

  const openWorks = (photo?: string) => {
    setSelectedPhoto(photo ?? null);
    setWorksOpen(true);
  };

  return (
    <>
      <CatalogCard
        orientation="row"
        media={
          <div className="relative shrink-0 sm:flex sm:justify-center sm:bg-gradient-to-b sm:from-navy-50 sm:to-white sm:pt-6">
            <span className="relative inline-flex">
              <span className="flex sm:hidden">
                <UserAvatar name={pro.fullName} src={pro.avatar || null} size={56} className="ring-2 ring-white" />
              </span>
              <span className="hidden sm:flex">
                <UserAvatar name={pro.fullName} src={pro.avatar || null} size={84} className="ring-4 ring-white" />
              </span>
              {pro.verified && (
                <span
                  className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-xs sm:h-7 sm:w-7"
                  title="Profil vérifié"
                >
                  <BadgeCheck className="h-4 w-4 text-gold-600 sm:h-5 sm:w-5" aria-label="Profil vérifié" />
                </span>
              )}
            </span>
          </div>
        }
        footer={
          <div className="flex w-full flex-col gap-2">
            {totalProofs > 0 && (
              <button
                type="button"
                onClick={() => openWorks()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-gold-400 bg-gold-50/70 px-3 py-1.5 text-[12px] font-bold text-navy-900 transition hover:bg-gold-100"
              >
                <Images className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                Voir les réalisations ({totalProofs})
              </button>
            )}
            <span className="block sm:hidden">
              <Button size="sm" fullWidth onClick={() => onBook(pro.id)} aria-label={`Réserver ${pro.fullName}`}>
                Réserver
              </Button>
            </span>
            <span className="hidden sm:block">
              <Button
                size="md"
                fullWidth
                icon={<CalendarCheck className="h-4 w-4" />}
                onClick={() => onBook(pro.id)}
                aria-label={`Réserver ${pro.fullName}`}
              >
                Réserver
              </Button>
            </span>
          </div>
        }
      >
        <div className="min-w-0 sm:text-center">
          <h3 className="truncate text-[15px] font-bold text-navy-900 sm:text-[16.5px]">{pro.fullName}</h3>
          <p className="truncate text-[13px] font-semibold text-gold-700">{pro.category}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-[12.5px] text-ink-600 sm:justify-center">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden="true" />
            {pro.region}
            {pro.completedJobs > 0 && <span className="hidden sm:inline">· {pro.completedJobs} missions</span>}
          </p>
          <Rating value={pro.rating} count={pro.reviewsCount} className="mt-1.5 text-[12px]" />

          {activeOffers.slice(0, 2).map((offer) => (
            <div key={offer.id} className="mt-2.5 border-t border-ink-100 pt-2.5 text-left sm:text-center">
              <p className="truncate text-[13px] font-bold text-navy-900">{offer.title}</p>
              <p className="text-[12px] font-medium text-ink-600">
                {offer.amountFCFA !== undefined && offer.pricingMode !== "QUOTE" && (
                  <>
                    {PRICING_LABELS[offer.pricingMode] === "À partir de" && "À partir de "}
                    <PriceDisplay amountFcfa={offer.amountFCFA} className="text-[12px]" />
                    {PRICING_LABELS[offer.pricingMode] === "/ h" ? " / h" : ""}
                  </>
                )}
                {offer.pricingMode === "QUOTE" && "Sur devis"}
                {offer.pricingMode === "FIXED" && " — Forfait"}
              </p>

              {(offer.photos.length > 0 || offer.videos.length > 0) && (
                <div className="mt-2 flex flex-wrap items-center gap-2 sm:justify-center">
                  {offer.photos.slice(0, 2).map((photo, idx) => {
                    const remaining = offer.photos.length - 2;
                    return (
                      <button
                        key={photo}
                        type="button"
                        onClick={() => openWorks(photo)}
                        aria-label={`Voir la réalisation de ${pro.fullName}`}
                        className="group relative h-14 w-20 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-xs transition hover:border-gold-400"
                      >
                        <Image
                          src={photo}
                          alt={offer.title}
                          fill
                          unoptimized
                          sizes="80px"
                          className="object-cover transition duration-200 group-hover:scale-105"
                        />
                        {idx === 1 && remaining > 0 && (
                          <span className="absolute inset-0 flex items-center justify-center bg-navy-950/60 text-[12px] font-bold text-white">
                            +{remaining}
                          </span>
                        )}
                      </button>
                    );
                  })}
                  {offer.videos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => openWorks()}
                      className="inline-flex h-14 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-[11.5px] font-semibold text-navy-900 hover:border-gold-400"
                    >
                      <PlayCircle className="h-4 w-4 text-gold-600" /> Vidéo
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}

          {pro.skills.length > 0 && (
            <div className="mt-3 hidden flex-wrap justify-center gap-1.5 sm:flex">
              {pro.skills.slice(0, 2).map((s) => (
                <Badge key={s} tone="neutral" className="max-w-full truncate text-[11.5px]">
                  {s}
                </Badge>
              ))}
              {pro.skills.length > 2 && (
                <Badge tone="neutral" className="text-[11.5px]">
                  +{pro.skills.length - 2}
                </Badge>
              )}
            </div>
          )}
        </div>
      </CatalogCard>

      {worksOpen && (
        <ProWorksModal
          pro={pro}
          offers={activeOffers}
          initialPhoto={selectedPhoto}
          onClose={() => setWorksOpen(false)}
          onBook={onBook}
        />
      )}
    </>
  );
};

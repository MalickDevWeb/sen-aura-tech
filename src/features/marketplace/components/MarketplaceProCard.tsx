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
  const [worksOpen, setWorksOpen] = useState(
    () => typeof window !== "undefined" && new URLSearchParams(window.location.search).get("pro") === pro.id,
  );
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
            <div key={offer.id} className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-bold text-navy-900">{offer.title}</p>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-ink-700 shadow-2xs">
                  {offer.amountFCFA !== undefined && offer.pricingMode !== "QUOTE" && (
                    <>
                      {PRICING_LABELS[offer.pricingMode] === "À partir de" && "Dès "}
                      <PriceDisplay amountFcfa={offer.amountFCFA} className="text-[11px]" />
                      {PRICING_LABELS[offer.pricingMode] === "/ h" ? "/h" : ""}
                    </>
                  )}
                  {offer.pricingMode === "QUOTE" && "Sur devis"}
                </span>
              </div>

              {(offer.photos.length > 0 || offer.videos.length > 0) && (
                <div className="mt-2 flex snap-x snap-mandatory gap-2 overflow-x-auto pb-1">
                  {offer.photos.map((photo) => (
                    <button
                      key={photo}
                      type="button"
                      onClick={() => openWorks(photo)}
                      aria-label={`Voir la réalisation de ${pro.fullName}`}
                      className="group relative h-20 w-28 shrink-0 snap-start overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs transition hover:border-gold-400"
                    >
                      <Image
                        src={photo}
                        alt={offer.title}
                        fill
                        unoptimized
                        sizes="112px"
                        className="object-cover transition duration-200 group-hover:scale-105"
                      />
                    </button>
                  ))}
                  {offer.videos.map((video) => (
                    <button
                      key={video}
                      type="button"
                      onClick={() => openWorks()}
                      className="inline-flex h-20 w-24 shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-xl border border-slate-200 bg-white text-[11px] font-semibold text-navy-900 shadow-xs hover:border-gold-400"
                    >
                      <PlayCircle className="h-5 w-5 text-gold-600" /> Vidéo
                    </button>
                  ))}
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

import React from "react";
import Image from "next/image";
import { BadgeCheck, CalendarCheck, MapPin } from "lucide-react";
import type { ProfessionalDTO, ServiceOfferDTO } from "@/services/api/contract/types";
import { Badge, Button, PriceDisplay, Rating, UserAvatar } from "@/shared/ui";
import { CatalogCard } from "@/shared/components/catalog";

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

/** Carte « Pro vérifié » : en ligne sur mobile, empilée et centrée dès 640 px. */
export const MarketplaceProCard: React.FC<MarketplaceProCardProps> = ({ pro, onBook }) => (
  <CatalogCard
    orientation="row"
    media={
      <div className="relative shrink-0 sm:flex sm:justify-center sm:bg-gradient-to-b sm:from-navy-50 sm:to-white sm:pt-6">
        <span className="relative inline-flex">
          {/* Les composants posent leur propre display : la visibilité responsive se règle sur un conteneur. */}
          <span className="flex sm:hidden">
            <UserAvatar name={pro.fullName} src={pro.avatar || null} size={56} className="ring-2 ring-white" />
          </span>
          <span className="hidden sm:flex">
            <UserAvatar name={pro.fullName} src={pro.avatar || null} size={84} className="ring-4 ring-white" />
          </span>
          {pro.verified && (
            <span
              className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-white sm:h-7 sm:w-7"
              title="Profil vérifié"
            >
              <BadgeCheck className="h-4 w-4 text-gold-600 sm:h-5 sm:w-5" aria-label="Profil vérifié" />
            </span>
          )}
        </span>
      </div>
    }
    footer={
      <>
        <span className="block sm:hidden">
          <Button size="sm" onClick={() => onBook(pro.id)} aria-label={`Réserver ${pro.fullName}`}>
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
      </>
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
      {pro.serviceOffers
        ?.filter((offer) => offer.isActive && !offer.isArchived)
        .slice(0, 2)
        .map((offer) => (
          <div key={offer.id} className="mt-2 border-t border-ink-100 pt-2 text-left sm:text-center">
            <p className="truncate text-xs font-semibold text-navy-900">{offer.title}</p>
            <p className="text-xs text-ink-600">
              {offer.amountFCFA !== undefined && offer.pricingMode !== "QUOTE" && (
                <>
                  {PRICING_LABELS[offer.pricingMode] === "À partir de" && "À partir de "}
                  <PriceDisplay amountFcfa={offer.amountFCFA} className="text-xs" />
                  {PRICING_LABELS[offer.pricingMode] === "/ h" ? " / h" : ""}
                </>
              )}
              {offer.pricingMode === "QUOTE" && "Sur devis"}
              {offer.pricingMode === "FIXED" && " — Forfait"}
            </p>
            {offer.photos.length > 0 && (
              <div className="mt-2 flex gap-1.5 sm:justify-center">
                {offer.photos.slice(0, 3).map((photo) => (
                  <Image
                    key={photo}
                    src={photo}
                    alt={offer.title}
                    width={72}
                    height={54}
                    unoptimized
                    className="h-12 w-16 rounded-md object-cover"
                  />
                ))}
              </div>
            )}
            {offer.videos[0] && (
              <video controls preload="none" className="mt-2 max-h-32 w-full rounded-md">
                <source src={offer.videos[0]} />
              </video>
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
      {!pro.serviceOffers?.some((offer) => offer.isActive && !offer.isArchived) && pro.hourlyRateFCFA > 0 && (
        <p className="mt-3 hidden border-t border-ink-100 pt-3 text-[13px] text-ink-600 sm:block">
          À partir de <PriceDisplay amountFcfa={pro.hourlyRateFCFA} className="text-[14px]" /> / h
        </p>
      )}
    </div>
  </CatalogCard>
);

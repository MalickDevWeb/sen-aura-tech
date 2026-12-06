/**
 * Panneau « marketplace.apercu-accueil » : les premiers pros (vérifiés et mieux notés d'abord) sur l'accueil
 * mobile, avec la carte et la réservation de la Marketplace. Aucun pro inscrit : rien n'est affiché.
 */
import React from "react";
import { CatalogNotice, CatalogPreview } from "@/shared/components/catalog";
import { useSiteNav } from "@/shared/shell";
import { useMarketplace } from "../hooks/useMarketplace";
import { useBookingForm } from "../hooks/useBookingForm";
import { MarketplaceProCard } from "./MarketplaceProCard";
import { MarketplaceBookingModal } from "./MarketplaceBookingModal";

export const HomeProsPreview: React.FC<{ limit?: number }> = ({ limit = 3 }) => {
  const { navigate, openAuth } = useSiteNav();
  const { filteredPros, booking } = useMarketplace();
  const bookingForm = useBookingForm(booking, openAuth);
  const shown = filteredPros.slice(0, limit);
  if (shown.length === 0) return null;

  return (
    <CatalogPreview id="home-pros-preview" title="Nos pros" onSeeAll={() => navigate("marketplace")}>
      {booking.bookingSuccess && (
        <div className="mb-3">
          <CatalogNotice
            title={booking.bookingSuccess.title}
            text={booking.bookingSuccess.text}
            onDismiss={() => booking.setBookingSuccess(null)}
          />
        </div>
      )}
      <ul className="space-y-3">
        {shown.map((pro) => (
          <li key={pro.id}>
            <MarketplaceProCard pro={pro} onBook={booking.setBookingProId} />
          </li>
        ))}
      </ul>
      <MarketplaceBookingModal booking={booking} form={bookingForm} />
    </CatalogPreview>
  );
};

import React from "react";
import { getSession, useSiteBanner } from "@/shared/shell";
import { Briefcase, MapPin, Star, Users } from "lucide-react";
import { BRAND_CONFIG } from "@/config/constants";
import { Button, CtaBand } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CatalogLayout, CatalogNotice, InlineSelect } from "@/shared/components/catalog";
import { useMarketplace } from "../../hooks/useMarketplace";
import { MarketplaceProCard } from "../../components/MarketplaceProCard";
import { MarketplaceBookingModal } from "../../components/MarketplaceBookingModal";
import { METIERS, PRO_SORTS, RATING_FILTERS } from "../../constants/metiers";
import { MarketplaceQuickFilters } from "./MarketplaceQuickFilters";
import { useBookingForm } from "./useBookingForm";

/** Bannière de marque ; remplaçable depuis Administration → Visuels du site. */
const BANNER = {
  src: "/images/banners/marketplace-pros-large.webp",
  alt: "SEN AURA TECH, une équipe d'experts à votre service : artisans, plombiers, électriciens, techniciens, personnel de santé et consultants. Expertise technique, accompagnement personnalisé, fiabilité et sécurité, performance durable.",
  width: 2172,
  height: 724,
};

/** `currency` reste accepté pour App.tsx ; les prix suivent la devise de l'en-tête via PriceDisplay. */
export const MarketplacePage: React.FC<{ currency?: "FCFA" | "EUR" }> = () => {
  const { pros, filteredPros, loading, metierCounts, regionsInData, filters, booking } = useMarketplace();
  const { openQuote, openAuth } = useSiteNav();
  const banner = useSiteBanner("banniere.marketplace", BANNER);
  const { submitting, bookingError, loggedIn, errors, clearError, formRef, closeBooking, handleConfirmBooking } =
    useBookingForm(booking, openAuth);

  const regions = Array.from(new Set([...(BRAND_CONFIG.regions || []), ...regionsInData]));
  // Panneau latéral : villes où des pros sont inscrits + grandes villes (la liste complète reste dans la recherche).
  const panelRegions = Array.from(
    new Set([...regionsInData, ...regions.slice(0, 6), ...(filters.selectedRegion ? [filters.selectedRegion] : [])]),
  );

  return (
    <>
      <CatalogLayout
        hero={{
          title: "Marketplace des Pros",
          subtitle:
            "Trouvez des professionnels vérifiés près de chez vous : plombiers, électriciens, développeurs, artisans…",
          image: "/images/pages/marketplace.webp",
          imageAlt: "Artisan professionnel vérifié par SEN AURA TECH",
          crumb: "Marketplace",
          banner,
        }}
        search={{
          value: filters.searchQuery,
          onChange: filters.setSearchQuery,
          placeholder: "Rechercher un pro, un métier…",
          extra: (
            <select
              value={filters.selectedRegion}
              onChange={(e) => filters.setSelectedRegion(e.target.value)}
              aria-label="Ville"
              className="hidden h-9 max-w-[170px] cursor-pointer border-l border-ink-200 bg-transparent pl-3 pr-1 text-[13.5px] font-semibold text-navy-900 focus:outline-none sm:block"
            >
              <option value="">Toutes les villes</option>
              {regions.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          ),
        }}
        quickFilters={<MarketplaceQuickFilters value={filters.selectedMetier} onChange={filters.setSelectedMetier} />}
        filterGroups={[
          {
            id: "metier",
            title: "Métier",
            icon: <Briefcase className="h-4 w-4" aria-hidden="true" />,
            searchPlaceholder: "Rechercher un métier…",
            value: filters.selectedMetier,
            onChange: filters.setSelectedMetier,
            options: METIERS.map((m) => {
              const Icon = m.icon;
              return {
                value: m.id,
                label: m.label,
                count: metierCounts[m.id] ?? 0,
                icon: <Icon className="h-4 w-4" aria-hidden="true" />,
              };
            }),
          },
          {
            id: "region",
            title: "Localisation",
            icon: <MapPin className="h-4 w-4" aria-hidden="true" />,
            searchable: true,
            searchPlaceholder: "Rechercher une ville…",
            value: filters.selectedRegion,
            onChange: filters.setSelectedRegion,
            options: panelRegions.map((r) => ({
              value: r,
              label: r,
              count: pros.filter((p) => p.region === r).length,
            })),
          },
          {
            id: "rating",
            title: "Évaluation",
            icon: <Star className="h-4 w-4" aria-hidden="true" />,
            value: filters.minRating,
            onChange: filters.setMinRating,
            options: RATING_FILTERS,
          },
        ]}
        onResetFilters={filters.resetFilters}
        heading="Pros vérifiés"
        resultCount={filteredPros.length}
        resultNoun={["professionnel disponible", "professionnels disponibles"]}
        toolbar={
          <InlineSelect
            value={filters.sortBy}
            onChange={filters.setSortBy}
            options={PRO_SORTS}
            label="Trier les professionnels"
            prefix="Trier :"
          />
        }
        notice={
          booking.bookingSuccess && (
            <CatalogNotice
              title={booking.bookingSuccess.title}
              text={booking.bookingSuccess.text}
              onDismiss={() => booking.setBookingSuccess(null)}
            />
          )
        }
        loading={loading}
        empty={{
          icon: <Users className="h-6 w-6" />,
          title:
            pros.length === 0
              ? "Aucun professionnel inscrit pour le moment"
              : "Aucun professionnel ne correspond à votre recherche",
          text:
            pros.length === 0
              ? "Notre réseau de pros vérifiés s'agrandit chaque semaine. Décrivez votre besoin et nous vous mettons en relation."
              : "Essayez un autre métier, une autre ville ou une évaluation moins exigeante.",
          action:
            pros.length === 0 ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => openQuote("MARKETPLACE", "Recherche d'un professionnel")}
              >
                Décrire mon besoin
              </Button>
            ) : undefined,
        }}
        gridClassName="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 xl:grid-cols-3"
        footer={
          <CtaBand
            icon={<Users className="h-6 w-6" />}
            title="Vous êtes un professionnel ?"
            text="Rejoignez la Marketplace, recevez des demandes qualifiées et développez votre activité."
            action={
              <Button
                variant="secondary"
                onClick={() => openQuote("MARKETPLACE", "Inscription professionnel Marketplace")}
              >
                Devenir pro partenaire
              </Button>
            }
          />
        }
      >
        {filteredPros.map((pro) => (
          <MarketplaceProCard key={pro.id} pro={pro} onBook={booking.setBookingProId} />
        ))}
      </CatalogLayout>

      <MarketplaceBookingModal
        activePro={booking.activePro}
        bookingDate={booking.bookingDate}
        setBookingDate={booking.setBookingDate}
        bookingTime={booking.bookingTime}
        setBookingTime={booking.setBookingTime}
        bookingAddress={booking.bookingAddress}
        setBookingAddress={booking.setBookingAddress}
        bookingDescription={booking.bookingDescription}
        setBookingDescription={booking.setBookingDescription}
        loggedIn={loggedIn || getSession().isLoggedIn}
        errors={errors}
        clearError={clearError}
        formRef={formRef}
        submitting={submitting}
        error={bookingError}
        onConfirm={handleConfirmBooking}
        onCancel={closeBooking}
        onLogin={() => openAuth()}
      />
    </>
  );
};

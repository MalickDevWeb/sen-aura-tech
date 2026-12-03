import React, { useEffect, useRef, useState } from "react";
import { BadgeCheck, Briefcase, CalendarCheck, MapPin, ShieldCheck, Star, Users } from "lucide-react";
import { store } from "@/shared/state/store";
import { eventBus, EVENTS } from "@/shared/state/event-bus";
import { useValidatedForm } from "@/shared/validation";
import { bookingSchema } from "@/services/api/contract/domains/shop.schemas";
import type { BookingRequestDTO } from "@/services/api/contract/domains/shop.types";
import { BRAND_CONFIG } from "@/config/constants";
import { Button, Chips, CtaBand } from "@/shared/ui";
import { useSiteNav } from "@/shared/state/SiteNavContext";
import { CatalogLayout, CatalogNotice, InlineSelect } from "@/shared/components/catalog";
import { useMarketplace } from "../hooks/useMarketplace";
import { marketplaceService } from "../services/marketplace.service";
import { MarketplaceProCard } from "../components/MarketplaceProCard";
import { MarketplaceBookingModal } from "../components/MarketplaceBookingModal";
import { METIERS, PRO_SORTS, RATING_FILTERS } from "../constants/metiers";

/** `currency` reste accepté pour App.tsx ; les prix suivent la devise de l'en-tête via PriceDisplay. */
export const MarketplacePage: React.FC<{ currency?: "FCFA" | "EUR" }> = () => {
  const { pros, filteredPros, loading, metierCounts, regionsInData, filters, booking } = useMarketplace();
  const { openQuote, openAuth } = useSiteNav();
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(store.isLoggedIn);
  const { errors, submit, clearError, setServerErrors } = useValidatedForm(bookingSchema);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const sync = () => setLoggedIn(store.isLoggedIn);
    // Connexion / restauration de session (USER_LOGGED_IN), changement de profil (ROLE_CHANGED), déconnexion.
    const u1 = eventBus.subscribe(EVENTS.ROLE_CHANGED, sync);
    const u2 = eventBus.subscribe(EVENTS.USER_LOGGED_OUT, sync);
    const u3 = eventBus.subscribe(EVENTS.USER_LOGGED_IN, sync);
    sync();
    return () => {
      u3();
      u1();
      u2();
    };
  }, []);

  const regions = Array.from(new Set([...(BRAND_CONFIG.regions || []), ...regionsInData]));
  // Panneau latéral : villes où des pros sont inscrits + grandes villes (la liste complète reste dans la recherche).
  const panelRegions = Array.from(
    new Set([...regionsInData, ...regions.slice(0, 6), ...(filters.selectedRegion ? [filters.selectedRegion] : [])]),
  );

  const closeBooking = () => {
    booking.setBookingProId(null);
    setBookingError(null);
    setServerErrors(null);
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    const pro = booking.activePro;
    if (!pro || submitting) return;
    if (!store.isLoggedIn) {
      openAuth();
      return;
    }
    setBookingError(null);
    await submit(
      {
        proId: pro.id,
        date: booking.bookingDate,
        time: booking.bookingTime,
        address: booking.bookingAddress,
        description: booking.bookingDescription.trim() || undefined,
      },
      async (data) => {
        setSubmitting(true);
        const r = await marketplaceService.createBooking(data as BookingRequestDTO);
        setSubmitting(false);
        if (!r.ok) {
          setServerErrors(r.fieldErrors);
          setBookingError(r.error || "La réservation n'a pas pu être enregistrée.");
          return;
        }
        booking.setBookingSuccess({
          title: "Demande de réservation envoyée",
          text: `${pro.fullName} · ${r.booking!.date} à ${r.booking!.time} · référence ${r.booking!.id} — en attente de confirmation par le professionnel.`,
        });
        booking.setBookingDescription("");
        closeBooking();
      },
      formRef.current,
    );
  };

  const metierItems = [
    { id: "", label: "Tous" },
    ...METIERS.map((m) => {
      const Icon = m.icon;
      return { id: m.id, label: m.label, icon: <Icon className="h-4 w-4" aria-hidden="true" /> };
    }),
  ];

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
        quickFilters={
          <div className="space-y-4">
            <Chips items={metierItems} value={filters.selectedMetier} onChange={filters.setSelectedMetier} />
            <ul className="flex flex-wrap gap-x-6 gap-y-2 text-[13px] font-semibold text-navy-900">
              <li className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-gold-600" aria-hidden="true" /> Professionnels vérifiés
              </li>
              <li className="flex items-center gap-1.5">
                <CalendarCheck className="h-4 w-4 text-gold-600" aria-hidden="true" /> Réservation facile
              </li>
              <li className="flex items-center gap-1.5">
                <BadgeCheck className="h-4 w-4 text-gold-600" aria-hidden="true" /> Avis clients authentiques
              </li>
            </ul>
          </div>
        }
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
        loggedIn={loggedIn || store.isLoggedIn}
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

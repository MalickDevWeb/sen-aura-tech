import React, { useEffect, useMemo, useState } from "react";
import { Briefcase, GraduationCap, HandHeart, LayoutGrid, Laptop, Loader2, Search, X } from "lucide-react";
import { OFFER_TYPES, OFFER_TYPE_LABELS, type OfferType } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Button, Chips, EmptyState, Notice } from "@/shared/ui";
import { OfferCard } from "./OfferCard";
import { RecruitmentAdsBanner } from "./RecruitmentAdsBanner";
import { usePublicOffers } from "./usePublicOffers";

const ROLE_FILTERS = [
  { id: "", label: "Tous les postes" },
  { id: "développeur", label: "Développeur Web" },
  { id: "commercial", label: "Commercial" },
  { id: "marketing", label: "Marketing / Com" },
  { id: "design", label: "Design" },
  { id: "finance", label: "Finance / Gestion" },
  { id: "support", label: "Support" },
];

export type OfferFilter = OfferType | "ALL";

const ICON = "h-4 w-4";
const TYPE_ICONS: Record<OfferType, React.ReactNode> = {
  EMPLOI: <Briefcase className={ICON} aria-hidden="true" />,
  STAGE: <GraduationCap className={ICON} aria-hidden="true" />,
  FREELANCE: <Laptop className={ICON} aria-hidden="true" />,
  BENEVOLAT: <HandHeart className={ICON} aria-hidden="true" />,
};

const FILTERS = [
  { id: "ALL" as const, label: "Toutes", icon: <LayoutGrid className={ICON} aria-hidden="true" /> },
  ...OFFER_TYPES.map((t) => ({ id: t, label: OFFER_TYPE_LABELS[t], icon: TYPE_ICONS[t] })),
];

/**
 * Offre ouverte par un lien partagé (?offre=OFR-…) : mise en avant et amenée à l'écran une fois chargée.
 * `missing` : le lien vise une offre fermée ou expirée (vérifié seulement sur « Toutes », sans erreur de chargement).
 */
function useSharedOffer(offers: PublicOfferDTO[], checked: boolean) {
  const [sharedId] = useState(() =>
    typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("offre"),
  );
  const found = !!sharedId && offers.some((o) => o.id === sharedId);
  const missing = !!sharedId && checked && !found;
  useEffect(() => {
    if (found) document.getElementById(`offre-${sharedId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
    if (missing) document.getElementById("offre-indisponible")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [found, missing, sharedId]);
  return { sharedId, missing };
}

/** Offres publiées par l'équipe, filtrées par type ; sans offre, renvoi vers la candidature spontanée. */
export const OffersSection: React.FC<{
  type: OfferFilter;
  onTypeChange: (t: OfferFilter) => void;
  onApply: (o: PublicOfferDTO) => void;
  onSpontaneous: () => void;
}> = ({ type, onTypeChange, onApply, onSpontaneous }) => {
  const { offers, loading, error, reload } = usePublicOffers(type);
  const { sharedId, missing } = useSharedOffer(offers, type === "ALL" && !loading && !error);
  const [search, setSearch] = useState("");

  const filteredOffers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return offers;
    return offers.filter((o) =>
      `${o.title} ${o.description} ${o.profile ?? ""} ${o.location ?? ""}`.toLowerCase().includes(q),
    );
  }, [offers, search]);

  return (
    <section id="offres" aria-labelledby="join-offers" className="scroll-mt-32 space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="border-l-4 border-gold-400 pl-4">
          <h2 id="join-offers" className="text-[28px] font-extrabold tracking-tight text-navy-900 sm:text-[34px]">
            Nos <span className="text-gold-500">offres</span>
          </h2>
          <p className="mt-1 text-[14px] text-ink-600">
            Emplois, stages, missions freelance et engagements bénévoles publiés par l&apos;équipe.
          </p>
        </div>
        <div className="relative flex w-full items-center lg:max-w-sm">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une offre (développeur, commercial...)"
            className="w-full rounded-full border border-slate-200 bg-white py-2.5 pl-4 pr-12 text-[13.5px] text-navy-900 shadow-xs placeholder:text-ink-400 focus:border-gold-500 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Effacer la recherche"
              className="absolute right-11 text-ink-400 hover:text-navy-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <span
            aria-hidden="true"
            className="absolute right-1.5 flex h-8 w-8 items-center justify-center rounded-full bg-gold-400 text-slate-950"
          >
            <Search className="h-4 w-4" />
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        <Chips items={FILTERS} value={type} onChange={(id) => onTypeChange(id as OfferFilter)} />
        <div className="flex flex-wrap gap-1.5">
          {ROLE_FILTERS.map((role) => {
            const active = search.trim().toLowerCase() === role.id;
            return (
              <button
                key={role.label}
                type="button"
                onClick={() => setSearch(role.id)}
                className={`rounded-full px-3.5 py-1 text-[12px] font-semibold transition ${
                  active
                    ? "bg-gold-400 text-slate-950 shadow-xs"
                    : "border border-slate-200 bg-white text-ink-700 hover:border-gold-400"
                }`}
              >
                {role.label}
              </button>
            );
          })}
        </div>
      </div>
      <RecruitmentAdsBanner />
      {missing && (
        <div id="offre-indisponible" className="scroll-mt-32">
          <Notice tone="warning" title="Cette offre n'est plus disponible">
            {offers.length > 0
              ? "Elle a été pourvue ou fermée. Voici les offres encore ouvertes."
              : "Elle a été pourvue ou fermée. Vous pouvez déposer une candidature spontanée."}
          </Notice>
        </div>
      )}
      {error ? (
        <Notice
          tone="error"
          action={
            <Button size="sm" variant="ghost" onClick={reload}>
              Réessayer
            </Button>
          }
        >
          Offres indisponibles : {error}
        </Notice>
      ) : loading ? (
        <p role="status" className="flex items-center gap-2 text-[14px] text-ink-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Chargement des offres…
        </p>
      ) : filteredOffers.length === 0 ? (
        <EmptyState
          title={search ? "Aucune offre ne correspond à ce filtre" : "Aucune offre ouverte pour le moment"}
          text={
            search
              ? "Essayez un autre mot-clé ou réinitialisez le filtre pour voir toutes les offres."
              : "Déposez une candidature spontanée : nous vous contacterons dès qu'un poste correspond à votre profil."
          }
          action={
            search ? (
              <Button onClick={() => setSearch("")}>Afficher toutes les offres</Button>
            ) : (
              <Button onClick={onSpontaneous}>Candidature spontanée</Button>
            )
          }
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map((o) => (
            <li key={o.id} id={`offre-${o.id}`} className="scroll-mt-32">
              <OfferCard offer={o} onApply={onApply} highlighted={o.id === sharedId} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

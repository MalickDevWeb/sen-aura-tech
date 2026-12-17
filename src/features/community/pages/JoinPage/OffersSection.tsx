import React, { useEffect, useState } from "react";
import { Briefcase, GraduationCap, HandHeart, LayoutGrid, Laptop, Loader2 } from "lucide-react";
import { OFFER_TYPES, OFFER_TYPE_LABELS, type OfferType } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Button, Chips, EmptyState, Notice, SectionHeading } from "@/shared/ui";
import { OfferCard } from "./OfferCard";
import { RecruitmentAdsBanner } from "./RecruitmentAdsBanner";
import { usePublicOffers } from "./usePublicOffers";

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

  return (
    <section id="offres" aria-labelledby="join-offers" className="scroll-mt-32 space-y-6">
      <SectionHeading
        align="left"
        title={<span id="join-offers">Nos offres</span>}
        subtitle="Emplois, stages, missions freelance et engagements bénévoles publiés par l'équipe."
      />
      <Chips items={FILTERS} value={type} onChange={(id) => onTypeChange(id as OfferFilter)} />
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
      ) : offers.length === 0 ? (
        <EmptyState
          title="Aucune offre ouverte pour le moment"
          text="Déposez une candidature spontanée : nous vous contacterons dès qu'un poste correspond à votre profil."
          action={<Button onClick={onSpontaneous}>Candidature spontanée</Button>}
        />
      ) : (
        <ul className="grid gap-5 xl:grid-cols-2">
          {offers.map((o) => (
            <li key={o.id} id={`offre-${o.id}`} className="scroll-mt-32">
              <OfferCard offer={o} onApply={onApply} highlighted={o.id === sharedId} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

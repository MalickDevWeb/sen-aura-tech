import React, { useState } from "react";
import { CalendarClock, Loader2, MapPin, Send } from "lucide-react";
import { OFFER_TYPES, OFFER_TYPE_LABELS, WORK_MODE_LABELS, type OfferType } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Badge, Button, Card, Chips, EmptyState, Notice, SectionHeading } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { usePublicOffers } from "./usePublicOffers";

const FILTERS = [
  { id: "ALL" as const, label: "Toutes" },
  ...OFFER_TYPES.map((t) => ({ id: t, label: OFFER_TYPE_LABELS[t] })),
];

/** Carte d'une offre publiée : type, lieu, date limite, missions, profil, bouton « Postuler ». */
const OfferCard: React.FC<{ offer: PublicOfferDTO; onApply: (o: PublicOfferDTO) => void }> = ({ offer, onApply }) => (
  <Card padding="lg" className="flex h-full flex-col">
    <div className="flex flex-wrap items-center gap-2">
      <Badge tone="gold">{OFFER_TYPE_LABELS[offer.type]}</Badge>
      <Badge tone="navy">{WORK_MODE_LABELS[offer.workMode]}</Badge>
    </div>
    <h3 className="mt-3 text-[18px] font-bold text-navy-900">{offer.title}</h3>
    <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-600">
      <span className="inline-flex items-center gap-1.5">
        <MapPin className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" /> {offer.location}
      </span>
      {offer.deadline && (
        <span className="inline-flex items-center gap-1.5">
          <CalendarClock className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" /> Jusqu'au{" "}
          {formatDate(offer.deadline)}
        </span>
      )}
    </p>
    <p className="mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-700">{offer.description}</p>
    <p className="mt-3 text-[12px] font-semibold uppercase tracking-wider text-ink-500">Profil recherché</p>
    <p className="mt-1 flex-1 whitespace-pre-line text-[14px] leading-relaxed text-ink-700">{offer.profile}</p>
    <Button className="mt-5 self-start" icon={<Send className="h-4 w-4" />} onClick={() => onApply(offer)}>
      Postuler
    </Button>
  </Card>
);

/** Offres publiées par l'équipe, filtrées par type ; sans offre, renvoi vers la candidature spontanée. */
export const OffersSection: React.FC<{ onApply: (o: PublicOfferDTO) => void; onSpontaneous: () => void }> = ({
  onApply,
  onSpontaneous,
}) => {
  const [type, setType] = useState<OfferType | "ALL">("ALL");
  const { offers, loading, error, reload } = usePublicOffers(type);

  return (
    <section id="offres" aria-labelledby="join-offers" className="scroll-mt-32 space-y-6">
      <SectionHeading
        align="left"
        title={<span id="join-offers">Nos offres</span>}
        subtitle="Emplois, stages, missions freelance et engagements bénévoles publiés par l'équipe."
      />
      <Chips items={FILTERS} value={type} onChange={(id) => setType(id as OfferType | "ALL")} />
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
        <ul className="grid gap-5 md:grid-cols-2">
          {offers.map((o) => (
            <li key={o.id}>
              <OfferCard offer={o} onApply={onApply} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

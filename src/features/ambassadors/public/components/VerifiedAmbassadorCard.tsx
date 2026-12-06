import React from "react";
import { BadgeCheck, CalendarCheck, MapPin, ShieldCheck, ShieldX } from "lucide-react";
import { Badge, Button, Reveal } from "@/shared/ui";
import type { AmbassadorPublicCardDTO } from "@/services/api/endpoints/ambassadors";
import { formatDate } from "@/shared/utils/format";
import { ReadOnlyAmbassadorCard } from "../../portal/components/OfficialAmbassadorCard";

interface VerifiedAmbassadorCardProps {
  card: AmbassadorPublicCardDTO;
  onOpenQuoteModal?: () => void;
  /** true (défaut) : vérification explicite (QR / matricule) attribuant le parrain ; false : aperçu annuaire. */
  attributeVisit?: boolean;
}

/** Tampon « Carte non valable » posé sur la carte d'un ambassadeur suspendu ou désactivé. */
const InvalidStamp: React.FC = () => (
  <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
    <span className="-rotate-12 rounded-xl border-4 border-danger-500 bg-surface/90 px-4 py-1.5 font-display text-[clamp(14px,5cqw,30px)] font-extrabold uppercase tracking-[0.14em] text-danger-500 shadow-raised">
      Carte non valable
    </span>
  </span>
);

/**
 * Résultat public de la vérification : la carte officielle d'ambassadeur (recto, lecture seule) et, à côté,
 * le statut vérifié, l'ancienneté et la demande de devis. Jamais de téléphone ni d'email.
 * Ambassadeur inactif : bandeau rouge, carte grisée et tamponnée « non valable », aucun devis proposé.
 */
export const VerifiedAmbassadorCard: React.FC<VerifiedAmbassadorCardProps> = ({
  card,
  onOpenQuoteModal,
  attributeVisit = true,
}) => {
  const { active } = card;
  const firstName = card.fullName.split(" ")[0];
  return (
    <article
      aria-labelledby="amb-verified-title"
      className={`overflow-hidden rounded-[24px] border bg-surface shadow-card ${active ? "border-success-500/40" : "border-danger-500/40"}`}
    >
      <div
        className={`flex items-center gap-2.5 py-3 pl-5 pr-12 ${active ? "bg-navy-900 text-on-strong" : "bg-danger-500/10 text-navy-900"}`}
      >
        {active ? (
          <BadgeCheck className="h-5 w-5 shrink-0 text-gold-500" aria-hidden="true" />
        ) : (
          <ShieldX className="h-5 w-5 shrink-0 text-danger-500" aria-hidden="true" />
        )}
        <h2 id="amb-verified-title" className="text-[14px] font-bold leading-snug sm:text-[15px]">
          {active ? "Ambassadeur officiel SEN AURA TECH vérifié" : "Ambassadeur inactif — carte non valable"}
        </h2>
      </div>

      <div className="grid items-center gap-6 p-4 sm:p-7 lg:grid-cols-[minmax(0,584px)_minmax(0,1fr)] lg:gap-10">
        <Reveal distance={16} className="-mx-6 -mb-6 -mt-4 sm:-mx-4">
          <div className="@container relative">
            <ReadOnlyAmbassadorCard
              matricule={card.matricule}
              fullName={card.fullName}
              city={card.city}
              photoUrl={card.photoUrl}
              className={active ? "" : "opacity-60 grayscale"}
            />
            {!active && <InvalidStamp />}
          </div>
        </Reveal>

        <div className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={active ? "success" : "danger"}>
              {active ? (
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ShieldX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {active ? "Actif" : "Inactif"}
            </Badge>
            <Badge tone="navy">Matricule {card.matricule}</Badge>
          </div>

          <div>
            <p className="break-words font-display text-[22px] font-extrabold leading-tight text-navy-900 sm:text-[26px]">
              {card.fullName}
            </p>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-ink-600">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-gold-600" aria-hidden="true" />
                {card.city || "Sénégal"}
              </span>
              {card.memberSince && active && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck className="h-4 w-4 text-gold-600" aria-hidden="true" />
                  Ambassadeur depuis le {formatDate(card.memberSince)}
                </span>
              )}
            </p>
          </div>

          <p
            className={`rounded-xl border-l-4 p-3.5 text-[13.5px] leading-relaxed text-ink-700 ${active ? "border-gold-500 bg-gold-50" : "border-danger-500 bg-danger-500/10"}`}
          >
            {active
              ? attributeVisit
                ? `Vos demandes de devis faites pendant cette visite seront attribuées à ${firstName}. Nos équipes vous recontactent directement.`
                : `Carte officielle SEN AURA TECH active pour ${firstName}. Pour lui attribuer un projet, passez par son QR code ou son lien personnel.`
              : "Ce matricule a été désactivé : ne transmettez ni paiement ni information à cette personne au nom de SEN AURA TECH, et contactez-nous."}
          </p>

          {active && onOpenQuoteModal && (
            <Button variant="secondary" onClick={onOpenQuoteModal} className="w-full sm:w-auto">
              Demander un devis
            </Button>
          )}
        </div>
      </div>
    </article>
  );
};

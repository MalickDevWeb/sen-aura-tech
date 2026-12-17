/**
 * Carte d'une offre publiée (maquette « Rejoindre ») : image du métier à gauche, type et mode de travail, lieu et
 * date limite, description, bloc « Profil recherché », « Postuler », détail complet et partage sur les réseaux.
 */
import React, { useState } from "react";
import Image from "next/image";
import { CalendarClock, ChevronDown, MapPin, Send } from "lucide-react";
import { OFFER_TYPE_LABELS, WORK_MODE_LABELS } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Badge, Button, buttonClass, cardClass } from "@/shared/ui";
import { ShareButtons } from "@/shared/components/ShareButtons";
import { SITE_ORIGIN, pathForTab } from "@/shared/routes";
import { formatDate } from "@/shared/utils/format";
import { offerApplicationHref, offerVisual } from "./offer-visuals";

/** Lien public vers l'offre (la page l'ouvre et la met en avant) : toujours l'adresse du site, lisible par les réseaux. */
export const offerUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("rejoindre", { offre: id })}`;

export const OfferCard: React.FC<{
  offer: PublicOfferDTO;
  onApply: (o: PublicOfferDTO) => void;
  highlighted?: boolean;
}> = ({ offer, onApply, highlighted }) => {
  const [open, setOpen] = useState(!!highlighted);
  const detailsId = `offre-details-${offer.id}`;
  const clamp = open ? "" : "line-clamp-3";
  return (
    <article
      className={`${cardClass} flex h-full flex-col overflow-hidden sm:flex-row ${highlighted ? "ring-2 ring-gold-500" : ""}`}
    >
      <div className="relative aspect-[16/9] w-full shrink-0 sm:aspect-auto sm:w-[38%] sm:min-h-[260px]">
        <Image
          src={offerVisual(offer)}
          alt={offer.imageUrl ? `Photo de l'offre ${offer.title}` : ""}
          fill
          unoptimized={!!offer.imageUrl}
          sizes="(min-width: 1024px) 240px, (min-width: 640px) 38vw, 100vw"
          className="object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">
        {(offer.type || offer.workMode) && (
          <div className="flex flex-wrap items-center gap-2">
            {offer.type && <Badge tone="gold">{OFFER_TYPE_LABELS[offer.type]}</Badge>}
            {offer.workMode && <Badge tone="navy">{WORK_MODE_LABELS[offer.workMode]}</Badge>}
          </div>
        )}
        <h3 className="mt-2.5 text-[18px] font-bold leading-snug text-navy-900">{offer.title}</h3>
        {(offer.location || offer.deadline) && (
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-600">
            {offer.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" /> {offer.location}
              </span>
            )}
            {offer.deadline && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" /> Jusqu'au{" "}
                {formatDate(offer.deadline)}
              </span>
            )}
          </p>
        )}
        <div id={detailsId}>
          <p className={`mt-3 whitespace-pre-line text-[14px] leading-relaxed text-ink-700 ${clamp}`}>
            {offer.description}
          </p>
          {offer.profile && (
            <div className="mt-3 rounded-xl bg-ink-50 px-3.5 py-3">
              <p className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-gold-700">Profil recherché</p>
              <p className={`mt-1 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-700 ${clamp}`}>
                {offer.profile}
              </p>
            </div>
          )}
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex items-center gap-2">
            {offer.applicationEmail ? (
              <div>
                <a
                  href={offerApplicationHref(offer.applicationEmail, offer.title)}
                  className={buttonClass("primary", "md")}
                  aria-label={`Envoyer votre CV par e-mail pour l'offre ${offer.title}`}
                >
                  <Send className="h-4 w-4" aria-hidden="true" />
                  Envoyer votre CV
                </a>
                <p className="mt-1 text-[11.5px] text-ink-600">Pensez à joindre votre CV.</p>
              </div>
            ) : (
              <Button icon={<Send className="h-4 w-4" />} onClick={() => onApply(offer)}>
                Postuler
              </Button>
            )}
            <button
              type="button"
              aria-expanded={open}
              aria-controls={detailsId}
              aria-label={open ? "Réduire le détail de l'offre" : "Lire toute l'offre"}
              title={open ? "Réduire" : "Lire toute l'offre"}
              onClick={() => setOpen((v) => !v)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-ink-200 bg-white text-navy-900 transition-colors hover:bg-ink-100"
            >
              <ChevronDown className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12.5px] font-semibold text-ink-600">Partager</span>
            <ShareButtons
              url={offerUrl(offer.id)}
              subject={`l'offre « ${offer.title} »`}
              text={`${offer.type ? `${OFFER_TYPE_LABELS[offer.type]} chez ` : ""}SEN AURA TECH : ${offer.title}${offer.location ? ` (${offer.location})` : ""}. Postulez ici :`}
            />
          </div>
        </div>
      </div>
    </article>
  );
};

/**
 * Carte d'une offre publiée (maquette « Rejoindre ») : image du métier, détails facultatifs, description, candidature,
 * détail complet et partage sur les réseaux.
 */
import React, { useState } from "react";
import Image from "next/image";
import { CalendarClock, ChevronDown, MapPin, Maximize2, MessageCircle, Send, X } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { OFFER_TYPE_LABELS, WORK_MODE_LABELS } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { Badge, Button, buttonClass, cardClass } from "@/shared/ui";
import { ShareButtons } from "@/shared/components/ShareButtons";
import { SITE_ORIGIN, pathForTab } from "@/shared/routes";
import { formatDate } from "@/shared/utils/format";
import { offerApplicationHref, offerVisual } from "./offer-visuals";
import { buildWhatsappOfferHref } from "./RecruitmentAdsBanner";

/** Lien public vers l'offre (la page l'ouvre et la met en avant) : toujours l'adresse du site, lisible par les réseaux. */
export const offerUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("rejoindre", { offre: id })}`;

export const OfferCard: React.FC<{
  offer: PublicOfferDTO;
  onApply: (o: PublicOfferDTO) => void;
  highlighted?: boolean;
}> = ({ offer, onApply, highlighted }) => {
  const [open, setOpen] = useState(!!highlighted);
  const [zoomed, setZoomed] = useState(false);
  const config = useSystemConfig();
  const ads = config.recruitmentAds;
  const whatsapp = config.contacts.whatsapp || config.contacts.phone || "772808995";
  const detailsId = `offre-details-${offer.id}`;
  const clamp = open ? "" : "line-clamp-2";
  return (
    <>
      <article
        className={`${cardClass} flex h-full flex-col overflow-hidden transition-shadow hover:shadow-md ${highlighted ? "ring-2 ring-gold-500" : ""}`}
      >
        <div className="relative h-52 w-full shrink-0 overflow-hidden border-b border-slate-100 bg-gradient-to-b from-slate-50 to-slate-100/80">
          <Image
            src={offerVisual(offer)}
            alt={offer.imageUrl ? `Photo de l'offre ${offer.title}` : ""}
            fill
            unoptimized={!!offer.imageUrl}
            sizes="(min-width: 1280px) 380px, (min-width: 768px) 50vw, 100vw"
            className={offer.imageUrl ? "object-contain p-2" : "object-cover"}
          />
          {offer.imageUrl && (
            <button
              type="button"
              onClick={() => setZoomed(true)}
              aria-label="Agrandir l'affiche de l'offre"
              title="Agrandir l'affiche"
              className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-900 shadow-sm transition hover:bg-white"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" /> Agrandir
            </button>
          )}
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
                <ChevronDown
                  className={`h-5 w-5 transition-transform ${open ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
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
          {ads.cvServiceEnabled && (
            <a
              href={buildWhatsappOfferHref(whatsapp, ads.cvServiceWhatsappMessage, offer.title)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-gold-300 bg-gold-50/70 px-3 py-2 text-[12px] font-semibold text-navy-900 transition hover:bg-gold-100"
            >
              <span className="flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5 text-gold-700" aria-hidden="true" />
                Besoin d&apos;un CV pro + lettre adaptée pour ce poste ?
              </span>
              <span className="shrink-0 text-gold-800 underline">WhatsApp →</span>
            </a>
          )}
        </div>
      </article>
      {zoomed && offer.imageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Fermer l'aperçu"
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-navy-900 shadow"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={offerVisual(offer)}
            alt={offer.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-full rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
};

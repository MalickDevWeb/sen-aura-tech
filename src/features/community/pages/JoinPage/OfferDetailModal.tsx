import React, { useState } from "react";
import { CalendarClock, MapPin, Maximize2, MessageCircle, Send, X } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { OFFER_TYPE_LABELS, WORK_MODE_LABELS } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { ShareButtons } from "@/shared/components/ShareButtons";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";
import { Badge, Button, buttonClass } from "@/shared/ui";
import { formatDate } from "@/shared/utils/format";
import { offerApplicationHref, offerVisual } from "./offer-visuals";
import { buildWhatsappOfferHref } from "./RecruitmentAdsBanner";

const offerUrl = (id: string) => `${SITE_ORIGIN}${pathForTab("rejoindre", { offre: id })}`;

export const OfferDetailModal: React.FC<{
  offer: PublicOfferDTO;
  onClose: () => void;
  onApply: (o: PublicOfferDTO) => void;
}> = ({ offer, onClose, onApply }) => {
  const [zoomed, setZoomed] = useState(false);
  const config = useSystemConfig();
  const ads = config.recruitmentAds;
  const whatsapp = config.contacts.whatsapp || config.contacts.phone || "772808995";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={offer.title}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer l'offre"
          className="absolute right-4 top-4 rounded-full border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex flex-wrap items-center gap-2 pr-10">
          {offer.type && <Badge tone="gold">{OFFER_TYPE_LABELS[offer.type]}</Badge>}
          {offer.workMode && <Badge tone="navy">{WORK_MODE_LABELS[offer.workMode]}</Badge>}
        </div>

        <h3 className="mt-2.5 text-[20px] font-extrabold text-navy-900">{offer.title}</h3>
        {(offer.location || offer.deadline) && (
          <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-ink-600">
            {offer.location && (
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-gold-600" /> {offer.location}
              </span>
            )}
            {offer.deadline && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="h-3.5 w-3.5 text-gold-600" /> Jusqu&apos;au {formatDate(offer.deadline)}
              </span>
            )}
          </p>
        )}

        <div className={offer.imageUrl ? "mt-4 grid gap-5 md:grid-cols-[260px_1fr]" : "mt-4"}>
          {offer.imageUrl && (
            <div className="space-y-2">
              <div
                onClick={() => setZoomed(true)}
                className="group relative cursor-zoom-in overflow-hidden rounded-xl border border-slate-200 bg-slate-50 shadow-sm"
              >
                <img
                  src={offerVisual(offer)}
                  alt={offer.title}
                  className="block h-auto w-full object-contain transition duration-200 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-900 shadow-sm">
                  <Maximize2 className="h-3 w-3" /> Agrandir
                </span>
              </div>
            </div>
          )}

          <div className="space-y-3 text-[14px] leading-relaxed text-ink-700">
            <p className="whitespace-pre-line">{offer.description}</p>
            {offer.profile && (
              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-[11.5px] font-bold uppercase tracking-wider text-gold-700">Profil recherché</p>
                <p className="mt-1 whitespace-pre-line text-[13.5px] text-ink-700">{offer.profile}</p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          {offer.applicationEmail ? (
            <a
              href={offerApplicationHref(offer.applicationEmail, offer.title)}
              className={buttonClass("primary", "md")}
            >
              <Send className="h-4 w-4" /> Envoyer votre CV
            </a>
          ) : (
            <Button
              icon={<Send className="h-4 w-4" />}
              onClick={() => {
                onClose();
                onApply(offer);
              }}
            >
              Postuler à cette offre
            </Button>
          )}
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
            className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-gold-300 bg-gold-50 px-3.5 py-2.5 text-[12.5px] font-semibold text-navy-900 transition hover:bg-gold-100"
          >
            <span className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4 text-gold-700" />
              Besoin d&apos;un CV pro + lettre adaptée pour ce poste ?
            </span>
            <span className="shrink-0 text-gold-800 underline">WhatsApp →</span>
          </a>
        )}
      </div>

      {zoomed && offer.imageUrl && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/90 p-4"
        >
          <img
            src={offerVisual(offer)}
            alt={offer.title}
            className="max-h-[92vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};

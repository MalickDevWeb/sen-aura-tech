import React, { useState } from "react";
import Image from "next/image";
import { CalendarClock, MapPin, MessageCircle, Send, X } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { OFFER_TYPE_LABELS, WORK_MODE_LABELS } from "@/domains/contenu";
import type { PublicOfferDTO } from "@/services/api/contract/domains/recrutement";
import { ShareRow } from "@/shared/components/ShareButtons";
import { pathForTab, SITE_ORIGIN } from "@/shared/routes";
import { Badge, Button, Dialog, buttonClass } from "@/shared/ui";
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
  const shareText = `${offer.type ? `${OFFER_TYPE_LABELS[offer.type]} chez ` : ""}SEN AURA TECH : ${offer.title}${offer.location ? ` (${offer.location})` : ""}. Postulez ici :`;

  return (
    <Dialog open onClose={onClose} size="xl" bare ariaLabel={offer.title}>
      <div className="p-5 sm:p-7">
        <div className="grid gap-6 md:grid-cols-[260px_1fr] md:items-start">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={`Agrandir l'affiche ${offer.title}`}
            className="group relative block min-h-[220px] cursor-zoom-in overflow-hidden rounded-2xl border border-ink-200 bg-ink-50 text-left shadow-sm md:min-h-[320px]"
          >
            <Image
              src={offerVisual(offer)}
              alt={offer.imageUrl ? `Affiche ${offer.title}` : offer.title}
              fill
              unoptimized={!!offer.imageUrl}
              sizes="(min-width: 768px) 260px, 100vw"
              className={`object-center transition duration-200 group-hover:scale-[1.02] ${
                offer.imageUrl ? "object-contain p-1.5" : "object-cover"
              }`}
            />
            <span className="absolute bottom-2.5 right-2.5 rounded-full border border-ink-200 bg-white/95 px-2.5 py-1 text-[11.5px] font-semibold text-navy-900 shadow-sm">
              Agrandir
            </span>
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap gap-2">
              {offer.type && <Badge tone="gold">{OFFER_TYPE_LABELS[offer.type]}</Badge>}
              {offer.workMode && <Badge tone="navy">{WORK_MODE_LABELS[offer.workMode]}</Badge>}
            </div>
            <h2 className="mt-2 text-[20px] font-extrabold leading-tight text-navy-900 sm:text-[24px]">
              {offer.title}
            </h2>
            <ul className="mt-4 flex flex-wrap gap-2 text-[12.5px] font-medium text-navy-900">
              {offer.location && (
                <li className="inline-flex items-center gap-1.5 rounded-lg border border-ink-100 bg-ink-50/80 px-2.5 py-1">
                  <MapPin className="h-4 w-4 text-navy-700" aria-hidden="true" />
                  {offer.location}
                </li>
              )}
              {offer.deadline && (
                <li className="inline-flex items-center gap-1.5 rounded-lg border border-ink-100 bg-ink-50/80 px-2.5 py-1">
                  <CalendarClock className="h-4 w-4 text-navy-700" aria-hidden="true" />
                  Jusqu&apos;au {formatDate(offer.deadline)}
                </li>
              )}
            </ul>
            <ShareRow
              className="mt-4 border-t border-ink-100 pt-3"
              url={offerUrl(offer.id)}
              subject={`l'offre « ${offer.title} »`}
              text={shareText}
            />
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <section>
            <h3 className="text-[15.5px] font-extrabold text-navy-900">Description du poste</h3>
            <p className="mt-2 whitespace-pre-line text-[14.5px] leading-relaxed text-ink-700">{offer.description}</p>
          </section>
          {offer.profile && (
            <section className="rounded-2xl border border-ink-100 bg-ink-50/80 p-4">
              <h3 className="text-[14.5px] font-bold text-navy-900">Profil recherché</h3>
              <p className="mt-1 whitespace-pre-line text-[14px] leading-relaxed text-ink-700">{offer.profile}</p>
            </section>
          )}
        </div>

        <div className="sticky bottom-0 -mx-5 mt-5 flex flex-col gap-3 border-t border-ink-100 bg-white px-5 pb-1 pt-4 sm:-mx-7 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <span className="text-[12.5px] text-ink-500">Candidature</span>
          {offer.applicationEmail ? (
            <a
              href={offerApplicationHref(offer.applicationEmail, offer.title)}
              className={buttonClass("primary", "lg")}
            >
              <Send className="h-4 w-4" /> Envoyer votre CV
            </a>
          ) : (
            <Button
              size="lg"
              icon={<Send className="h-4 w-4" />}
              onClick={() => {
                onClose();
                onApply(offer);
              }}
            >
              Postuler à cette offre
            </Button>
          )}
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

      {zoomed && (
        <div
          onClick={() => setZoomed(false)}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-4"
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Fermer l'aperçu"
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-navy-900 shadow-lg hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>
          <Image
            src={offerVisual(offer)}
            alt={offer.title}
            width={1600}
            height={1200}
            unoptimized={!!offer.imageUrl}
            className="max-h-[92vh] max-w-full rounded-xl object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </Dialog>
  );
};

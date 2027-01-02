import React from "react";
import Image from "next/image";
import { ExternalLink, FileCheck2, MessageCircle, Sparkles, Zap } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { Badge, cardClass } from "@/shared/ui";

export function buildWhatsappOfferHref(whatsappNumber: string, baseMessage: string, offerTitle?: string): string {
  const digits = whatsappNumber.replace(/\D/g, "");
  const full = digits.startsWith("221") ? digits : `221${digits}`;
  const text = offerTitle ? `${baseMessage} pour l'offre : ${offerTitle}` : baseMessage;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
}

export const RecruitmentAdsBanner: React.FC = () => {
  const config = useSystemConfig();
  const ads = config.recruitmentAds;
  const whatsapp = config.contacts.whatsapp || config.contacts.phone || "772808995";
  const activeSponsors = ads.sponsorsEnabled ? ads.sponsors.filter((s) => s.enabled && s.title.trim()) : [];

  if (!ads.cvServiceEnabled && activeSponsors.length === 0) return null;

  return (
    <div className="space-y-4">
      {ads.cvServiceEnabled && (
        <div
          style={{ backgroundColor: "#0B1B3A" }}
          className="relative overflow-hidden rounded-2xl border-2 border-gold-400 p-4 shadow-md sm:p-5"
        >
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="flex items-start gap-4">
              <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 text-gold-400 sm:flex">
                <FileCheck2 className="h-7 w-7" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-950">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    {ads.cvServiceBadge}
                  </span>
                  {ads.cvServicePriceLabel && (
                    <span
                      style={{
                        color: "#FDE047",
                        borderColor: "rgba(253,224,71,0.45)",
                        backgroundColor: "rgba(255,255,255,0.08)",
                      }}
                      className="inline-flex items-center gap-1 rounded-full border px-3 py-0.5 text-[11.5px] font-semibold"
                    >
                      <Zap className="h-3 w-3" aria-hidden="true" />
                      {ads.cvServicePriceLabel}
                    </span>
                  )}
                </div>
                <h3 style={{ color: "#FFFFFF" }} className="text-[17px] font-extrabold leading-snug sm:text-[19px]">
                  {ads.cvServiceTitle}
                </h3>
                <p style={{ color: "#E2E8F0" }} className="max-w-2xl text-[13px] leading-relaxed">
                  {ads.cvServiceSubtitle}
                </p>
              </div>
            </div>
            <div className="shrink-0">
              <a
                href={buildWhatsappOfferHref(whatsapp, ads.cvServiceWhatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-5 py-3 text-[13px] font-bold text-slate-950 shadow-sm transition hover:bg-gold-300"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                {ads.cvServiceCtaLabel}
              </a>
            </div>
          </div>
        </div>
      )}

      {activeSponsors.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {activeSponsors.map((s) => {
            const href = s.ctaUrl?.trim()
              ? s.ctaUrl.trim()
              : buildWhatsappOfferHref(whatsapp, `Bonjour, je suis intéressé par : ${s.title}`);
            return (
              <div
                key={s.id}
                className={`${cardClass} flex flex-col justify-between gap-3 border-gold-300/70 bg-gold-50/40 p-4 sm:flex-row sm:items-center`}
              >
                <div className="flex items-start gap-3">
                  {s.imageUrl ? (
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                      <Image src={s.imageUrl} alt={s.title} fill unoptimized className="object-cover" />
                    </div>
                  ) : (
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-gold-400">
                      <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0">
                    <Badge tone="gold">{s.badge || "Sponsorisé"}</Badge>
                    <h4 className="mt-1 text-[14.5px] font-bold text-navy-900">{s.title}</h4>
                    <p className="mt-0.5 text-[12.5px] leading-snug text-ink-600">{s.description}</p>
                  </div>
                </div>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-navy-900 px-4 py-2 text-[12.5px] font-semibold text-white transition hover:bg-navy-800"
                >
                  {s.ctaLabel || "Découvrir"}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

import React from "react";
import { SatLogoStacked } from "@/shared/layouts/public/SatLogo";
import { CalendarClock, MessageCircle } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";
import { getWhatsAppLink } from "@/services/notifications/whatsappHelper";

/** Date de réouverture lisible (« lundi 16 août 2026 à 12:00 »), ou null si absente/invalide. */
export function formatReopenDate(value?: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Cadre commun des écrans de maintenance : fond clair, logo, filet or. */
export const MaintenanceFrame: React.FC<{ children: React.ReactNode; aside?: React.ReactNode }> = ({
  children,
  aside,
}) => (
  <div className="flex min-h-screen flex-col bg-ink-100">
    <div className="h-1.5 w-full bg-navy-900">
      <div className="h-full w-1/3 bg-gold-500" />
    </div>
    <main className="flex flex-1 items-center justify-center px-4 py-10 sm:py-16">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex justify-center">
          <SatLogoStacked className="h-28 w-auto" />
        </div>
        {children}
        {aside}
      </div>
    </main>
  </div>
);

/** `onAdminLogin` : lien discret « Accès administrateur » (l'équipe garde l'accès pendant la maintenance). */
export const MaintenancePage: React.FC<{ message?: string; estimatedDate?: string; onAdminLogin?: () => void }> = ({
  message,
  estimatedDate,
  onAdminLogin,
}) => {
  const { contacts } = useSystemConfig();
  const reopen = formatReopenDate(estimatedDate);
  const whatsapp = contacts?.whatsapp?.trim();

  return (
    <MaintenanceFrame>
      <section
        className="rounded-3xl border border-ink-100 bg-white p-7 text-center shadow-card sm:p-10"
        aria-labelledby="maintenance-title"
      >
        <span className="inline-flex items-center gap-2 rounded-full bg-gold-50 px-3.5 py-1 text-[12.5px] font-bold text-gold-700">
          <span className="h-2 w-2 rounded-full bg-gold-500" aria-hidden="true" />
          Maintenance en cours
        </span>
        <h1
          id="maintenance-title"
          className="mt-4 font-display text-[26px] font-extrabold leading-tight tracking-[-0.01em] text-navy-900 sm:text-[32px]"
        >
          Nous améliorons la plateforme
        </h1>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-ink-600">
          {message?.trim() ||
            "Le site est momentanément indisponible pour une opération de maintenance. Merci de votre patience."}
        </p>

        {reopen && (
          <div className="mx-auto mt-7 flex max-w-sm items-center gap-3.5 rounded-2xl bg-navy-900 px-5 py-4 text-left">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold-500 text-navy-950">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[12px] font-semibold uppercase tracking-[0.08em] text-gold-400">
                Réouverture prévue
              </span>
              <span className="block text-[15px] font-bold first-letter:uppercase text-on-strong">{reopen}</span>
            </span>
          </div>
        )}

        {whatsapp && (
          <p className="mt-7 text-[13.5px] text-ink-600">
            Une urgence ?{" "}
            <a
              href={getWhatsAppLink(
                whatsapp,
                "Bonjour SEN AURA TECH, j'ai une demande urgente pendant la maintenance.",
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-navy-900 underline-offset-2 hover:underline"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              WhatsApp {whatsapp}
            </a>
          </p>
        )}
      </section>
      {onAdminLogin && (
        <p className="mt-6 text-center">
          <button
            type="button"
            onClick={onAdminLogin}
            className="text-[12.5px] font-semibold text-ink-500 underline-offset-4 hover:text-navy-900 hover:underline"
          >
            Accès administrateur
          </button>
        </p>
      )}
    </MaintenanceFrame>
  );
};

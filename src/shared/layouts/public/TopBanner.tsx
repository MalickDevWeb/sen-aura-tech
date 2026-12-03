import React from "react";
import { ArrowRight } from "lucide-react";
import { useSystemConfig } from "@/config/system-config";

/** Bandeau d'annonce en haut du site public (Paramètres → Identité de marque → Bandeau d'annonce). */
export const TopBanner: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const banner = useSystemConfig().branding?.topBanner;
  if (!banner?.enabled || !banner.text?.trim()) return null;
  return (
    <div role="region" aria-label="Annonce" className="bg-navy-950 text-on-strong">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-2 text-center text-[13px]">
        {banner.badge?.trim() && (
          <span className="rounded-full bg-gold-500 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-navy-950">{banner.badge}</span>
        )}
        <span className="font-medium">{banner.text}</span>
        {banner.linkTab && banner.linkText?.trim() && (
          <button type="button" onClick={() => onNavigate(banner.linkTab)} className="inline-flex items-center gap-1 font-semibold text-gold-400 underline-offset-4 hover:underline">
            {banner.linkText} <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
